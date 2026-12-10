/**
 * 🎵 build — Monta a faixa esticada (ou encurtada) com emenda por amostra
 *
 * Esticar  (repete o bloco):  bun run build.ts in.mp3 out.wav --p1 20.27 --p2 52.27
 * Encurtar (remove o bloco):  bun run build.ts in.mp3 out.wav --p1 20.27 --p2 52.27 --cut
 *
 * O comprimento final é exatamente N ± (p2−p1): o crossfade consome material
 * que seria descartado, então a grade de compassos não se desloca.
 *
 * Requer ffmpeg no PATH.
 */

import { execFileSync } from 'child_process';
import { writeFileSync } from 'fs';

// ============== CONSTANTS ==============

const SAMPLE_RATE = 44100;
const CHANNELS = 2;

// ============== DECODE / ENCODE ==============

/** Decodifica para PCM 16-bit estéreo 44,1 kHz, direto em memória. */
function decodeStereo(path: string): Int16Array {
  const raw = execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-i', path,
      '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE), '-f', 's16le', 'pipe:1'],
    { maxBuffer: 1 << 30 },
  );
  return new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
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
 * Esticar: vai até p2, cruza de volta para p1, toca o resto do bloco e segue.
 *
 * O crossfade usa como material de SAÍDA o trecho x[p2 .. p2+L], que seria
 * descartado — por isso o comprimento final é exatamente N + (p2−p1).
 */
function extend(x: Int16Array, p1: number, p2: number, L: number): Int16Array {
  const frames = x.length / CHANNELS;
  const out = new Int16Array((frames + (p2 - p1)) * CHANNELS);
  let w = 0;

  out.set(x.subarray(0, p2 * CHANNELS), w); w += p2 * CHANNELS;

  for (let i = 0; i < L; i++) {
    const t = (i + 0.5) / L;
    const fo = Math.cos((t * Math.PI) / 2);   // potência constante
    const fi = Math.sin((t * Math.PI) / 2);
    for (let c = 0; c < CHANNELS; c++) {
      out[w++] = clamp16(x[(p2 + i) * CHANNELS + c] * fo + x[(p1 + i) * CHANNELS + c] * fi);
    }
  }

  out.set(x.subarray((p1 + L) * CHANNELS, p2 * CHANNELS), w); w += (p2 - p1 - L) * CHANNELS;
  out.set(x.subarray(p2 * CHANNELS), w);
  return out;
}

/** Encurtar: vai até p1, cruza para p2 e segue. */
function shorten(x: Int16Array, p1: number, p2: number, L: number): Int16Array {
  const frames = x.length / CHANNELS;
  const out = new Int16Array((frames - (p2 - p1)) * CHANNELS);
  let w = 0;

  out.set(x.subarray(0, p1 * CHANNELS), w); w += p1 * CHANNELS;

  for (let i = 0; i < L; i++) {
    const t = (i + 0.5) / L;
    const fo = Math.cos((t * Math.PI) / 2);
    const fi = Math.sin((t * Math.PI) / 2);
    for (let c = 0; c < CHANNELS; c++) {
      out[w++] = clamp16(x[(p1 + i) * CHANNELS + c] * fo + x[(p2 + i) * CHANNELS + c] * fi);
    }
  }

  out.set(x.subarray((p2 + L) * CHANNELS), w);
  return out;
}

// ============== MAIN ==============

function main(): void {
  const argv = process.argv.slice(2);
  const positional = argv.filter((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));
  const [src, dst] = positional;
  const flag = (name: string): number | undefined => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 && argv[i + 1] ? Number(argv[i + 1]) : undefined;
  };
  const p1s = flag('p1');
  const p2s = flag('p2');
  const fade = flag('fade') ?? 0.20;
  const cut = argv.includes('--cut');

  if (!src || !dst || p1s === undefined || p2s === undefined) {
    console.error('uso: bun run build.ts <in> <out.wav> --p1 <s> --p2 <s> [--fade 0.2] [--cut]');
    process.exit(1);
  }

  const x = decodeStereo(src);
  const frames = x.length / CHANNELS;
  const p1 = Math.round(p1s * SAMPLE_RATE);
  const p2 = Math.round(p2s * SAMPLE_RATE);
  const L = Math.round(fade * SAMPLE_RATE);

  if (!(p1 >= 0 && p1 < p2 && p2 <= frames)) {
    console.error(`p1/p2 fora da faixa (duração ${(frames / SAMPLE_RATE).toFixed(2)} s)`);
    process.exit(1);
  }
  if (p2 + L > frames) {
    console.error('sem material depois de p2 para o crossfade; reduza --fade ou escolha p2 menor');
    process.exit(1);
  }

  const out = cut ? shorten(x, p1, p2, L) : extend(x, p1, p2, L);
  writeWav(dst, out);

  const total = out.length / CHANNELS / SAMPLE_RATE;
  const delta = (cut ? -1 : 1) * (p2 - p1) / SAMPLE_RATE;
  const expected = frames / SAMPLE_RATE + delta;

  console.log(`original : ${(frames / SAMPLE_RATE).toFixed(3)} s`);
  console.log(`resultado: ${total.toFixed(3)} s  (${delta >= 0 ? '+' : ''}${delta.toFixed(3)} s)`);
  console.log(`emenda em: ${(cut ? p1s : p2s).toFixed(3)} s  <- OUÇA ESTE PONTO`);
  if (Math.abs(total - expected) > 0.001) {
    console.log(`AVISO: comprimento fora do esperado (${expected.toFixed(3)}), alinhamento pode ter se perdido`);
  }
}

main();
