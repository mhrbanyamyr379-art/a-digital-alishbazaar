import { useEffect, useRef, useState } from 'react';
import { Mic, Square, X, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MAX_VOICE_SECONDS, MAX_VOICE_BYTES, VOICE_TYPES, voiceMime, voiceExtension, voiceText, voiceTime, type VoiceDraft } from '@/lib/chat-voice';
import { useI18n } from '@/lib/i18n';

export function VoiceRecorder({ disabled, onSend, onActiveChange }: { disabled: boolean; onSend: (draft: VoiceDraft) => Promise<void>; onActiveChange: (active: boolean) => void }) {
  const { lang } = useI18n();
  const labels = voiceText[lang];
  const [phase, setPhase] = useState<'idle'|'permission'|'recording'|'preview'|'sending'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [draft, setDraft] = useState<(VoiceDraft & { url: string }) | null>(null);
  const [error, setError] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const limitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const session = useRef(0);
  const url = useRef<string | null>(null);
  const mounted = useRef(true);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const stopTracks = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  const clearTimers = () => { if (timer.current) clearInterval(timer.current); if (limitTimer.current) clearTimeout(limitTimer.current); };
  const cancel = () => {
    session.current++;
    clearTimers();
    if (recorder.current?.state === 'recording') recorder.current.stop();
    stopTracks();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
    setDraft(null); setSeconds(0); setPhase('idle'); setError('');
  };
  useEffect(() => {
    mounted.current = true;
    const hide = () => { if (document.hidden && recorder.current?.state === 'recording') recorder.current.stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      mounted.current = false; session.current++; clearTimers();
      if (recorder.current?.state === 'recording') recorder.current.stop();
      stopTracks(); if (url.current) URL.revokeObjectURL(url.current);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  useEffect(() => { onActiveChange(phase !== 'idle'); }, [phase, onActiveChange]);
  useEffect(() => { if (disabled && phaseRef.current !== 'idle' && phaseRef.current !== 'sending') cancel(); }, [disabled]);
  const start = async () => {
    if (phaseRef.current !== 'idle' || disabled) return;
    phaseRef.current = 'permission'; setPhase('permission'); setError('');
    const current = ++session.current;
    try {
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      const type = ['audio/webm;codecs=opus','audio/ogg;codecs=opus',...VOICE_TYPES].find(t => MediaRecorder.isTypeSupported(t));
      if (!type) throw new Error('unsupported');
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current || current !== session.current) { media.getTracks().forEach(t => t.stop()); return; }
      stream.current = media;
      const rec = new MediaRecorder(media, { mimeType: type, audioBitsPerSecond: 32000 });
      recorder.current = rec;
      const chunks: Blob[] = []; let bytes = 0;
      const started = performance.now();
      rec.ondataavailable = e => { if (e.data.size) { chunks.push(e.data); bytes += e.data.size; if (bytes > MAX_VOICE_BYTES && rec.state === 'recording') rec.stop(); } };
      rec.onerror = () => { if (mounted.current && current === session.current) { cancel(); setError(labels.unsupported); } };
      rec.onstop = () => {
        if (!mounted.current || current !== session.current) return;
        clearTimers(); stopTracks();
        const blob = new Blob(chunks, { type: voiceMime(rec.mimeType) });
        if (!blob.size || blob.size > MAX_VOICE_BYTES) { setPhase('idle'); setError(blob.size ? labels.tooLarge : labels.empty); return; }
        const duration = Math.min(MAX_VOICE_SECONDS, Math.max(1, Math.ceil((performance.now()-started)/1000)));
        const file = new File([blob], `voice.${voiceExtension(blob.type)}`, { type: blob.type });
        const preview = URL.createObjectURL(blob); url.current = preview;
        setDraft({ id: crypto.randomUUID(), file, duration, url: preview }); setPhase('preview');
      };
      rec.start(1000); setPhase('recording'); setSeconds(0);
      timer.current = setInterval(() => setSeconds(Math.min(MAX_VOICE_SECONDS, Math.floor((performance.now()-started)/1000))), 250);
      limitTimer.current = setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, MAX_VOICE_SECONDS * 1000);
    } catch (e) {
      if (!mounted.current || current !== session.current) return;
      stopTracks(); setPhase('idle'); setError(e instanceof Error && e.message === 'unsupported' ? labels.unsupported : labels.permission);
    }
  };
  const send = async () => {
    if (!draft || disabled || phaseRef.current === 'sending') return;
    phaseRef.current = 'sending'; setPhase('sending'); setError('');
    try { await onSend(draft); if (mounted.current) cancel(); }
    catch { if (mounted.current) { setPhase('preview'); setError(labels.failed); } }
  };
  return <div className="relative min-w-0">
    {phase === 'idle' ? <Button type="button" variant="secondary" size="icon" className="size-11 rounded-full" disabled={disabled} aria-label={labels.record} onClick={start}><Mic className="size-5" /></Button> :
    <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border border-border bg-secondary p-2" role="group" aria-label={labels.voice}>
      <Button type="button" variant="ghost" size="icon" disabled={phase === 'sending'} aria-label={labels.cancel} onClick={cancel}><X className="size-5" /></Button>
      {phase === 'permission' ? <Loader2 className="size-5 animate-spin" /> : phase === 'recording' ? <>
        <span className="min-w-0 flex-1 text-sm" role="status">{labels.recording} <b dir="ltr">{voiceTime(seconds)}</b><small className="block text-muted-foreground">{labels.limit}</small></span>
        <Button type="button" variant="destructive" size="icon" aria-label={labels.stop} onClick={() => recorder.current?.stop()}><Square className="size-4" /></Button>
      </> : <>
        <div className="min-w-0 flex-1"><span className="text-xs text-muted-foreground">{labels.preview} · <span dir="ltr">{voiceTime(draft?.duration ?? 0)}</span></span><audio controls preload="none" src={draft?.url} aria-label={labels.preview} className="h-10 w-full min-w-0" /></div>
        <Button type="button" size="icon" disabled={phase === 'sending' || disabled} aria-label={labels.send} onClick={send}>{phase === 'sending' ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}</Button>
      </>}
    </div>}
    {error && <p role="alert" className="absolute bottom-full start-0 z-10 mb-2 w-64 rounded-xl border border-border bg-card p-3 text-xs text-destructive shadow-sm">{error}</p>}
  </div>;
}
