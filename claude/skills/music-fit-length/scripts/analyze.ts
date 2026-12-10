/**
 * 🎵 analyze — Acha a grade rítmica de uma faixa e ranqueia pontos de emenda
 *
 * Decodifica o áudio em baixa resolução (mono 8 kHz), mede BPM por
 * autocorrelação do fluxo de ataque, descobre a fase da grade e ranqueia
 * os pares (p1, p2) candidatos a repetir um bloco inteiro de compassos.
 *
 * Uso: bun run analyze.ts <audio> [--block-bars 16] [--top 12]
 *
 * Requer ffmpeg no PATH.
 */

import { execFileSync } from 'child_process';

// ============== CONSTANTS ==============

/** Taxa de análise: baixa de propósito — ritmo não precisa de fidelidade. */
const SAMPLE_RATE = 8000;
/** Janela de 10 ms. */
const HOP = 80;
/** Faixa de busca de andamento. */
const MIN_BPM = 60;
const MAX_BPM = 180;

// ============== DECODE ==============

/** Decodifica para PCM 16-bit mono 8 kHz, direto em memória. */
function decodeMono(path: string): Int16Array {
  const raw = execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-i', path,
      '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 's16le', 'pipe:1'],
    { maxBuffer: 1 << 30 },
  );
  return new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
}

// ============== ANALYSIS ==============

/** RMS por janela de 10 ms. */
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

/** Diferença positiva do envelope: só interessa onde a energia SOBE. */
function onsetFlux(env: Float64Array): Float64Array {
  const n = env.length;
  const flux = new Float64Array(n);
  let total = 0;
  for (let i = 1; i < n; i++) {
    const d = env[i] - env[i - 1];
    flux[i] = d > 0 ? d : 0;
    total += flux[i];
  }
  const mean = total / n;
  for (let i = 0; i < n; i++) flux[i] -= mean;
  return flux;
}

/** Autocorrelação do fluxo. Devolve o atraso em frames de 10 ms. */
function findTempoLag(flux: Float64Array): number {
  const n = flux.length;
  const minLag = Math.round(6000 / MAX_BPM);
  const maxLag = Math.round(6000 / MIN_BPM);
  let bestScore = -Infinity;
  let bestLag = minLag;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i += 2) s += flux[i] * flux[i + lag];
    if (s > bestScore) { bestScore = s; bestLag = lag; }
  }
  return bestLag;
}

/** Desloca a grade para maximizar a energia de ataque sobre ela. */
function findPhase(flux: Float64Array, lag: number): number {
  let bestScore = -Infinity;
  let bestPhase = 0;
  for (let ph = 0; ph < lag; ph++) {
    let s = 0;
    for (let i = ph; i < flux.length; i += lag) s += flux[i];
    if (s > bestScore) { bestScore = s; bestPhase = ph; }
  }
  return bestPhase;
}

/**
 * Correlação normalizada entre as janelas que ANTECEDEM t1 e t2.
 *
 * Compara o que vem ANTES de cada ponto de propósito: a emenda salta de p2
 * de volta para p1, então o que precisa combinar é a música que desemboca
 * em cada um dos dois.
 */
function similarity(env: Float64Array, t1: number, t2: number, dur = 2.0): number {
  const win = Math.round(dur * 100);
  const i1 = Math.round(t1 * 100);
  const i2 = Math.round(t2 * 100);
  const a0 = Math.max(0, i1 - win);
  const b0 = Math.max(0, i2 - win);
  const len = Math.min(i1 - a0, i2 - b0);
  if (len < 10) return -1;

  let ma = 0, mb = 0;
  for (let i = 0; i < len; i++) { ma += env[a0 + i]; mb += env[b0 + i]; }
  ma /= len; mb /= len;

  let num = 0, na = 0, nb = 0;
  for (let i = 0; i < len; i++) {
    const da = env[a0 + i] - ma;
    const db = env[b0 + i] - mb;
    num += da * db; na += da * da; nb += db * db;
  }
  if (na === 0 || nb === 0) return -1;
  return num / Math.sqrt(na * nb);
}

/** Energia média nos 2 s que seguem t. */
function energyAt(env: Float64Array, t: number): number {
  const i = Math.round(t * 100);
  let s = 0;
  for (let k = 0; k < 200 && i + k < env.length; k++) s += env[i + k];
  return s / 200;
}

// ============== MAIN ==============

function main(): void {
  const argv = process.argv.slice(2);
  const audio = argv.find((a) => !a.startsWith('--'));
  if (!audio) {
    console.error('uso: bun run analyze.ts <audio> [--block-bars 16] [--top 12]');
    process.exit(1);
  }
  const flag = (name: string, def: number): number => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 && argv[i + 1] ? Number(argv[i + 1]) : def;
  };
  const blockBars = flag('block-bars', 16);
  const beatsPerBar = flag('beats-per-bar', 4);
  const top = flag('top', 12);

  const pcm = decodeMono(audio);
  const duration = pcm.length / SAMPLE_RATE;
  const env = envelope(pcm);
  const flux = onsetFlux(env);
  const lag = findTempoLag(flux);
  const phase = findPhase(flux, lag);

  const beat = lag / 100;
  const bpm = 6000 / lag;
  const bar = beat * beatsPerBar;
  const block = bar * blockBars;

  console.log(`duração         : ${duration.toFixed(2)} s`);
  console.log(`batida          : ${beat.toFixed(3)} s  ->  ${bpm.toFixed(1)} BPM`);
  console.log(`fase da grade   : ${(phase / 100).toFixed(3)} s`);
  console.log(`compasso        : ${bar.toFixed(3)} s (${beatsPerBar} batidas)`);
  console.log(`bloco a repetir : ${block.toFixed(3)} s (${blockBars} compassos)`);

  console.log('\n=== MAPA DE ENERGIA (RMS por 5 s) ===');
  for (let t = 0; t < duration; t += 5) {
    let sum = 0, n = 0;
    for (let i = t * 100; i < (t + 5) * 100 && i < env.length; i++) { sum += env[i]; n++; }
    if (!n) break;
    const r = sum / n;
    console.log(`${String(t).padStart(4)}-${String(t + 5).padStart(4)}s  ${r.toFixed(0).padStart(7)}  ${'#'.repeat(Math.round(r / 200))}`);
  }

  type Cand = { p1: number; p2: number; sim: number; e1: number; e2: number };
  const cands: Cand[] = [];
  for (let k = 0; ; k++) {
    const p1 = phase / 100 + k * bar;
    const p2 = p1 + block;
    if (p2 > duration - 2) break;
    if (p1 < 2) continue;
    cands.push({ p1, p2, sim: similarity(env, p1, p2), e1: energyAt(env, p1), e2: energyAt(env, p2) });
  }
  cands.sort((a, b) => b.sim - a.sim);

  console.log('\n=== CANDIDATOS (a emenda ocorre em p2, voltando para p1) ===');
  console.log('   p1(s)    p2(s) similaridade   energia1   energia2');
  for (const c of cands.slice(0, top)) {
    console.log(
      `${c.p1.toFixed(2).padStart(8)}${c.p2.toFixed(2).padStart(9)}` +
      `${c.sim.toFixed(3).padStart(13)}${c.e1.toFixed(0).padStart(11)}${c.e2.toFixed(0).padStart(11)}`,
    );
  }

  const best = cands[0];
  if (best) {
    console.log(
      `\nMELHOR: repetir [${best.p1.toFixed(2)} .. ${best.p2.toFixed(2)}] ` +
      `(${(best.p2 - best.p1).toFixed(2)} s), emenda em ${best.p2.toFixed(2)}, sim=${best.sim.toFixed(3)}`,
    );
    console.log(`Confira se as energias são parecidas (${best.e1.toFixed(0)} vs ${best.e2.toFixed(0)}).`);
    console.log('\nPróximo passo:');
    console.log(`  bun run build.ts '${audio}' saida.wav --p1 ${best.p1.toFixed(4)} --p2 ${best.p2.toFixed(4)}`);
  }
}

main();
