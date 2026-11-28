'use client';

export function ClipWave({ peaks, className = '' }: { peaks: readonly number[]; className?: string }) {
  return <svg className={`clip-wave ${className}`} viewBox={`0 0 ${Math.max(1, peaks.length)} 40`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d={`M0 20H${peaks.length}`} stroke="currentColor" strokeWidth=".6" opacity=".5" />
    {peaks.map((peak, i) => <path key={i} d={`M${i + .5} ${20 - 19 * peak}v${38 * peak}`} stroke="currentColor" strokeWidth=".68" />)}
  </svg>;
}

export function waveform(samples: readonly Float32Array[], buckets = 120): number[] {
  const frames = samples[0]?.length ?? 0;
  return Array.from({ length: buckets }, (_, i) => {
    const start = Math.floor(i * frames / buckets);
    const end = Math.floor((i + 1) * frames / buckets);
    let peak = 0;
    for (const channel of samples) for (let j = start; j < end; j++) peak = Math.max(peak, Math.abs(channel[j]));
    return Math.min(1, peak);
  });
}
