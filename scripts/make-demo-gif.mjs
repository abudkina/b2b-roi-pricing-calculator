/**
 * Минимальный GIF89a-энкодер (палитра 16 цветов, без сжатия LZW-таблиц — упрощённый LZW).
 * Для демо-кадров фиксированного размера.
 */
function createAnimatedGif(frames, width, height, delayCs = 40) {
  // frames: Uint8ClampedArray RGBA
  const bytes = [];
  const w = (n, v) => {
    for (let i = 0; i < n; i++) bytes.push((v >> (8 * i)) & 255);
  };

  // Header
  bytes.push(...[0x47, 0x49, 0x46, 0x38, 0x39, 0x61]); // GIF89a
  w(2, width);
  w(2, height);
  bytes.push(0xf0, 0x00, 0x00); // GCT flag + 2-color placeholder, will rebuild

  // Build global palette from first frame (quantized)
  const palette = quantize(frames[0], width, height, 16);
  // Rewrite packed field: GCT=1, res=7, sort=0, size=3 (16 colors => 2^4-1=3)
  bytes[10] = 0xf3;
  for (const [r, g, b] of palette) bytes.push(r, g, b);

  // Netscape loop
  bytes.push(0x21, 0xff, 0x0b);
  bytes.push(...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)));
  bytes.push(0x03, 0x01, 0xff, 0xff, 0x00);

  for (const frame of frames) {
    // Graphic control
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    w(2, delayCs);
    bytes.push(0x00, 0x00);
    // Image descriptor
    bytes.push(0x2c);
    w(2, 0);
    w(2, 0);
    w(2, width);
    w(2, height);
    bytes.push(0x00);
    // Image data
    const indexes = mapToPalette(frame, width, height, palette);
    const lzw = lzwEncode(indexes, 4);
    bytes.push(4); // LZW min code size
    for (let i = 0; i < lzw.length; i += 255) {
      const chunk = lzw.subarray(i, i + 255);
      bytes.push(chunk.length);
      bytes.push(...chunk);
    }
    bytes.push(0x00);
  }
  bytes.push(0x3b);
  return Buffer.from(bytes);
}

function quantize(rgba, width, height, n) {
  const palette = [];
  const step = Math.max(1, Math.floor((width * height) / n));
  for (let i = 0; i < n; i++) {
    const p = Math.min(width * height - 1, i * step) * 4;
    palette.push([rgba[p], rgba[p + 1], rgba[p + 2]]);
  }
  // Force brand colors
  palette[0] = [11, 61, 58];
  palette[1] = [255, 255, 255];
  palette[2] = [224, 159, 62];
  palette[3] = [238, 244, 241];
  return palette;
}

function mapToPalette(rgba, width, height, palette) {
  const out = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    let best = 0;
    let bestD = Infinity;
    for (let p = 0; p < palette.length; p++) {
      const dr = r - palette[p][0];
      const dg = g - palette[p][1];
      const db = b - palette[p][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    out[i] = best;
  }
  return out;
}

function lzwEncode(indexStream, minCodeSize) {
  const clear = 1 << minCodeSize;
  const end = clear + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = end + 1;
  const dict = new Map();
  const outBits = [];
  let bitBuf = 0;
  let bitLen = 0;

  const write = (code) => {
    bitBuf |= code << bitLen;
    bitLen += codeSize;
    while (bitLen >= 8) {
      outBits.push(bitBuf & 255);
      bitBuf >>= 8;
      bitLen -= 8;
    }
  };

  write(clear);
  let w = String(indexStream[0]);
  for (let i = 1; i < indexStream.length; i++) {
    const k = String(indexStream[i]);
    const wk = w + ',' + k;
    if (dict.has(wk)) {
      w = wk;
    } else {
      const code = w.includes(',') ? dict.get(w) : Number(w);
      write(code);
      if (nextCode < 4096) {
        dict.set(wk, nextCode++);
        if (nextCode === 1 << codeSize && codeSize < 12) codeSize++;
      } else {
        write(clear);
        dict.clear();
        codeSize = minCodeSize + 1;
        nextCode = end + 1;
      }
      w = k;
    }
  }
  write(w.includes(',') ? dict.get(w) : Number(w));
  write(end);
  if (bitLen > 0) outBits.push(bitBuf & 255);
  return Uint8Array.from(outBits);
}

/** Рисуем простые кадры кассы на Offscreen-подобном буфере */
function makeCounterFrames() {
  const width = 320;
  const height = 120;
  const values = [0, 15000, 32000, 51000, 68420];
  const frames = [];

  for (const value of values) {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      rgba[i * 4] = 11;
      rgba[i * 4 + 1] = 61;
      rgba[i * 4 + 2] = 58;
      rgba[i * 4 + 3] = 255;
    }
    // «Текст» цифры — блок белых пикселей пропорционально значению (схематично)
    const label = `$${value.toLocaleString('en-US')}`;
    drawTextApprox(rgba, width, height, label);
    frames.push(rgba);
  }
  return { frames, width, height };
}

function drawTextApprox(rgba, width, height, text) {
  // Рисуем белую полосу-«цифру» по центру
  const barW = Math.min(width - 40, 40 + text.length * 14);
  const x0 = Math.floor((width - barW) / 2);
  const y0 = 45;
  for (let y = y0; y < y0 + 28; y++) {
    for (let x = x0; x < x0 + barW; x++) {
      const i = (y * width + x) * 4;
      rgba[i] = 255;
      rgba[i + 1] = 255;
      rgba[i + 2] = 255;
    }
  }
  // Янтарный акцент сверху
  for (let y = 20; y < 28; y++) {
    for (let x = 40; x < width - 40; x++) {
      const i = (y * width + x) * 4;
      rgba[i] = 224;
      rgba[i + 1] = 159;
      rgba[i + 2] = 62;
    }
  }
}

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
await mkdir(dir, { recursive: true });
const { frames, width, height } = makeCounterFrames();
const gif = createAnimatedGif(frames, width, height, 50);
await writeFile(join(dir, 'demo.gif'), gif);
console.info('demo.gif создан', gif.length, 'байт');
