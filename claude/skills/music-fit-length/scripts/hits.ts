/**
 * 🔔 hits — Mapeia os ataques (one-shots) de um arquivo de áudio
 *
 * Para arquivo de efeito sonoro: acha cada toque, mede o pico, o tempo de
 * cauda e quanto espaço livre existe antes do toque seguinte. Com isso dá
 * para saber QUAIS toques podem ser extraídos inteiros, com a cauda inteira.
 *
 * Uso: bun run hits.ts <audio> [--rise 9] [--floor -42] [--gap 0.12] [--tail -40]
 *
 * Requer ffmpeg no PATH.
 */

import { execFileSync } from 'child_process';

// ============== CONSTANTS ==============

/** Análise na taxa cheia: timing de transiente precisa de resolução. */
const SAMPLE_RATE = 44100;
/** Janela de ~5 ms. */
const HOP = 220;
/** Quanto olhar para trás para medir a subida (~30 ms). */
const RISE_LOOKBACK = 6;
/** Janela de busca do pico depois do ataque. */
const PEAK_WINDOW_S = 0.3;
/** Abaixo disso não é cauda de verdade, é detecção na rampa de subida. */
const MIN_TAIL_S = 0.1;
/** Nível antes do ataque, abaixo do qual consideramos que ele nasce limpo. */
const QUIET_BEFORE_DB = -30;
/** Silêncio que separa uma badalada da seguinte, em segundos. */
const DEFAULT_GROUP_GAP = 0.6;

// ============== DECODE ==============

/** Converte o buffer do ffmpeg em Int16Array, copiando se vier desalinhado. */
function toInt16(raw: Buffer): Int16Array {
  const buf = raw.byteOffset % 2 === 0 ? raw : Buffer.from(raw);
  return new Int16Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 2));
}

/** Decodifica para PCM 16-bit mono na taxa cheia, direto em memória. */
function decodeMono(path: string): Int16Array {
  const raw = execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-i', path,
      '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 's16le', 'pipe:1'],
    { maxBuffer: 1 << 30 },
  );
  return toInt16(raw);
}

// ============== ANALYSIS ==============

/** RMS por janela de ~5 ms. */
function envelope(pcm: Int16Array): Float64Array {
  const n = Math.floor(pcm.length / HOP);
  const env = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    const base = i * HOP;
    for (let j = 0; j < HOP; j++) {
      const v = pcm[base + j];
      sum += v * v;
    }
    env[i] = Math.sqrt(sum / HOP);
  }
  return env;
}

const frameToTime = (i: number): number => (i * HOP) / SAMPLE_RATE;
const timeToFrame = (t: number): number => Math.round((t * SAMPLE_RATE) / HOP);
const toDb = (v: number, ref: number): number => (v > 0 && ref > 0 ? 20 * Math.log10(v / ref) : -120);

type Hit = {
  /** Início do ataque, já recuado até o vale que o antecede. */
  at: number;
  /** Pico do envelope em dBFS, relativo ao pico do arquivo. */
  peakDb: number;
  /** Tempo do ataque até a cauda cair ao limiar. */
  tail: number;
  /** Tempo até o próximo ataque (ou até o fim do arquivo). */
  free: number;
  /**
   * Nível nos ~100 ms que ANTECEDEM o ataque, relativo ao pico do próprio
   * toque. Bem baixo significa que o toque nasce do silêncio; alto significa
   * que ele entra por cima da cauda de um toque anterior — e aí o recorte
   * carrega esse resto junto, não é one-shot limpo.
   */
  beforeDb: number;
};

/**
 * Acha os ataques por subida do envelope.
 *
 * O detector dispara no MEIO da subida, não no começo dela — o envelope é
 * uma média e por isso atrasa. Então cada disparo é recuado até o vale que o
 * antecede, que é onde o toque realmente começa. Sem isso a extração come o
 * ataque, que é justamente a parte que dá identidade ao som.
 */
function findHits(
  env: Float64Array,
  peak: number,
  riseDb: number,
  floorDb: number,
  minGap: number,
  tailDb: number,
): Hit[] {
  const db = new Float64Array(env.length);
  for (let i = 0; i < env.length; i++) db[i] = toDb(env[i], peak);

  const raw: number[] = [];
  let last = -Infinity;
  for (let i = RISE_LOOKBACK; i < db.length; i++) {
    const rise = db[i] - db[i - RISE_LOOKBACK];
    if (rise >= riseDb && db[i] > floorDb && frameToTime(i) - last > minGap) {
      // recua até o vale que antecede a subida
      let v = i;
      for (let k = i; k >= Math.max(0, i - RISE_LOOKBACK * 2); k--) if (env[k] < env[v]) v = k;
      raw.push(v);
      last = frameToTime(i);
    }
  }

  const peakWin = timeToFrame(PEAK_WINDOW_S);
  return raw.map((f, idx) => {
    const nextF = idx + 1 < raw.length ? raw[idx + 1] : env.length;

    let hitPeak = 0;
    let peakFrame = f;
    for (let k = f; k < Math.min(f + peakWin, env.length); k++) {
      if (env[k] > hitPeak) { hitPeak = env[k]; peakFrame = k; }
    }

    // cauda: primeira vez que o envelope fica 3 janelas abaixo do limiar.
    // Mede a partir do PICO, não do ataque: no ataque o envelope ainda está
    // no vale e cruzaria o limiar de imediato, dando cauda zero.
    const limit = hitPeak * Math.pow(10, tailDb / 20);
    let tailEnd = env.length;
    let below = 0;
    for (let k = peakFrame; k < env.length; k++) {
      below = env[k] < limit ? below + 1 : 0;
      if (below >= 3) { tailEnd = k - 2; break; }
    }

    const beforeWin = timeToFrame(0.1);
    let beforeMax = 0;
    for (let k = Math.max(0, f - beforeWin); k < f; k++) if (env[k] > beforeMax) beforeMax = env[k];

    return {
      at: frameToTime(f),
      peakDb: toDb(hitPeak, peak),
      tail: frameToTime(tailEnd) - frameToTime(f),
      free: frameToTime(nextF) - frameToTime(f),
      beforeDb: toDb(beforeMax, hitPeak),
    };
  });
}

type Group = {
  /** Início da badalada: o ataque que a abre. */
  at: number;
  /** Quantas batidas há dentro dela. */
  strikes: number;
  /** Pico da badalada inteira, em dBFS. */
  peakDb: number;
  /** Duração do gesto todo, do primeiro ataque até a cauda morrer. */
  length: number;
  /** Silêncio entre o fim da cauda e a badalada seguinte. */
  gapAfter: number;
  /** Nível nos ~100 ms que antecedem a badalada, relativo ao pico dela. */
  beforeDb: number;
};

/**
 * Agrupa as batidas em badaladas.
 *
 * Sino sacudido não dá uma batida só: dá uma rajada delas, e o ouvido escuta
 * a rajada inteira como UM toque. Detectar batida individual é resolução
 * demais para quem quer "o som do sino" — a unidade útil é o gesto.
 *
 * Duas batidas pertencem à mesma badalada quando o intervalo entre elas é
 * menor que `gap`. A cauda é medida depois da ÚLTIMA batida do grupo, até o
 * envelope cair `tailDb` abaixo do pico da badalada.
 */
function groupHits(
  hits: Hit[],
  env: Float64Array,
  peak: number,
  gap: number,
  tailDb: number,
): Group[] {
  if (!hits.length) return [];

  const clusters: Hit[][] = [[hits[0]]];
  for (let i = 1; i < hits.length; i++) {
    const prev = hits[i - 1];
    if (hits[i].at - prev.at <= gap) clusters[clusters.length - 1].push(hits[i]);
    else clusters.push([hits[i]]);
  }

  const ends: number[] = [];
  const groups = clusters.map((c) => {
    const first = c[0];
    const last = c[c.length - 1];

    // pico da badalada inteira
    const i0 = timeToFrame(first.at);
    const i1 = Math.min(timeToFrame(last.at) + timeToFrame(PEAK_WINDOW_S), env.length);
    let gPeak = 0;
    for (let k = i0; k < i1; k++) if (env[k] > gPeak) gPeak = env[k];

    // cauda: depois da última batida, até cair abaixo do limiar e ficar
    const limit = gPeak * Math.pow(10, tailDb / 20);
    let end = env.length;
    let below = 0;
    for (let k = timeToFrame(last.at); k < env.length; k++) {
      below = env[k] < limit ? below + 1 : 0;
      if (below >= 3) { end = k - 2; break; }
    }
    ends.push(frameToTime(end));

    return {
      at: first.at,
      strikes: c.length,
      peakDb: toDb(gPeak, peak),
      length: frameToTime(end) - first.at,
      gapAfter: 0,
      beforeDb: first.beforeDb,
    } as Group;
  });

  for (let i = 0; i < groups.length; i++) {
    const nextStart = i + 1 < groups.length ? groups[i + 1].at : frameToTime(env.length);
    groups[i].gapAfter = nextStart - ends[i];
  }
  return groups;
}

/** Regiões contíguas acima do piso — onde o arquivo realmente tem som. */
function activeRegions(env: Float64Array, peak: number, floorDb: number): Array<[number, number]> {
  const limit = peak * Math.pow(10, floorDb / 20);
  const out: Array<[number, number]> = [];
  let start = -1;
  for (let i = 0; i < env.length; i++) {
    const on = env[i] >= limit;
    if (on && start < 0) start = i;
    if (!on && start >= 0) { out.push([frameToTime(start), frameToTime(i)]); start = -1; }
  }
  if (start >= 0) out.push([frameToTime(start), frameToTime(env.length)]);
  return out.filter(([a, b]) => b - a > 0.05);
}

// ============== MAIN ==============

function main(): void {
  const argv = process.argv.slice(2);
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) i++;        // toda flag daqui consome um valor
    else positional.push(argv[i]);
  }
  const audio = positional[0];
  if (!audio) {
    console.error('uso: bun run hits.ts <audio> [--rise 9] [--floor -42] [--gap 0.12] [--tail -40]');
    process.exit(1);
  }
  const flag = (name: string, def: number): number => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 && argv[i + 1] !== undefined ? Number(argv[i + 1]) : def;
  };
  const riseDb = flag('rise', 9);
  const floorDb = flag('floor', -42);
  const minGap = flag('gap', 0.12);
  const tailDb = flag('tail', -40);
  const groupGap = flag('group', DEFAULT_GROUP_GAP);

  const pcm = decodeMono(audio);
  const duration = pcm.length / SAMPLE_RATE;
  const env = envelope(pcm);
  let peak = 0;
  for (let i = 0; i < env.length; i++) if (env[i] > peak) peak = env[i];
  if (peak === 0) { console.error('arquivo em silêncio total'); process.exit(1); }

  console.log(`duração      : ${duration.toFixed(3)} s`);
  const regions = activeRegions(env, peak, floorDb);
  console.log(`regiões c/ som: ${regions.length}`);
  for (const [a, b] of regions) {
    console.log(`   ${a.toFixed(3)} .. ${b.toFixed(3)} s   (${(b - a).toFixed(3)} s)`);
  }

  const hits = findHits(env, peak, riseDb, floorDb, minGap, tailDb);
  const groups = groupHits(hits, env, peak, groupGap, tailDb);

  console.log(`\n=== BADALADAS (${groups.length}) — gestos separados por >${groupGap}s de silêncio ===`);
  console.log('  #   início(s)   batidas   duração(s)   pico(dBFS)   silêncio depois(s)   antes(dB)');
  groups.forEach((g, i) => {
    console.log(
      `${String(i + 1).padStart(3)}${g.at.toFixed(3).padStart(12)}` +
      `${String(g.strikes).padStart(10)}${g.length.toFixed(3).padStart(13)}` +
      `${g.peakDb.toFixed(1).padStart(13)}${g.gapAfter.toFixed(3).padStart(21)}` +
      `${g.beforeDb.toFixed(1).padStart(12)}`,
    );
  });

  const cleanGroups = groups.filter((g) => g.beforeDb <= QUIET_BEFORE_DB && g.gapAfter > 0);
  const bestGroup = [...cleanGroups].sort((a, b) => b.peakDb - a.peakDb)[0];
  if (bestGroup) {
    console.log(
      `\nBADALADA MAIS LIMPA: início ${bestGroup.at.toFixed(3)} s, ` +
      `${bestGroup.strikes} batidas, ${bestGroup.length.toFixed(3)} s de gesto, ` +
      `pico ${bestGroup.peakDb.toFixed(1)} dBFS`,
    );
    console.log('Para montar 1x/2x/3x de badalada inteira:');
    console.log(
      `  bun run oneshot.ts '${audio}' sino --at ${bestGroup.at.toFixed(4)} ` +
      `--tail ${bestGroup.length.toFixed(3)} --interval ${(bestGroup.length + 0.6).toFixed(3)} --times 1,2,3`,
    );
  } else {
    console.log('\nNenhuma badalada nasce do silêncio — todas entram sobre a cauda da anterior.');
  }

  console.log(`\n=== ATAQUES (${hits.length}) — batida individual, dentro das badaladas ===`);
  console.log('  #   tempo(s)   pico(dBFS)   cauda(s)   livre(s)   antes(dB)   limpo');
  hits.forEach((h, i) => {
    const clean = h.free >= h.tail && h.tail >= MIN_TAIL_S && h.beforeDb <= QUIET_BEFORE_DB;
    console.log(
      `${String(i + 1).padStart(3)}${h.at.toFixed(3).padStart(11)}` +
      `${h.peakDb.toFixed(1).padStart(13)}${h.tail.toFixed(3).padStart(11)}` +
      `${h.free.toFixed(3).padStart(11)}${h.beforeDb.toFixed(1).padStart(12)}   ${clean ? 'sim' : 'NÃO'}`,
    );
  });

  // one-shot limpo: nasce do silêncio, tem cauda de verdade e ela cabe inteira
  const whole = hits.filter(
    (h) => h.tail >= MIN_TAIL_S && h.free >= h.tail && h.beforeDb <= QUIET_BEFORE_DB,
  );
  const best = whole.sort((a, b) => b.peakDb - a.peakDb)[0];

  if (!best) {
    console.log('\nNenhuma BATIDA isolada é one-shot limpo neste arquivo.');
    console.log('(Isso não impede a badalada inteira acima — só a batida avulsa.)');
    console.log('Ou nasce em cima da cauda do anterior (veja a coluna "antes"),');
    console.log('ou é cortado pelo toque seguinte (coluna "livre" menor que "cauda").');
    console.log('Caminhos: --tail -30 aceita cauda mais curta; ou use o toque com mais');
    console.log('espaço depois e aceite o resíduo na entrada, cobrindo-o com --pre menor.');
    const roomy = [...hits].sort((a, b) => b.free - a.free)[0];
    if (roomy) {
      console.log(`\nMais espaço depois: ataque em ${roomy.at.toFixed(3)} s ` +
        `(${roomy.free.toFixed(1)} s livres, entrada em ${roomy.beforeDb.toFixed(1)} dB).`);
      console.log('\nPróximo passo (confira de ouvido a entrada):');
      console.log(`  bun run oneshot.ts '${audio}' saida --at ${roomy.at.toFixed(4)} ` +
        `--tail ${Math.min(roomy.free, 2.5).toFixed(3)} --times 1,2,3`);
    }
    return;
  }

  console.log(`\n=== ONE-SHOTS LIMPOS (${whole.length}) ===`);
  console.log('   tempo(s)   pico(dBFS)   cauda(s)   folga(s)');
  for (const h of [...whole].sort((a, b) => a.at - b.at)) {
    console.log(
      `${h.at.toFixed(3).padStart(11)}${h.peakDb.toFixed(1).padStart(13)}` +
      `${h.tail.toFixed(3).padStart(11)}${(h.free - h.tail).toFixed(3).padStart(11)}`,
    );
  }
  console.log(
    `\nMELHOR (mais forte): ataque em ${best.at.toFixed(3)} s, ` +
    `pico ${best.peakDb.toFixed(1)} dBFS, cauda ${best.tail.toFixed(3)} s`,
  );
  const roomiest = [...whole].sort((a, b) => b.free - a.free)[0];
  if (roomiest && roomiest.at !== best.at) {
    console.log(
      `MAIS FOLGADO: ataque em ${roomiest.at.toFixed(3)} s ` +
      `(${roomiest.free.toFixed(1)} s livres depois) — dá para alongar a cauda à vontade.`,
    );
  }
  console.log('\nPróximo passo:');
  console.log(
    `  bun run oneshot.ts '${audio}' saida --at ${best.at.toFixed(4)} ` +
    `--tail ${best.tail.toFixed(3)} --times 1,2,3`,
  );
}

main();
