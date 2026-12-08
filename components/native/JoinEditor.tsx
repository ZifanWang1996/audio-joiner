'use client';

import { useEffect, useRef, useState } from 'react';
import type { UiStrings } from '../../lib/ui-strings';
import { formatMessage } from '../../lib/ui-strings';
import { clock, DEFAULTS, mix, peaks, SAMPLE_RATE, timeline, matchGain } from './audio-engine';
import type { Settings, Track } from './audio-engine';
import { capabilityRunners, joinContract } from '../../lib/capabilities';
import { ClipWave } from './ClipWave';
import { BatchEditor } from './BatchEditor';

type Clip = { id: string; name: string; track?: Track; peaks?: number[] };
type Result = { url: string; name: string; bytes: number; seconds: number; format: Settings['format']; wave: number[] };
const exampleNames = ['gettysburg-first.wav', 'gettysburg-second.wav'];
const accept = '.wav,.mp3,audio/wav,audio/mpeg';
const minTrimFrames = (track: Track) => Math.min(track.channels[0].length, Math.ceil(SAMPLE_RATE / 1000));

function trimBounds(track: Track, edge: 'inFrame' | 'outFrame') {
  const span = minTrimFrames(track);
  return edge === 'inFrame' ? [0, track.outFrame - span] : [track.inFrame + span, track.channels[0].length];
}

export default function JoinEditor({ t }: { t: UiStrings }) {
  const [clips, setClips] = useState<Clip[]>([]);
  const [history, setHistory] = useState<Clip[][]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [reading, setReading] = useState(false);
  const [drag, setDrag] = useState(false);
  const [work, setWork] = useState<{ label: string; value: number; eta: number }>();
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<Result>();
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [audition, setAudition] = useState<number>();
  const file = useRef<HTMLInputElement>(null);
  const replaceFile = useRef<HTMLInputElement>(null);
  const replacing = useRef('');
  const audio = useRef<HTMLAudioElement>(null);
  const context = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const job = useRef<AbortController | null>(null);
  const loading = useRef(false);
  const nextClipId = useRef(0);
  const url = useRef('');
  const start = useRef<HTMLButtonElement>(null);
  const tracks = clips.flatMap(clip => clip.track ? [clip.track] : []);
  const ready = tracks.length >= 2 && tracks.length === clips.length && !reading;
  const busy = Boolean(work) || reading;
  const ctx = () => context.current ??= new AudioContext({ sampleRate: SAMPLE_RATE });

  useEffect(() => () => {
    job.current?.abort();
    if (url.current) URL.revokeObjectURL(url.current);
    if (context.current) void context.current.close();
  }, []);

  function stopAudition() {
    if (source.current) {
      source.current.onended = null;
      source.current.stop();
      source.current.disconnect();
      source.current = null;
    }
    setAudition(undefined);
  }

  function resetResult() {
    stopAudition();
    audio.current?.pause();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = '';
    setResult(undefined);
    setPlaying(false);
    setPosition(0);
  }

  function change(next: Clip[], undoable = true) {
    resetResult();
    setNotice('');
    if (undoable) setHistory(items => [...items.slice(-11), clips]);
    setClips(next);
  }

  async function load(input: File[] | (() => Promise<File[]>), replace?: string) {
    if ((Array.isArray(input) && !input.length) || loading.current || job.current) return;
    loading.current = true;
    setReading(true);
    resetResult();
    setNotice('');
    try {
      const files = typeof input === 'function' ? await input() : input;
      setHistory(items => [...items.slice(-11), clips]);
      const additions = files.map(f => ({ id: replace || String(++nextClipId.current), name: f.name }));
      let next: Clip[] = replace ? clips.map(c => c.id === replace ? additions[0] : c) : [...clips, ...additions];
      setClips(next);
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        try {
          if (!/\.(mp3|wav)$/i.test(f.name)) continue;
          const buffer = await ctx().decodeAudioData(await f.arrayBuffer());
          if (!buffer.length) continue;
          const channels = Array.from({ length: Math.min(buffer.numberOfChannels, 2) }, (_, n) => buffer.getChannelData(n));
          const decoded: Clip = { ...additions[i], peaks: peaks(buffer), track: { channels, inFrame: 0, outFrame: buffer.length } };
          next = next.map(c => c.id === decoded.id ? decoded : c);
          setClips(next);
        } catch { /* The row remains available for replacement or removal. */ }
      }
    } catch {
      setNotice('Could not load the speech example. Try again or choose your own files.');
    } finally {
      loading.current = false;
      setReading(false);
    }
  }

  function reorder(index: number, offset: number) {
    const other = index + offset;
    if (other < 0 || other >= clips.length) return;
    const next = [...clips];
    [next[index], next[other]] = [next[other], next[index]];
    change(next);
  }

  function trim(clip: Clip, edge: 'inFrame' | 'outFrame', value: string) {
    if (!clip.track || !value.trim() || !Number.isFinite(+value)) return;
    const track = clip.track;
    const frame = Math.round(+value * SAMPLE_RATE);
    const [min, max] = trimBounds(track, edge);
    const bounded = Math.max(min, Math.min(max, frame));
    if (bounded !== track[edge]) change(clips.map(c => c.id === clip.id ? { ...c, track: { ...track, [edge]: bounded } } : c), false);
  }

  function adjust(delta: Partial<Settings>) {
    resetResult();
    setSettings(value => ({ ...value, ...delta }));
  }

  async function listen(index: number) {
    const wasPlaying = audition === index;
    stopAudition();
    if (wasPlaying) return;
    audio.current?.pause();
    const a = clips[index].track;
    const b = clips[index + 1].track;
    if (!a || !b) return;
    try {
      const { spans } = timeline([a, b], settings);
      if (settings.match) spans.forEach(s => { s.gain = matchGain(s); });
      const left = Math.max(0, Math.min(spans[0].end, spans[1].at) - 2 * SAMPLE_RATE);
      const right = Math.min(spans[1].end, Math.max(spans[0].end, spans[1].at) + 2 * SAMPLE_RATE);
      const ac = ctx();
      const buffer = ac.createBuffer(2, right - left, SAMPLE_RATE);
      mix(spans, [buffer.getChannelData(0), buffer.getChannelData(1)], left, buffer.length, settings.match);
      const node = ac.createBufferSource();
      node.buffer = buffer;
      node.connect(ac.destination);
      node.onended = () => { if (source.current === node) { source.current = null; setAudition(undefined); } node.disconnect(); };
      await ac.resume();
      source.current = node;
      node.start();
      setAudition(index);
    } catch { setNotice(t.playError); }
  }

  async function exportAudio() {
    if (job.current || loading.current) return;
    if (!ready) return;
    resetResult();
    setNotice('');
    const run = new AbortController();
    job.current = run;
    setWork({ label: t.reading, value: 0, eta: 0 });
    const started = performance.now();
    try {
      const encoded = await capabilityRunners[joinContract.operation as 'join-audio']({}, { params: settings, tracks, signal: run.signal, onProgress: p => {
        const value = Math.round(p.value);
        setWork({ label: p.stage === 'read' ? t.reading : p.stage === 'join' ? t.joining : t.encoding, value, eta: value > 0 ? Math.ceil((performance.now() - started) / 1000 * (100 - value) / value) : 0 });
      } });
      if (encoded.status !== 'success' || !encoded.file || !encoded.frames) throw new Error('Export failed');
      url.current = encoded.file.url;
      const frameCount = encoded.frames;
      const { spans } = timeline(tracks, settings);
      if (settings.match) spans.forEach(s => { s.gain = matchGain(s); });
      const wave = Array.from({ length: 96 }, (_, i) => {
        const n = Math.min(1024, frameCount - Math.floor(frameCount * i / 96));
        const values = [new Float32Array(n), new Float32Array(n)];
        mix(spans, values, Math.floor(frameCount * (i / 96)), n, settings.match);
        return values.reduce((p, channel) => channel.reduce((max, v) => Math.max(max, Math.abs(v)), p), 0);
      });
      setResult({ url: url.current, name: encoded.file.name, bytes: encoded.file.bytes, seconds: frameCount / SAMPLE_RATE, format: settings.format, wave });
    } catch { setNotice(run.signal.aborted ? t.stopped : t.exportError); }
    finally { job.current = null; setWork(undefined); }
  }

  return <section className="join-editor" data-tool="join" data-tool-id="join" data-capability={joinContract.id} data-operation={joinContract.operation} aria-labelledby="join-label">
    <h2 id="join-label">{t.sequence}</h2>
    <div className={`drop-zone${drag ? ' drag-over' : ''}${clips.length ? ' has-clips' : ''}`} onDragOver={e => { e.preventDefault(); if (!busy) setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); void load(Array.from(e.dataTransfer.files)); }}>
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/></svg>
      <p>{t.drop}</p>
      {clips.length !== 1 && <button type="button" className="button" aria-controls="join-clips" disabled={busy} onClick={() => file.current?.click()}>{clips.length ? t.add : t.choose}</button>}
      {clips.length === 0 && <div className="speech-example">
        <button type="button" className="quiet" data-shipsite-example disabled={busy} onClick={() => void load(() => Promise.all(exampleNames.map(async name => {
          const response = await fetch(`/examples/${name}`);
          if (!response.ok) throw new Error('Example unavailable');
          return new File([await response.blob()], name, { type: 'audio/wav' });
        })))}>Try two speech clips</button>
        <a data-shipsite-example-credit href="https://archive.org/details/gettysburg_address4_librivox">The Gettysburg Address — Jim Cadwell, LibriVox (public domain; two excerpts)</a>
      </div>}
    </div>
    <input hidden id="join-clips" disabled={busy} ref={file} type="file" accept={accept} multiple aria-label={t.choose} data-input="clips" data-tool-input="clips" onClick={e => { e.currentTarget.value = ''; }} onChange={e => { void load(Array.from(e.currentTarget.files ?? [])); }} />
    <input hidden ref={replaceFile} type="file" accept={accept} aria-label={t.replace} onChange={e => { void load(Array.from(e.currentTarget.files ?? []), replacing.current); e.currentTarget.value = ''; }} />
    {clips.length > 0 && <ol className="queue" aria-label={t.queue}>{clips.map((clip, i) => <li key={clip.id} data-clip>
      <div className="clip-row">
        <span className="clip-index" aria-hidden="true">{i + 1}</span>
        <div className="clip-title"><strong>{clip.name}</strong>{clip.track && <small>{clock((clip.track.outFrame - clip.track.inFrame) / SAMPLE_RATE)}</small>}</div>
        {clip.peaks && <ClipWave peaks={clip.peaks} />}
        <div className="clip-actions">
          <button className="quiet" disabled={busy || !i} onClick={() => reorder(i, -1)} aria-label={`${t.up} ${clip.name}`}>{t.up}</button>
          <button className="quiet" disabled={busy || i === clips.length - 1} onClick={() => reorder(i, 1)} aria-label={`${t.down} ${clip.name}`}>{t.down}</button>
          <button className="quiet" disabled={busy} onClick={() => { replacing.current = clip.id; replaceFile.current?.click(); }} aria-label={`${t.replace} ${clip.name}`}>{t.replace}</button>
          <button className="quiet" disabled={busy} onClick={() => change(clips.filter(c => c.id !== clip.id))} aria-label={`${t.remove} ${clip.name}`}>{t.remove}</button>
        </div>
      </div>
      {!clip.track && !reading && <p className="clip-error" role="alert">{t.invalid}</p>}
      {clip.track && <details className="trim" open><summary>{t.trim}</summary><div className="trim-grid">{(['inFrame', 'outFrame'] as const).map(edge => {
        const seconds = clip.track![edge] / SAMPLE_RATE;
        const [minFrame, maxFrame] = trimBounds(clip.track!, edge);
        const label = edge === 'inFrame' ? t.start : t.end;
        const rangeId = `join-trim-${clip.id}-${edge}`;
        return <div key={edge}>
          <label htmlFor={rangeId}>{t.trim} {label} · {clip.name}</label>
          <input id={rangeId} name={edge === 'inFrame' ? 'trim-start-seconds' : 'trim-end-seconds'} data-input={edge === 'inFrame' ? 'trim-start-seconds' : 'trim-end-seconds'} disabled={busy} type="range" min={minFrame / SAMPLE_RATE} max={maxFrame / SAMPLE_RATE} step="any" value={seconds} onChange={e => trim(clip, edge, e.target.value)} />
          <input aria-label={edge === 'inFrame' ? 'Exact start time in seconds' : 'Exact end time in seconds'} disabled={busy} type="number" min={minFrame / SAMPLE_RATE} max={maxFrame / SAMPLE_RATE} step="any" value={+seconds.toFixed(3)} onChange={e => trim(clip, edge, e.target.value)} />
        </div>;
      })}</div></details>}
      {clip.track && clips[i + 1]?.track && <button type="button" className="quiet seam" data-audition disabled={busy} onClick={() => void listen(i)}>{formatMessage(audition === i ? t.stopAudition : t.audition, { start: i + 1, end: i + 2 })}</button>}
    </li>)}</ol>}
    <div className="editor-bar">
      <label className="format-control">{t.format}<select data-input="format" data-tool-input="format" value={settings.format} disabled={busy} onChange={e => adjust({ format: e.target.value as Settings['format'] })}><option value="wav">WAV</option><option value="mp3">MP3</option></select></label>
      <details className="more-options"><summary>{t.more}</summary><div className="option-fields">
        <label>{t.between}<select id="boundary" data-input="boundary" data-tool-input="boundary" disabled={busy} value={settings.boundary} onChange={e => adjust({ boundary: e.target.value as Settings['boundary'], seconds: e.target.value === 'crossfade' ? Math.max(0.1, settings.seconds) : settings.seconds })}><option value="pause">{t.pauseGap}</option><option value="crossfade">{t.crossfade}</option></select></label>
        <label>{t.seconds}<input id="seconds" data-input="seconds" data-tool-input="seconds" disabled={busy} type="number" min={settings.boundary === 'crossfade' ? 0.1 : 0} max={10} step={0.1} value={settings.seconds} onChange={e => adjust({ seconds: Math.max(settings.boundary === 'crossfade' ? 0.1 : 0, Math.min(10, Number(e.target.value))) })}/></label>
        {settings.format === 'mp3' && <label>{t.bitrate}<select disabled={busy} value={settings.bitrate} onChange={e => adjust({ bitrate: +e.target.value as Settings['bitrate'] })}>{([128, 192, 320] as const).map(rate => <option key={rate} value={rate}>{rate} kbps</option>)}</select></label>}
        <label className="check"><input type="checkbox" disabled={busy} checked={settings.match} onChange={e => adjust({ match: e.target.checked })}/>{t.match}</label>
        <small>{t.mp3Note}</small>
      </div></details>
      {clips.length > 0 && <div className="queue-actions"><button className="quiet" disabled={busy || !history.length} onClick={() => { change(history[history.length - 1], false); setHistory(history.slice(0, -1)); }}>{t.undo}</button><button className="quiet" disabled={busy} onClick={() => { if (window.confirm(t.confirmClear)) change([]); }}>{t.clear}</button></div>}
    </div>
    {!ready && !busy && <p id="join-intake-hint" className="tool-notice">{tracks.length === 1 && clips.length === 1 ? 'One clip is ready. Add a second clip to export; you can trim the first one now.' : t.addHint}</p>}
    <button type="button" ref={start} className="button primary export-button" data-tool-primary data-tool-run="join" data-jtbd-action disabled={busy} aria-describedby={!ready && !busy ? 'join-intake-hint' : undefined} onClick={() => ready ? void exportAudio() : file.current?.click()}>{work ? work.label : reading ? t.reading : ready ? t.export : clips.length === 1 ? 'Add another clip' : t.needsClips}</button>
    {work && <div className="export-progress"><progress max="100" value={work.value} aria-label={work.label}/><p role="status">{work.label}: {work.value}% {work.eta > 0 && formatMessage(t.eta, { seconds: work.eta })}</p><button className="quiet" onClick={() => job.current?.abort()}>{t.cancel}</button></div>}
    {notice && <p className="tool-notice" role="status">{notice}</p>}
    {result && <section className="join-result" data-tool-result="join" data-result="join" data-state="answered" aria-labelledby="result-title">
      <div className="result-head"><div><h3 id="result-title">{t.result}</h3><p>{result.name} / {clock(result.seconds)} / {(result.bytes / 1048576).toFixed(2)} MB</p></div><a className="button" href={result.url} download={result.name} data-tool-download={result.format}>{formatMessage(t.download, { format: result.format.toUpperCase() })}</a></div>
      <ClipWave peaks={result.wave} />
      <div className="playbar"><button className="button" type="button" aria-pressed={playing} onClick={() => { const player = audio.current; if (!player) return; stopAudition(); if (!player.paused) player.pause(); else void player.play().catch(() => setNotice(t.playError)); }}>{playing ? t.pause : t.play}</button><input aria-label={t.seek} type="range" min="0" max={result.seconds} step="0.01" value={position} onChange={e => { if (audio.current) audio.current.currentTime = +e.target.value; setPosition(+e.target.value); }}/><output>{clock(position)}</output></div>
      <audio ref={audio} src={result.url} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onTimeUpdate={e => setPosition(e.currentTarget.currentTime)} />
      <div className="result-actions"><button className="quiet" onClick={() => { audio.current?.pause(); start.current?.focus(); }}>{t.edit}</button><button className="quiet" onClick={() => { void navigator.clipboard.writeText(new URL('/', window.location.origin).href).then(() => setNotice(t.copied), () => setNotice(t.copyError)); }}>{t.share}</button></div>
    </section>}
    <BatchEditor tracks={tracks} settings={settings} ready={ready && !busy} />
  </section>;
}
