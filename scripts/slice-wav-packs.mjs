import fs from 'fs';
import path from 'path';

function readWavPcm16(filePath) {
  const buf = fs.readFileSync(filePath);
  // Find 'data' chunk robustly
  let offset = 12;
  let sampleRate = 24000;
  let dataOffset = 44;
  let dataSize = buf.length - 44;
  while (offset < buf.length - 8) {
    const id = buf.subarray(offset, offset + 4).toString('ascii');
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      sampleRate = buf.readUInt32LE(offset + 12);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = size;
      break;
    }
    offset += 8 + size;
  }
  const numSamples = Math.floor(dataSize / 2);
  const samples = new Int16Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    samples[i] = buf.readInt16LE(dataOffset + i * 2);
  }
  return { sampleRate, samples };
}

function writeWavPcm16(filePath, samples, sampleRate) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const dataSize = samples.length * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    buf.writeInt16LE(samples[i], 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function findSegments(samples, sampleRate, expectedCount) {
  const winMs = 20;
  const winLen = Math.floor((sampleRate * winMs) / 1000);
  const totalWins = Math.floor(samples.length / winLen);
  const rms = new Float32Array(totalWins);
  for (let w = 0; w < totalWins; w++) {
    let sum = 0;
    const base = w * winLen;
    for (let i = 0; i < winLen; i++) {
      const v = samples[base + i] / 32768;
      sum += v * v;
    }
    rms[w] = Math.sqrt(sum / winLen);
  }

  // Try adaptive silence gap thresholds to hit expectedCount cleanly
  const minGaps = [0.65, 0.55, 0.75, 0.45, 0.85, 0.35, 0.95, 0.3];
  const rmsThreshes = [0.015, 0.02, 0.01, 0.028, 0.035, 0.008];

  const extract = (thresh, minGapSec) => {
    const minGapWins = Math.round((minGapSec * 1000) / winMs);
    const minSegWins = 6; // >= 120ms
    const segs = [];
    let inSeg = false;
    let startW = 0;
    let silenceCount = 0;
    for (let w = 0; w < totalWins; w++) {
      const loud = rms[w] >= thresh;
      if (!inSeg) {
        if (loud) {
          inSeg = true;
          startW = w;
          silenceCount = 0;
        }
      } else {
        if (loud) {
          silenceCount = 0;
        } else {
          silenceCount++;
          if (silenceCount >= minGapWins) {
            const endW = w - silenceCount + 1;
            if (endW - startW >= minSegWins) {
              segs.push({ startW, endW });
            }
            inSeg = false;
            silenceCount = 0;
          }
        }
      }
    }
    if (inSeg) {
      const endW = totalWins - silenceCount;
      if (endW - startW >= minSegWins) segs.push({ startW, endW });
    }
    return segs;
  };

  for (const g of minGaps) {
    for (const t of rmsThreshes) {
      const segs = extract(t, g);
      if (segs.length === expectedCount) {
        return { segs, winLen, thresh: t, minGapSec: g, exact: true };
      }
    }
  }
  const fallback = extract(0.018, 0.6);
  return { segs: fallback, winLen, thresh: 0.018, minGapSec: 0.6, exact: false };
}

function normalizePeak(samples) {
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > maxAbs) maxAbs = a;
  }
  if (maxAbs < 100) return samples;
  const target = 29000;
  const gain = Math.min(2.2, target / maxAbs);
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = Math.max(-32768, Math.min(32767, Math.round(samples[i] * gain)));
  }
  return out;
}

const outRoot = path.join(process.cwd(), 'public', 'audio', 'bengali');

const PACKS = [
  {
    src: '/tmp/referee_pack.wav',
    names: [
      'referee/fight_start_en.wav',
      'referee/bhalo_kore_khelo.wav',
      'referee/niyom_mene_khelo.wav',
      'referee/sabdhane.wav',
      'referee/thamun.wav',
      'referee/amake_marben_na.wav',
      'referee/prastut_hao.wav',
      'referee/niche_pore_gechhe.wav',
      'referee/hold_legechhe.wav',
      'referee/thamun_dariye_khelun.wav',
      'referee/ko_khela_shesh.wav',
      'referee/tap_korechhe.wav',
      'referee/somoy_shesh.wav',
      'referee/bhalo_bachale.wav',
    ],
  },
  {
    src: '/tmp/player_male_pack.wav',
    names: [
      'player/balta_khelte_pare_na_m.wav',
      'player/miss_korli_m.wav',
      'player/etodin_dhore_shikhe_m.wav',
      'player/dekhli_kemon_marlam_m.wav',
      'player/toke_hariyei_chharbo_m.wav',
      'player/dhur_thik_kore_mar_m.wav',
      'player/eta_ki_khelchish_m.wav',
      'player/bhalo_kore_khel_m.wav',
      'player/ebar_dekh_m.wav',
      'player/ar_parbi_na_m.wav',
      'player/dhur_abar_miss_m.wav',
    ],
  },
  {
    src: '/tmp/player_female_pack.wav',
    names: [
      'player/balta_khelte_pare_na_f.wav',
      'player/miss_korli_f.wav',
      'player/etodin_dhore_shikhe_f.wav',
      'player/dekhli_kemon_marlam_f.wav',
      'player/toke_hariyei_chharbo_f.wav',
      'player/dhur_thik_kore_mar_f.wav',
      'player/eta_ki_khelchish_f.wav',
      'player/bhalo_kore_khel_f.wav',
      'player/ebar_dekh_f.wav',
      'player/ar_parbi_na_f.wav',
      'player/dhur_abar_miss_f.wav',
    ],
  },
  {
    src: '/tmp/crowd_extra_pack.wav',
    names: [
      'crowd/oi_je_abar_marun_f1.wav',
      'crowd/miss_tease_m1.wav',
      'crowd/hay_hay_miss_f1.wav',
      'crowd/eta_ki_holo_m1.wav',
      'crowd/thik_kore_marun_m1.wav',
    ],
  },
];

for (const pack of PACKS) {
  if (!fs.existsSync(pack.src)) {
    console.log('SKIP missing:', pack.src);
    continue;
  }
  const { sampleRate, samples } = readWavPcm16(pack.src);
  const res = findSegments(samples, sampleRate, pack.names.length);
  console.log(
    `\nPack ${pack.src}: found ${res.segs.length}/${pack.names.length} (exact=${res.exact}, thresh=${res.thresh}, gap=${res.minGapSec}s)`
  );
  res.segs.forEach((s, i) => {
    const startSec = ((s.startW * res.winLen) / sampleRate).toFixed(2);
    const endSec = ((s.endW * res.winLen) / sampleRate).toFixed(2);
    console.log(`  [${i}] ${startSec}s - ${endSec}s (${(endSec - startSec).toFixed(2)}s) -> ${pack.names[i] ?? 'EXTRA'}`);
  });
  if (res.exact) {
    const padSamples = Math.floor(sampleRate * 0.06);
    res.segs.forEach((s, i) => {
      const start = Math.max(0, s.startW * res.winLen - padSamples);
      const end = Math.min(samples.length, s.endW * res.winLen + padSamples);
      const slice = normalizePeak(samples.subarray(start, end));
      const dest = path.join(outRoot, pack.names[i]);
      writeWavPcm16(dest, slice, sampleRate);
    });
    console.log(`  -> WROTE ${pack.names.length} normalized WAV clips!`);
  }
}
