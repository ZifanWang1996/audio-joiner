import type { Settings, Track } from './audio-engine';
export type EncodeProgress = { stage: 'read' | 'join' | 'encode'; value: number };
export type EncodeResult = { blob: Blob; frames: number };
export function runAudioExport(tracks: Track[], settings: Settings, signal: AbortSignal, onProgress: (progress: EncodeProgress) => void) {
  return new Promise<EncodeResult>((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL('./audio-export.worker.ts', import.meta.url));
    const abort = () => { close(); reject(signal.reason); };
    const close = () => { worker.terminate(); signal.removeEventListener('abort', abort); };
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data }) => {
      if (data.stage) { onProgress(data); return; }
      close();
      if (data.error) reject(new Error('Export failed'));
      else resolve(data);
    };
    worker.onerror = () => { close(); reject(new Error('Export failed')); };
    try { worker.postMessage({ tracks, settings }); } catch (error) { close(); reject(error); }
  });
}
