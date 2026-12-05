import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Square, Volume2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_LANGUAGES } from '../data/curriculum';

interface AudioPlayerButtonProps {
  text: string;
  language: string;
  label?: string;
  compact?: boolean;
}

export function AudioPlayerButton({
  text,
  language,
  label = 'Listen',
  compact = false,
}: AudioPlayerButtonProps) {
  const { apiFetch } = useAuth();
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [rate, setRate] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cachedSrcRef = useRef<{ key: string; src: string } | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
  };

  const playBrowserSpeechFallback = (spokenText: string, langName: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    const langMeta = SUPPORTED_LANGUAGES.find(
      (l) => l.name.toLowerCase() === langName.toLowerCase()
    );
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = langMeta?.bcp47 || 'en-US';
    utterance.rate = rate;
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => setStatus('idle');
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setStatus('playing');
    return true;
  };

  const handleTogglePlay = async () => {
    setError(null);
    if (status === 'playing' && audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
      return;
    }

    if (status === 'paused' && audioRef.current) {
      audioRef.current.playbackRate = rate;
      await audioRef.current.play();
      setStatus('playing');
      return;
    }

    const cacheKey = `${language}::${text}`;
    try {
      setStatus('loading');
      let audioSrc =
        cachedSrcRef.current?.key === cacheKey ? cachedSrcRef.current.src : null;

      if (!audioSrc) {
        const res = await apiFetch<{ audioBase64: string; mimeType: string }>(
          '/api/speech/tts',
          {
            method: 'POST',
            body: JSON.stringify({ text, language }),
          }
        );
        audioSrc = `data:${res.mimeType};base64,${res.audioBase64}`;
        cachedSrcRef.current = { key: cacheKey, src: audioSrc };
      }

      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(audioSrc);
      audio.playbackRate = rate;
      audio.onended = () => setStatus('idle');
      audio.onerror = () => {
        setStatus('idle');
        setError('Playback failed');
      };
      audioRef.current = audio;
      await audio.play();
      setStatus('playing');
    } catch (err) {
      // Fallback to browser target-language voice if TTS API is unavailable
      const fallbackStarted = playBrowserSpeechFallback(text, language);
      if (!fallbackStarted) {
        setStatus('idle');
        setError(
          err instanceof Error ? err.message : 'Audio playback unavailable'
        );
      }
    }
  };

  const toggleSpeed = () => {
    const nextRate = rate === 1 ? 0.8 : 1;
    setRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleTogglePlay}
        disabled={status === 'loading'}
        title={status === 'playing' ? 'Pause audio' : `Listen in ${language}`}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs font-medium' : 'px-3 py-1.5 text-xs font-medium'
        }`}
      >
        {status === 'loading' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700" />
        ) : status === 'playing' ? (
          <Pause className="w-3.5 h-3.5 text-blue-700" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 text-blue-700" />
        )}
        <span>
          {status === 'loading'
            ? 'Loading'
            : status === 'playing'
              ? 'Pause'
              : status === 'paused'
                ? 'Resume'
                : label}
        </span>
      </button>

      {(status === 'playing' || status === 'paused') && (
        <button
          type="button"
          onClick={stopPlayback}
          title="Stop playback"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
        >
          <Square className="w-3 h-3" />
        </button>
      )}

      {!compact && (
        <button
          type="button"
          onClick={toggleSpeed}
          title="Toggle playback speed"
          className="px-2 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          {rate === 1 ? '1.0x' : '0.8x'}
        </button>
      )}

      {error && <span className="text-xs text-rose-600">{error}</span>}
    </div>
  );
}
