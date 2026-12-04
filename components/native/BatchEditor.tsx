'use client';

import { useEffect, useRef, useState } from 'react';
import { capabilityRunners } from '../../lib/capabilities';
import { SAMPLE_RATE, type Settings, type Track } from './audio-engine';

type Preset = { name: string; settings: Settings };
type Project = { id: number; tracks: Track[]; preset: Preset; file?: { url: string; frames: number }; failed?: boolean };
const storageKey = 'audio-joiner-output-presets';

export function BatchEditor({ tracks, settings, ready }: { tracks: Track[]; settings: Settings; ready: boolean }) {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [notice, setNotice] = useState('');
  const [progress, setProgress] = useState<{ id: number; value: number }>();
  const nextId = useRef(1);
  const run = useRef<AbortController | null>(null);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(saved)) setPresets(saved);
    } catch { /* Presets can still be saved for this tab. */ }
    const files = urls.current;
    return () => {
      run.current?.abort();
      files.forEach(url => URL.revokeObjectURL(url));
      files.clear();
    };
  }, []);

  function save() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const updated = [...presets.filter(p => p.name !== trimmed), { name: trimmed, settings: { ...settings } }];
    setPresets(updated);
    setSelected(trimmed);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setNotice('Preset saved on this device.');
    } catch { setNotice('Preset saved for this tab only.'); }
  }

  function queue() {
    if (!ready || run.current) return;
    const preset = presets.find(p => p.name === selected) ?? { name: 'Current settings', settings: { ...settings } };
    const project = { id: nextId.current++, tracks: tracks.map(track => ({ ...track })), preset };
    setProjects(previous => [...previous, project]);
    setNotice(`Project ${project.id} queued in its current clip order.`);
  }

  async function render() {
    const pending = projects.filter(project => !project.file);
    if (!pending.length || run.current) return;
    const controller = new AbortController();
    run.current = controller;
    setNotice('');
    try {
      for (const project of pending) {
        if (controller.signal.aborted) break;
        setProgress({ id: project.id, value: 0 });
        const result = await capabilityRunners['join-audio']({}, {
          tracks: project.tracks, params: project.preset.settings, signal: controller.signal,
          onProgress: p => setProgress({ id: project.id, value: Math.round(p.value) }),
        });
        if (controller.signal.aborted) {
          if (result.file) URL.revokeObjectURL(result.file.url);
          break;
        }
        const file = result.status === 'success' && result.file && result.frames
          ? { url: result.file.url, frames: result.frames } : undefined;
        if (file) urls.current.add(file.url);
        setProjects(previous => previous.map(p => p.id === project.id ? { ...p, file, failed: !file } : p));
      }
      if (controller.signal.aborted) setNotice('Rendering stopped. Unfinished projects remain queued.');
    } finally {
      run.current = null;
      setProgress(undefined);
    }
  }

  return <section className="batch-panel" data-tool="batch" data-capability="batch" data-operation="tool-spec" data-tool-id="batch" aria-label="Batch audio exports"><details>
    <summary>Batch audio exports</summary>
    <p>Queue different versions of your clips and download each project separately. Batch export is free in this tab; no account or trial activation is needed.</p>
    <div className="batch-controls">
      <label>Preset name <input type="text" data-tool-input="preset-name" name="preset-name" value={name} maxLength={64} onChange={e => setName(e.target.value)} /></label>
      <button type="button" className="button" disabled={!name.trim() || !!progress} onClick={save}>Save preset</button>
      <label>Output preset <select data-saved-presets value={selected} onChange={e => setSelected(e.target.value)}>
        <option value="">Current settings</option>
        {presets.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
      </select></label>
      <button type="button" className="button" disabled={!ready || !!progress} onClick={queue}>Queue current project</button>
    </div>
    {!ready && <p>Add at least two clips in the editor to queue a project.</p>}
    {notice && <p role="status">{notice}</p>}
    {projects.length > 0 && <ol className="batch-projects" aria-label="Project queue">
      {projects.map(p => <li key={p.id}>
        <span>Project {p.id} · {p.preset.name} · {p.preset.settings.format.toUpperCase()}{p.failed ? ' · Export failed; try again' : ''}</span>
        {p.file && <a className="button" data-batch-download href={p.file.url} download={`project-${p.id}.${p.preset.settings.format}`}>Download project {p.id}<span aria-hidden="true"> · {(p.file.frames / SAMPLE_RATE).toFixed(2)} s</span></a>}
        <button type="button" className="quiet" disabled={!!progress} aria-label={`Remove project ${p.id}`} onClick={() => {
          if (p.file) { URL.revokeObjectURL(p.file.url); urls.current.delete(p.file.url); }
          setProjects(previous => previous.filter(project => project.id !== p.id));
        }}>Remove</button>
      </li>)}
    </ol>}
    <button type="button" className="button" data-tool-primary data-tool-run="batch" disabled={!!progress || !projects.some(p => !p.file)} onClick={() => void render()}>Render queued projects</button>
    {progress && <div className="export-progress"><progress max={100} value={progress.value} aria-label={`Rendering project ${progress.id}`} /><p role="status">Rendering project {progress.id}: {progress.value}%</p><button type="button" className="quiet" onClick={() => run.current?.abort()}>Stop batch</button></div>}
  </details></section>;
}
