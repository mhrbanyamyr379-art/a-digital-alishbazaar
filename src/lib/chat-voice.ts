import { supabase } from '@/integrations/supabase/client';

export const MAX_VOICE_SECONDS = 300;
export const MAX_VOICE_BYTES = 5 * 1024 * 1024;
export const VOICE_TYPES = ['audio/webm', 'audio/ogg', 'audio/mp4'] as const;
export interface VoiceDraft { id: string; file: File; duration: number }
export const voiceText = {
  fa: { voice: 'پیام صوتی', record: 'ضبط پیام صوتی', stop: 'توقف ضبط', cancel: 'لغو پیام صوتی', send: 'ارسال پیام صوتی', recording: 'در حال ضبط', preview: 'پیش‌نمایش صدا', limit: 'حداکثر ۵ دقیقه', permission: 'اجازه میکروفون داده نشد؛ اجازه آن را در تنظیمات گوشی یا مرورگر بررسی کنید.', unsupported: 'ضبط صدا در این نسخه پشتیبانی نمی‌شود.', failed: 'ارسال صدا انجام نشد؛ دوباره تلاش کنید.', empty: 'صدایی ضبط نشد؛ کمی صحبت کنید و دوباره تلاش کنید.', tooLarge: 'فایل صوتی باید کمتر از ۵ مگابایت باشد.', unavailable: 'صدا بارگیری نشد؛ دوباره تلاش کنید.', load: 'بارگیری و پخش صدا', play: 'پخش صدا', pause: 'مکث صدا' },
  ps: { voice: 'غږیز پیغام', record: 'غږیز پیغام ثبت کړئ', stop: 'ثبت ودروئ', cancel: 'غږیز پیغام لغوه کړئ', send: 'غږیز پیغام واستوئ', recording: 'د ثبت په حال کې', preview: 'د غږ مخکتنه', limit: 'تر ۵ دقیقو پورې', permission: 'د مایکروفون اجازه نشته؛ د موبایل یا براوزر تنظیمات وګورئ.', unsupported: 'په دې نسخه کې د غږ ثبت نه ملاتړ کېږي.', failed: 'غږ ونه لېږل شو؛ بیا هڅه وکړئ.', empty: 'غږ ثبت نه شو؛ لږ خبرې وکړئ او بیا هڅه وکړئ.', tooLarge: 'غږیز فایل باید له ۵ مېګابایټو کم وي.', unavailable: 'غږ نه بارېږي؛ بیا هڅه وکړئ.', load: 'غږ بار او پلی کړئ', play: 'غږ پلی کړئ', pause: 'غږ ودروئ' },
  en: { voice: 'Voice message', record: 'Record voice message', stop: 'Stop recording', cancel: 'Cancel voice message', send: 'Send voice message', recording: 'Recording', preview: 'Voice preview', limit: 'Up to 5 minutes', permission: 'Microphone permission was not granted; check your phone or browser settings.', unsupported: 'Voice recording is not supported in this version.', failed: 'Voice message was not sent. Try again.', empty: 'No audio was recorded. Speak briefly and try again.', tooLarge: 'Voice file must be under 5 MB.', unavailable: 'Audio could not load. Try again.', load: 'Load and play audio', play: 'Play audio', pause: 'Pause audio' },
};
export function voiceMime(type: string) { return type.split(';')[0]?.trim() ?? ''; }
export function validVoice(duration: number, size: number, type: string) {
  return Number.isInteger(duration) && duration >= 1 && duration <= MAX_VOICE_SECONDS && size > 0 && size <= MAX_VOICE_BYTES && VOICE_TYPES.some(t => t === voiceMime(type));
}
export function voiceTime(seconds: number) {
  const n = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}
export function voiceExtension(type: string) { return voiceMime(type) === 'audio/mp4' ? 'm4a' : voiceMime(type) === 'audio/ogg' ? 'ogg' : 'webm'; }

/** Stable message and upload IDs prevent duplicate messages after an uncertain response. */
export async function sendChatVoice(conversationId: string, userId: string, draft: VoiceDraft, replyTo: string | null) {
  if (!validVoice(draft.duration, draft.file.size, draft.file.type)) throw new Error('Invalid voice');
  const existing = await supabase.from('messages').select('id').eq('id', draft.id).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) return;
  const path = `${conversationId}/${userId}/${draft.id}.${voiceExtension(draft.file.type)}`;
  const upload = await supabase.storage.from('chat-audio').upload(path, draft.file, { contentType: voiceMime(draft.file.type), upsert: false, cacheControl: '0' });
  if (upload.error && String((upload.error as { statusCode?: string }).statusCode) !== '409') throw upload.error;
  const sent = await supabase.from('messages').insert({ id: draft.id, conversation_id: conversationId, sender_id: userId, type: 'audio', body: null, audio_path: path, audio_duration: draft.duration, reply_to_id: replyTo });
  if (sent.error) {
    const ack = await supabase.from('messages').select('id').eq('id', draft.id).maybeSingle();
    if (!ack.data) throw sent.error;
  }
}
