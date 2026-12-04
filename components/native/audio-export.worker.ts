import { Mp3Encoder } from '@breezystack/lamejs';
import { matchGain, mix, SAMPLE_RATE, timeline, type Track, type Settings } from './audio-engine';

self.onmessage = ({ data }: MessageEvent<{ tracks: Track[]; settings: Settings }>) => {
  try {
    const { tracks, settings } = data;
    const { spans, frames, channels } = timeline(tracks, settings);
    const progress = (stage: 'read' | 'join' | 'encode', value: number) => self.postMessage({ stage, value });
    if (!frames) throw new Error('empty');
    for (const [i, span] of spans.entries()) {
      if (settings.match) span.gain = matchGain(span);
      progress('read', 5 + 15 * (i + 1) / spans.length);
    }
    const wav = settings.format === 'wav';
    const bytes = frames * channels * 2;
    if (wav && bytes > 0xffffffff - 36) throw new Error('size');
    const mp3 = wav ? null : new Mp3Encoder(channels, SAMPLE_RATE, settings.bitrate);
    const parts: BlobPart[] = [];
    if (wav) {
      const header = new DataView(new ArrayBuffer(44));
      function tag(offset: number, s: string) { for (let i = 0; i < s.length; i++) header.setUint8(offset + i, s.charCodeAt(i)); }
      tag(0, 'RIFF'); header.setUint32(4, bytes + 36, true); tag(8, 'WAVE'); tag(12, 'fmt ');
      header.setUint32(16, 16, true); header.setUint16(20, 1, true); header.setUint16(22, channels, true);
      header.setUint32(24, SAMPLE_RATE, true); header.setUint32(28, SAMPLE_RATE * channels * 2, true);
      header.setUint16(32, channels * 2, true); header.setUint16(34, 16, true); tag(36, 'data'); header.setUint32(40, bytes, true);
      parts.push(header.buffer);
    }
    progress('join', 22);
    const block = wav ? 32768 : 1152 * 8;
    const pcm = Array.from({ length: channels }, () => new Float32Array(block));
    const quantize = (x: number) => Math.round(x <= 0 ? Math.max(-1, x) * 32768 : Math.min(1, x) * 32767);
    for (let at = 0; at < frames; at += block) {
      const n = Math.min(block, frames - at);
      mix(spans, pcm, at, n, settings.match);
      if (mp3) {
        const encoded = mp3.encodeBuffer(Int16Array.from(pcm[0].subarray(0, n), quantize), pcm[1] ? Int16Array.from(pcm[1].subarray(0, n), quantize) : undefined);
        parts.push(Uint8Array.from(encoded));
      } else {
        const chunk = new DataView(new ArrayBuffer(n * channels * 2));
        for (let i = 0; i < n; i++) for (let c = 0; c < channels; c++) chunk.setInt16((i * channels + c) * 2, quantize(pcm[c][i]), true);
        parts.push(chunk.buffer);
      }
      if (at % (block * 8) === 0) progress('encode', 25 + 74 * (at + n) / frames);
    }
    if (mp3) parts.push(Uint8Array.from(mp3.flush()));
    self.postMessage({ blob: new Blob(parts, { type: wav ? 'audio/wav' : 'audio/mpeg' }), frames });
  } catch { self.postMessage({ error: true }); }
};
