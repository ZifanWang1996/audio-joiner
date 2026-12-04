export const SAMPLE_RATE = 44100;
export type Settings = { format: 'wav' | 'mp3'; boundary: 'pause' | 'crossfade'; seconds: number; match: boolean; bitrate: 128 | 192 | 320 };
export const DEFAULTS: Settings = { format: 'wav', boundary: 'pause', seconds: 0, match: false, bitrate: 192 };
export type Track = { channels: Float32Array[]; inFrame: number; outFrame: number };
export type Span = Track & { at: number; end: number; fadeIn: number; fadeOut: number; gain: number };
export function timeline(tracks: Track[], settings: Settings) {
  const spans: Span[] = [];
  const gap = Math.round(Math.max(0, Math.min(10, settings.seconds)) * SAMPLE_RATE);
  for (const track of tracks) {
    const previous = spans.at(-1);
    const length = track.outFrame - track.inFrame;
    const blend = previous && settings.boundary === 'crossfade' ? Math.min(gap, length, previous.end - previous.at - previous.fadeIn) : 0;
    if (previous) previous.fadeOut = blend;
    const at = previous ? previous.end + (settings.boundary === 'pause' ? gap : -blend) : 0;
    spans.push({ ...track, at, end: at + length, fadeIn: blend, fadeOut: 0, gain: 1 });
  }
  return { spans, frames: spans.at(-1)?.end ?? 0, channels: tracks.some(t => t.channels.length > 1) ? 2 : 1 };
}
export function matchGain(span: Span) {
  let sum = 0;
  for (const samples of span.channels) for (let i = span.inFrame; i < span.outFrame; i++) sum += samples[i] ** 2;
  const rms = Math.sqrt(sum / ((span.outFrame - span.inFrame) * span.channels.length));
  return rms > 0.0001 ? Math.min(8, 0.1259 / rms) : 1;
}
export function mix(spans: Span[], outputs: Float32Array[], at: number, frames: number, limiter: boolean) {
  for (const out of outputs) out.fill(0, 0, frames);
  for (const span of spans) {
    if (span.end <= at) continue;
    if (span.at >= at + frames) break;
    for (let ch = 0; ch < outputs.length; ch++) {
      const source = span.channels[ch] ?? span.channels[0];
      for (let i = Math.max(at, span.at); i < Math.min(at + frames, span.end); i++) {
        const local = i - span.at;
        const inWeight = span.fadeIn && local < span.fadeIn ? (local + .5) / span.fadeIn : 1;
        const outWeight = span.fadeOut && i >= span.end - span.fadeOut ? (span.end - i - .5) / span.fadeOut : 1;
        outputs[ch][i - at] += source[span.inFrame + local] * span.gain * inWeight * outWeight;
      }
    }
  }
  if (limiter) for (let i = 0; i < frames; i++) {
    let peak = 0;
    for (const out of outputs) peak = Math.max(peak, Math.abs(out[i]));
    if (peak > .95) for (const out of outputs) out[i] *= .95 / peak;
  }
}
export const clock = (seconds: number) => {
  const rounded = Math.max(0, Math.round(seconds));
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
};
export function peaks(buffer: AudioBuffer, count = 56) {
  const sound = buffer.getChannelData(0);
  return Array.from({ length: count }, (_, bin) => {
    let max = 0;
    const start = Math.floor(bin * sound.length / count);
    const end = Math.floor((bin + 1) * sound.length / count);
    for (let i = start; i < end; i++) max = Math.max(max, Math.abs(sound[i]));
    return max;
  });
}
