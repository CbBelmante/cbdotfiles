/**
 * 🔔 oneshot — Extrai um toque isolado e monta variações de N repetições
 *
 * Uso: bun run oneshot.ts <in> <prefixo> --at 11.65 --tail 0.89 [--times 1,2,3]
 *
 * Gera <prefixo>_1x.wav, <prefixo>_2x.wav, ... Os toques se SOMAM com
 * sobreposição (é assim que sino repetido soa: a cauda do anterior ainda está
 * tocando), e todos os arquivos saem com o MESMO ganho, para o conjunto ficar
 * consistente entre si.
 *
 * Requer ffmpeg no PATH.
 */

import { execFileSync } from 'child_process';
import { writeFileSync } from 'fs';

// ============== CONSTANTS ==============

const SAMPLE_RATE = 44100;
const CHANNELS = 2;
/** Pico alvo da saída, com folga para não estourar em quem for reencodar. */
const TARGET_PEAK_DB = -1;

// ============== DECODE / ENCODE ==============

/** Converte o buffer do ffmpeg em Int16Array, copiando se vier desalinhado. */
function toInt16(raw: Buffer): Int16Array {
  const buf = raw.byteOffset % 2 === 0 ? raw : Buffer.from(raw);
  return new Int16Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 2));
}

/** Decodifica para PCM 16-bit estéreo 44,1 kHz, direto em memória. */
function decodeStereo(path: string): Int16Array {
  const raw = execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-i', path,
      '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), '-f', 's16le', 'pipe:1'],
    { maxBuffer: 1 << 30 },
  );
  return toInt16(raw);
}

/** Escreve WAV PCM 16-bit com cabeçalho de 44 bytes. */
function writeWav(path: string, samples: Int16Array): void {
  const dataBytes = samples.length * 2;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);               // tamanho do bloco fmt
  header.writeUInt16LE(1, 20);                // PCM
  header.writeUInt16LE(CHANNELS, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * CHANNELS * 2, 28);  // byte rate
  header.writeUInt16LE(CHANNELS * 2, 32);     // block align
  header.writeUInt16LE(16, 34);               // bits por amostra
  header.write('data', 36);
  header.writeUInt32LE(dataBytes, 40);
  const body = Buffer.from(samples.buffer, samples.byteOffset, dataBytes);
  writeFileSync(path, Buffer.concat([header, body]));
}

// ============== BUILD ==============

const clamp16 = (v: number): number => (v > 32767 ? 32767 : v < -32768 ? -32768 : Math.round(v));

/**
 * Recorta o toque em Float64 (um canal intercalado, como o PCM).
 *
 * Começa `pre` segundos ANTES do ataque: o detector marca o vale, mas o
 * transiente precisa de um instante de ar antes dele para não soar cortado.
 * A entrada leva um fade curtíssimo (só para matar o degrau da primeira
 * amostra) e o fim leva um fade de saída, senão a cauda truncada estala.
 */
function cutOneShot(
  x: Int16Array,
  at: number,
  tail: number,
  pre: number,
  fadeIn: number,
  fadeOut: number,
): Float64Array {
  const frames = Math.floor(x.length / CHANNELS);
  const start = Math.max(0, Math.round((at - pre) * SAMPLE_RATE));
  const len = Math.min(Math.round((pre + tail) * SAMPLE_RATE), frames - start);
  const nIn = Math.max(1, Math.round(fadeIn * SAMPLE_RATE));
  const nOut = Math.max(1, Math.round(fadeOut * SAMPLE_RATE));

  const out = new Float64Array(len * CHANNELS);
  for (let i = 0; i < len; i++) {
    let g = 1;
    if (i < nIn) g *= i / nIn;
    const fromEnd = len - 1 - i;
    if (fromEnd < nOut) g *= fromEnd / nOut;
    for (let c = 0; c < CHANNELS; c++) out[i * CHANNELS + c] = x[(start + i) * CHANNELS + c] * g;
  }
  return out;
}

/** Soma `times` cópias do toque, espaçadas por `interval` segundos. */
function layer(shot: Float64Array, times: number, interval: number): Float64Array {
  const shotFrames = shot.length / CHANNELS;
  const step = Math.round(interval * SAMPLE_RATE);
  const frames = shotFrames + step * (times - 1);
  const out = new Float64Array(frames * CHANNELS);
  for (let k = 0; k < times; k++) {
    const off = k * step * CHANNELS;
    for (let i = 0; i < shot.length; i++) out[off + i] += shot[i];
  }
  return out;
}

const peakOf = (buf: Float64Array): number => {
  let p = 0;
  for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > p) p = v; }
  return p;
};

// ============== MAIN ==============

function main(): void {
  const argv = process.argv.slice(2);
  const positional: string[] = [];
  const flags = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { flags.set(argv[i].slice(2), argv[i + 1] ?? ''); i++; }
    else positional.push(argv[i]);
  }
  const [src, prefix] = positional;
  const num = (name: string, def: number): number => {
    const v = flags.get(name);
    return v !== undefined && v !== '' ? Number(v) : def;
  };

  const at = flags.has('at') ? Number(flags.get('at')) : NaN;
  const tail = num('tail', 1.0);
  const pre = num('pre', 0.015);
  const fadeIn = num('fade-in', 0.003);
  const fadeOut = num('fade-out', 0.05);
  const interval = num('interval', 0.4);
  const times = (flags.get('times') ?? '1,2,3')
    .split(',').map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n >= 1);

  if (!src || !prefix || !Number.isFinite(at)) {
    console.error('uso: bun run oneshot.ts <in> <prefixo> --at <s> [--tail 1.0]');
    console.error('     [--times 1,2,3] [--interval 0.4] [--pre 0.015] [--fade-out 0.05]');
    process.exit(1);
  }
  if (!times.length) { console.error('--times vazio'); process.exit(1); }

  const x = decodeStereo(src);
  const frames = Math.floor(x.length / CHANNELS);
  const duration = frames / SAMPLE_RATE;
  if (at < 0 || at >= duration) {
    console.error(`--at fora da faixa (duração ${duration.toFixed(3)} s)`);
    process.exit(1);
  }

  const shot = cutOneShot(x, at, tail, pre, fadeIn, fadeOut);
  const shotDur = shot.length / CHANNELS / SAMPLE_RATE;
  if (shotDur < pre + 0.05) {
    console.error('toque recortado ficou curto demais; confira --at e --tail');
    process.exit(1);
  }

  // Um ganho só para todo o conjunto: calculado na variação mais alta (a de
  // mais camadas). Normalizar cada arquivo por conta própria faria o 1x sair
  // tão alto quanto o 3x, e aí o conjunto perde a relação entre as partes.
  const built = times.map((n) => ({ n, buf: layer(shot, n, interval) }));
  const loudest = Math.max(...built.map((b) => peakOf(b.buf)));
  const target = 32767 * Math.pow(10, TARGET_PEAK_DB / 20);
  const gain = loudest > target ? target / loudest : 1;

  console.log(`origem      : ${duration.toFixed(3)} s`);
  console.log(`toque       : ${at.toFixed(3)} s  ->  ${shotDur.toFixed(3)} s de one-shot`);
  console.log(`intervalo   : ${interval.toFixed(3)} s entre ataques`);
  console.log(
    `ganho comum : ${(20 * Math.log10(gain)).toFixed(2)} dB` +
    `${gain < 1 ? ' (as camadas somadas passariam do alvo)' : ' (não precisou atenuar)'}`,
  );
  if (interval < shotDur) {
    console.log(`sobreposição: ${(shotDur - interval).toFixed(3)} s — as caudas se somam, como num sino real`);
  } else {
    console.log('sobreposição: nenhuma — os toques saem separados, com silêncio entre eles');
  }
  console.log('');

  for (const { n, buf } of built) {
    const out = new Int16Array(buf.length);
    for (let i = 0; i < buf.length; i++) out[i] = clamp16(buf[i] * gain);
    const path = `${prefix}_${n}x.wav`;
    writeWav(path, out);
    const pk = 20 * Math.log10(Math.max(peakOf(buf) * gain, 1) / 32767);
    console.log(
      `${path}  ${(buf.length / CHANNELS / SAMPLE_RATE).toFixed(3)} s  pico ${pk.toFixed(1)} dBFS`,
    );
  }
  console.log('\nOUÇA os três: o 1x define o som, o 3x mostra se a soma das caudas embarrou.');
}

main();
