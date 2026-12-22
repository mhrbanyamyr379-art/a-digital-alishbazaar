import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useI18n } from '@/lib/i18n';
import { voiceText, voiceTime } from '@/lib/chat-voice';

/** Fetch private audio only on explicit playback, without reusable storage links. */
export function VoiceMessage({ path, duration }: { path: string; duration: number }) {
  const { lang } = useI18n(); const labels = voiceText[lang];
  const audio = useRef<HTMLAudioElement>(null);
  const url = useRef<string | null>(null);
  const generation = useRef(0);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    const version = ++generation.current;
    return () => { if (version === generation.current) generation.current++; if (url.current) URL.revokeObjectURL(url.current); url.current = null; };
  }, [path]);
  const toggle = async () => {
    if (loading) return;
    const element = audio.current; if (!element) return;
    if (!element.paused) { element.pause(); return; }
    setError(false); const version = generation.current;
    try {
      if (!url.current) {
        setLoading(true);
        const result = await supabase.storage.from('chat-audio').download(path);
        if (version !== generation.current) return;
        if (result.error || !result.data) throw new Error('Unavailable');
        url.current = URL.createObjectURL(result.data); element.src = url.current;
      }
      await element.play();
    } catch { if (version === generation.current) setError(true); }
    finally { if (version === generation.current) setLoading(false); }
  };
  return <div className="w-60 max-w-full rounded-2xl border border-border bg-card p-3" onClick={e => e.stopPropagation()}>
    <div className="flex items-center gap-2">
      <Button type="button" variant="secondary" size="icon" className="shrink-0 rounded-full" aria-label={playing ? labels.pause : labels.load} disabled={loading} onClick={toggle}>{loading ? <Loader2 className="size-4 animate-spin" /> : playing ? <Pause className="size-4" /> : <Play className="size-4" />}</Button>
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{labels.voice}</p><span className="text-xs text-muted-foreground" dir="ltr">{voiceTime(position)} / {voiceTime(duration)}</span></div>
    </div>
    <input type="range" aria-label={labels.voice} min={0} max={duration} value={Math.min(position, duration)} disabled={!url.current} onChange={e => { if (audio.current && url.current) { audio.current.currentTime=Number(e.target.value); setPosition(Number(e.target.value)); } }} className="mt-2 w-full accent-current" dir="ltr" />
    <audio ref={audio} preload="none" onPlay={e => { document.querySelectorAll('audio').forEach(a => { if (a !== e.currentTarget) a.pause(); }); setPlaying(true); }} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setPosition(0); }} onTimeUpdate={e => setPosition(e.currentTarget.currentTime)} onError={() => setError(true)} />
    {error && <p role="alert" className="text-xs text-destructive">{labels.unavailable}</p>}
  </div>;
}
