import type { CapabilityContract, CapabilityRunContext, CapabilityRunner } from './capability-runtime';
import { DEFAULTS, SAMPLE_RATE } from '../components/native/audio-engine';
import type { Settings, Track } from '../components/native/audio-engine';
import { runAudioExport } from '../components/native/run-audio-export';
import type { EncodeProgress } from '../components/native/run-audio-export';

export const joinContract: CapabilityContract = {
  id: 'join', operation: 'join-audio', title: 'Export sequence', summary: 'Join ordered audio clips into a single recording.',
  execution: 'client', privacy: 'in-browser', privacyNote: 'Source audio stays on this device.', params: DEFAULTS,
  inputs: [
    { id: 'clips', kind: 'file', label: 'Choose audio files', required: true, accept: ['.wav', '.mp3'], multiple: true },
    { id: 'format', kind: 'select', label: 'Output format', options: [{ value: 'wav', label: 'WAV' }, { value: 'mp3', label: 'MP3' }] },
    { id: 'boundary', kind: 'select', label: 'Between clips', options: [{ value: 'pause', label: 'Pause' }, { value: 'crossfade', label: 'Crossfade' }] },
    { id: 'seconds', kind: 'number', label: 'Duration in seconds', min: 0, max: 10, step: 0.1 },
  ],
  outputs: [{ kind: 'file', label: 'Joined recording' }],
  states: { idle: 'Add clips to export', working: 'Exporting audio', success: 'Joined recording', error: 'Unable to export audio', empty: 'Add at least two clips' },
  validation: [], limits: {}, telemetry: [],
};

type JoinContext = CapabilityRunContext & {
  tracks?: Track[];
  signal?: AbortSignal;
  onProgress?: (progress: EncodeProgress) => void;
};

const join: CapabilityRunner = async (values, context: JoinContext) => {
  const { tracks, signal = new AbortController().signal, onProgress = () => {} } = context;
  const input = values.clips;
  const files = Array.isArray(input) ? input : input instanceof File ? [input] : [];
  if ((tracks?.length ?? files.length) < 2) return { status: 'empty' };
  const format = values.format === 'mp3' || context.params.format === 'mp3' ? 'mp3' : 'wav';
  const boundary = values.boundary === 'crossfade' || context.params.boundary === 'crossfade' ? 'crossfade' : 'pause';
  const seconds = Number(values.seconds ?? context.params.seconds ?? 0);
  const bitrate = context.params.bitrate;
  const settings: Settings = { format, boundary, seconds: Number.isFinite(seconds) ? Math.min(10, Math.max(boundary === 'crossfade' ? 0.1 : 0, seconds)) : 0, match: context.params.match === true, bitrate: bitrate === 128 || bitrate === 320 ? bitrate : 192 };
  let decoder: AudioContext | undefined;
  try {
    const ordered = tracks ?? [];
    if (!tracks) {
      decoder = new AudioContext({ sampleRate: SAMPLE_RATE });
      for (const file of files) {
        signal.throwIfAborted();
        if (!/\.(mp3|wav)$/i.test(file.name)) return { status: 'error' };
        const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
        ordered.push({ channels: Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, i) => buffer.getChannelData(i)), inFrame: 0, outFrame: buffer.length });
      }
    }
    signal.throwIfAborted();
    const { blob } = await runAudioExport(ordered, settings, signal, onProgress);
    return { status: 'success', file: { url: URL.createObjectURL(blob), name: `joined-audio.${format}`, bytes: blob.size, mimeType: blob.type } };
  } catch {
    return { status: 'error' };
  } finally {
    if (decoder) await decoder.close().catch(() => {});
  }
};

export const capabilityContracts = [joinContract];
export const capabilityRunners = { 'join-audio': join as (values: Parameters<CapabilityRunner>[0], context: JoinContext) => ReturnType<CapabilityRunner> };
export function capabilityById(id?: string): CapabilityContract | undefined {
  return capabilityContracts.find(contract => contract.id === id);
}
