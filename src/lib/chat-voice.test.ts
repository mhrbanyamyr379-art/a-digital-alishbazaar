import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ maybeSingle: vi.fn(), upload: vi.fn(), insert: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.maybeSingle }) }), insert: mocks.insert }), storage: { from: () => ({ upload: mocks.upload }) } } }));
import { validVoice, voiceTime, sendChatVoice, voiceExtension } from './chat-voice';

describe('five-minute voice rules', () => {
  it('allows five minutes and rejects anything longer', () => {
    expect(validVoice(300, 1024, 'audio/webm')).toBe(true);
    expect(validVoice(301, 1024, 'audio/webm')).toBe(false);
    expect(validVoice(0, 1024, 'audio/webm')).toBe(false);
    expect(validVoice(1.5, 1024, 'audio/webm')).toBe(false);
  });
  it('keeps uploads small and accepts only supported audio formats', () => {
    expect(validVoice(60, 5*1024*1024, 'audio/webm;codecs=opus')).toBe(true);
    expect(validVoice(60, 5*1024*1024+1, 'audio/webm')).toBe(false);
    expect(validVoice(60, 0, 'audio/webm')).toBe(false);
    expect(validVoice(60, 1024, 'image/png')).toBe(false);
    expect(voiceExtension('audio/mp4')).toBe('m4a');
    expect(voiceTime(300)).toBe('5:00');
  });
});
describe('voice delivery', () => {
  const draft = { id: 'voice-id', duration: 300, file: new File(['audio'], 'voice.webm', { type: 'audio/webm' }) };
  beforeEach(() => { vi.clearAllMocks(); mocks.maybeSingle.mockResolvedValue({ data: null, error: null }); mocks.upload.mockResolvedValue({ error: null }); mocks.insert.mockResolvedValue({ error: null }); });
  it('stores audio privately with its duration and reply', async () => {
    await sendChatVoice('conv', 'sender', draft, 'reply');
    expect(mocks.upload).toHaveBeenCalledWith('conv/sender/voice-id.webm', draft.file, expect.objectContaining({ upsert: false, contentType: 'audio/webm' }));
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ id: draft.id, type:'audio', audio_path:'conv/sender/voice-id.webm', audio_duration:300, reply_to_id:'reply', body:null }));
  });
  it('rejects overlong audio before uploading or creating messages', async () => {
    await expect(sendChatVoice('conv', 'sender', {...draft, duration:301}, null)).rejects.toThrow('Invalid voice');
    expect(mocks.upload).not.toHaveBeenCalled(); expect(mocks.insert).not.toHaveBeenCalled();
  });
  it('does not create duplicate messages on retry', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: {id:draft.id}, error:null });
    await sendChatVoice('conv', 'sender', draft, null);
    expect(mocks.upload).not.toHaveBeenCalled(); expect(mocks.insert).not.toHaveBeenCalled();
  });
  it('retains the stable file after uncertain insert failure for safe retry', async () => {
    mocks.upload.mockResolvedValue({error:{statusCode:'409'}});
    mocks.insert.mockResolvedValue({error:new Error('blocked')});
    await expect(sendChatVoice('conv', 'sender', draft, null)).rejects.toThrow('blocked');
    expect(mocks.insert).toHaveBeenCalledOnce();
  });
  it('recognizes an accepted message when the write response was lost', async () => {
    mocks.maybeSingle.mockResolvedValueOnce({ data:null, error:null }).mockResolvedValueOnce({ data:{ id:draft.id }, error:null });
    mocks.insert.mockResolvedValue({error:new Error('network')});
    await expect(sendChatVoice('conv','sender',draft,null)).resolves.toBeUndefined();
  });
});
