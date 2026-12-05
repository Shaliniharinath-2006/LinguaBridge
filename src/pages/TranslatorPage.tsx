import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Check,
  Copy,
  Loader2,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { AudioPlayerButton } from '../components/AudioPlayerButton';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_LANGUAGES } from '../data/curriculum';

interface TranslationResult {
  translatedText: string;
  phonetic: string;
  literalMeaning: string;
  usageNotes: string;
  alternativePhrases: Array<{
    phrase: string;
    register: string;
    meaning: string;
  }>;
}

interface HistoryRecord {
  id: number;
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  literalMeaning: string | null;
  usageNotes: string | null;
  createdAt: string;
}

export default function TranslatorPage() {
  const { user, apiFetch } = useAuth();
  const [sourceLang, setSourceLang] = useState(
    user?.nativeLanguage || 'English'
  );
  const [targetLang, setTargetLang] = useState(
    user?.targetLanguage || 'Spanish'
  );
  const [sourceText, setSourceText] = useState('');
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedToVocab, setSavedToVocab] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ history: HistoryRecord[] }>('/api/translate/history')
      .then((data) => {
        if (active) setHistory(data.history);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleSwap = () => {
    const prevSource = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(prevSource);
    if (result?.translatedText) {
      setSourceText(result.translatedText);
      setResult(null);
    }
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceText.trim() || loading) return;

    setLoading(true);
    setError(null);
    setSavedToVocab(false);
    try {
      const data = await apiFetch<{
        translation: TranslationResult;
        record: HistoryRecord;
      }>('/api/translate', {
        method: 'POST',
        body: JSON.stringify({
          text: sourceText.trim(),
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        }),
      });
      setResult(data.translation);
      setHistory((prev) => [data.record, ...prev].slice(0, 20));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to translate text.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    await navigator.clipboard.writeText(result.translatedText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveVocab = async () => {
    if (!result || savedToVocab) return;
    try {
      await apiFetch('/api/vocabulary', {
        method: 'POST',
        body: JSON.stringify({
          term:
            targetLang === user?.targetLanguage
              ? result.translatedText
              : sourceText.trim(),
          translation:
            targetLang === user?.targetLanguage
              ? sourceText.trim()
              : result.translatedText,
          phonetic: result.phonetic,
          exampleSentence: result.translatedText,
          category: 'vocabulary',
        }),
      });
      setSavedToVocab(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save to vocabulary.'
      );
    }
  };

  return (
    <AppShell
      title="Text-to-Text Translator"
      subtitle="Translate words and sentences with literal meaning, pronunciation, and register nuances"
    >
      <div className="space-y-8">
        <form
          onSubmit={handleTranslate}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          {/* Language Pair Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              aria-label="Source language"
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap source and target languages"
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <select
              aria-label="Target language"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>

          {/* Split Input & Output */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-600">
                  {sourceLang}
                </span>
                {sourceText.trim() && (
                  <AudioPlayerButton
                    text={sourceText.trim()}
                    language={sourceLang}
                    label="Listen"
                    compact
                  />
                )}
              </div>
              <textarea
                rows={5}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder={`Enter a word, phrase, or sentence in ${sourceLang}...`}
                maxLength={2000}
                className="w-full flex-1 p-4 text-sm bg-slate-50 border border-slate-200 rounded-lg resize-none focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {sourceText.length} / 2000
                </span>
                <button
                  type="submit"
                  disabled={!sourceText.trim() || loading}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Translate</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between min-h-[180px]">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-600">
                    {targetLang}
                  </span>
                  {result && (
                    <div className="flex items-center gap-1.5">
                      <AudioPlayerButton
                        text={result.translatedText}
                        language={targetLang}
                        label="Listen"
                        compact
                      />
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {loading ? (
                  <div className="py-10 flex items-center justify-center text-sm text-slate-500 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                    <span>Translating...</span>
                  </div>
                ) : result ? (
                  <div className="space-y-2 mt-2">
                    <p className="text-lg font-semibold text-slate-900 leading-snug">
                      {result.translatedText}
                    </p>
                    {result.phonetic && (
                      <p className="text-xs font-mono text-slate-500">
                        {result.phonetic}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 mt-4">
                    Translation and pronunciation will appear here.
                  </p>
                )}
              </div>

              {result && (
                <div className="mt-4 pt-3 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveVocab}
                    disabled={savedToVocab}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer disabled:text-emerald-700"
                  >
                    {savedToVocab ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Saved to Vocabulary Bank</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save to Vocabulary Bank</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
            >
              {error}
            </div>
          )}
        </form>

        {/* Detailed Breakdown */}
        {result && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-xs font-semibold text-slate-500">
                  Literal Meaning
                </h2>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                  {result.literalMeaning}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-xs font-semibold text-slate-500">
                  Usage &amp; Context Notes
                </h2>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                  {result.usageNotes}
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-xs font-semibold text-slate-500 mb-3">
                Alternative Phrasings
              </h2>
              <div className="space-y-3">
                {result.alternativePhrases.map((alt, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {alt.phrase}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {alt.register} · {alt.meaning}
                      </p>
                    </div>
                    <AudioPlayerButton
                      text={alt.phrase}
                      language={targetLang}
                      label="Play"
                      compact
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Recent Translations */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Recent Translations
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">
              Your translated phrases will be saved here for quick review.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {item.sourceLanguage} → {item.targetLanguage}
                    </p>
                    <p className="text-sm text-slate-800 mt-0.5 truncate">
                      <span className="text-slate-500">{item.sourceText}</span>{' '}
                      <span aria-hidden="true">→</span>{' '}
                      <span className="font-semibold text-slate-900">
                        {item.translatedText}
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0">
                    <AudioPlayerButton
                      text={item.translatedText}
                      language={item.targetLanguage}
                      label="Listen"
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
