import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Loader2,
  Mic,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { AudioPlayerButton } from '../components/AudioPlayerButton';
import { useAuth } from '../context/AuthContext';

interface TutorMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  correction?: string | null;
  explanation?: string | null;
  examples?: Array<{ target: string; native: string }>;
  keyVocabulary?: Array<{ term: string; translation: string; phonetic: string }>;
  inputSource?: 'text' | 'voice';
  createdAt: string;
}

export default function TutorPage() {
  const { user, apiFetch } = useAuth();
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedTerms, setSavedTerms] = useState<Set<string>>(new Set());

  // Voice recording & transcription state
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const scrollBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setLoadingHistory(true);
      setError(null);
      try {
        const data = await apiFetch<{ messages: TutorMessage[] }>(
          '/api/tutor/history'
        );
        if (active) setMessages(data.messages);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load conversation history.'
          );
        }
      } finally {
        if (active) setLoadingHistory(false);
      }
    };
    loadHistory();
    return () => {
      active = false;
    };
  }, [apiFetch, user?.targetLanguage]);

  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (
    textToSend: string,
    source: 'text' | 'voice' = 'text'
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);
    if (source === 'text') setInput('');
    if (source === 'voice') setVoiceTranscript(null);

    try {
      const res = await apiFetch<{
        userMessage: TutorMessage;
        assistantMessage: TutorMessage;
      }>('/api/tutor/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed, inputSource: source }),
      });

      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send message to tutor.'
      );
      if (source === 'text') setInput(trimmed);
      if (source === 'voice') setVoiceTranscript(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input, 'text');
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        setTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = reader.result as string;
              resolve(result.split(',')[1] || '');
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const res = await apiFetch<{ transcript: string }>(
            '/api/speech/transcribe',
            {
              method: 'POST',
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type || 'audio/webm',
              }),
            }
          );
          setVoiceTranscript(res.transcript);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not transcribe recording.'
          );
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError(
        'Microphone access was denied or unavailable. Allow microphone permission to speak.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleClearHistory = async () => {
    setError(null);
    try {
      await apiFetch('/api/tutor/history', { method: 'DELETE' });
      setMessages([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to clear conversation.'
      );
    }
  };

  const handleSaveWord = async (vocab: {
    term: string;
    translation: string;
    phonetic: string;
  }) => {
    try {
      await apiFetch('/api/vocabulary', {
        method: 'POST',
        body: JSON.stringify({
          term: vocab.term,
          translation: vocab.translation,
          phonetic: vocab.phonetic,
          category: 'vocabulary',
        }),
      });
      setSavedTerms((prev) => new Set(prev).add(vocab.term));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save word.');
    }
  };

  const starterPrompts = [
    `How do I introduce myself politely in ${user?.targetLanguage}?`,
    `Check my sentence and explain any mistakes in ${user?.nativeLanguage}.`,
    `Let's practice ordering lunch in ${user?.targetLanguage}.`,
  ];

  return (
    <AppShell
      title="AI Language Tutor"
      subtitle={`Practicing ${user?.targetLanguage} · Explanations in ${user?.nativeLanguage}`}
      actions={
        messages.length > 0 ? (
          <button
            type="button"
            onClick={handleClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Chat</span>
          </button>
        ) : undefined
      }
    >
      <div className="bg-white border border-slate-200 rounded-xl flex flex-col h-[calc(100vh-220px)] min-h-[540px]">
        {/* Tutor Context Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/src/assets/images/tutor_portrait_1796482919933.jpg"
              alt="AI Language Tutor"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {user?.targetLanguage} Conversation Tutor
              </p>
              <p className="text-xs text-slate-500 truncate">
                Level: {user?.learningLevel} · Grammar notes in {user?.nativeLanguage}
              </p>
            </div>
          </div>
          <span className="hidden sm:inline text-xs text-slate-500 font-mono tabular-nums shrink-0">
            {messages.length} messages saved
          </span>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loadingHistory ? (
            <div className="flex items-center justify-center h-full text-sm text-slate-500 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading conversation history...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="max-w-lg mx-auto text-center py-10">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Start a conversation in {user?.targetLanguage}
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Write a sentence, ask a grammar question in {user?.nativeLanguage}, or tap the microphone to speak aloud. Every correction is explained clearly.
              </p>
              <div className="mt-6 flex flex-col gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt, 'text')}
                    className="text-left px-4 py-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-xl bg-blue-700 text-white rounded-xl px-4 py-3">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </p>
                    <p className="mt-1.5 text-[11px] text-blue-100">
                      {msg.inputSource === 'voice' ? 'Voice transcript' : 'Text'}
                    </p>
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-2xl w-full bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="text-base font-medium text-slate-900 leading-relaxed flex-1">
                        {msg.content}
                      </p>
                      <AudioPlayerButton
                        text={msg.content}
                        language={user?.targetLanguage || 'Spanish'}
                        label="Listen"
                      />
                    </div>

                    {msg.correction && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5">
                        <p className="text-xs font-semibold text-amber-900">
                          Suggested Correction
                        </p>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900">
                            {msg.correction}
                          </p>
                          <AudioPlayerButton
                            text={msg.correction}
                            language={user?.targetLanguage || 'Spanish'}
                            label="Hear Fix"
                            compact
                          />
                        </div>
                      </div>
                    )}

                    {msg.explanation && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 mb-1">
                          Explanation ({user?.nativeLanguage})
                        </p>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {msg.explanation}
                        </p>
                      </div>
                    )}

                    {msg.examples && msg.examples.length > 0 && (
                      <div className="pt-3 border-t border-slate-200 space-y-2">
                        <p className="text-xs font-semibold text-slate-500">
                          Example Sentences
                        </p>
                        {msg.examples.map((ex, i) => (
                          <div
                            key={i}
                            className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {ex.target}
                              </p>
                              <p className="text-xs text-slate-500">{ex.native}</p>
                            </div>
                            <AudioPlayerButton
                              text={ex.target}
                              language={user?.targetLanguage || 'Spanish'}
                              label="Play"
                              compact
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.keyVocabulary && msg.keyVocabulary.length > 0 && (
                      <div className="pt-3 border-t border-slate-200">
                        <p className="text-xs font-semibold text-slate-500 mb-2">
                          Key Vocabulary
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {msg.keyVocabulary.map((vocab, i) => {
                            const isSaved = savedTerms.has(vocab.term);
                            return (
                              <div
                                key={i}
                                className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                              >
                                <span className="font-semibold text-slate-900">
                                  {vocab.term}
                                </span>
                                <span className="text-slate-400">·</span>
                                <span className="text-slate-600">
                                  {vocab.translation}
                                </span>
                                <button
                                  type="button"
                                  disabled={isSaved}
                                  onClick={() => void handleSaveWord(vocab)}
                                  className="ml-1 inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium cursor-pointer disabled:text-emerald-700"
                                >
                                  {isSaved ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Saved</span>
                                    </>
                                  ) : (
                                    <>
                                      <BookmarkPlus className="w-3.5 h-3.5" />
                                      <span>Save</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            )
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
              <span>Tutor is writing feedback in {user?.nativeLanguage}...</span>
            </div>
          )}

          <div ref={scrollBottomRef} />
        </div>

        {/* Voice Transcription Preview */}
        {(transcribing || voiceTranscript !== null) && (
          <div className="mx-5 mb-3 p-3.5 bg-blue-50 border border-blue-200 rounded-lg">
            {transcribing ? (
              <div className="flex items-center gap-2 text-xs font-medium text-blue-900">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Transcribing your speech...</span>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-blue-900">
                  Speech Transcription Preview (edit or submit for feedback)
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={voiceTranscript || ''}
                    onChange={(e) => setVoiceTranscript(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm bg-white border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        voiceTranscript &&
                        void sendMessage(voiceTranscript, 'voice')
                      }
                      disabled={sending || !voiceTranscript?.trim()}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer whitespace-nowrap"
                    >
                      Submit to Tutor
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoiceTranscript(null)}
                      className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mx-5 mb-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
          >
            {error}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleFormSubmit}
          className="p-4 border-t border-slate-200 flex items-center gap-2.5"
        >
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            disabled={transcribing || sending}
            title={recording ? 'Stop recording' : 'Record voice input'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              recording
                ? 'bg-rose-600 border-rose-600 text-white hover:bg-rose-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {recording ? (
              <>
                <Square className="w-3.5 h-3.5" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-blue-700" />
                <span className="hidden sm:inline">Speak</span>
              </>
            )}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Write in ${user?.targetLanguage} or ask a question in ${user?.nativeLanguage}...`}
            className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </AppShell>
  );
}
