import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  LEVEL_LABELS,
  LearningLevel,
  SUPPORTED_LANGUAGES,
} from '../data/curriculum';

const LEVEL_DESCRIPTIONS: Record<LearningLevel, string> = {
  beginner: 'Starting from essentials, core vocabulary, and simple present tense.',
  intermediate: 'Building conversational confidence, past/future structures, and idioms.',
  advanced: 'Refining nuance, rapid listening, rhetorical expression, and complex texts.',
};

export default function OnboardingPage() {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [nativeLanguage, setNativeLanguage] = useState(
    user?.nativeLanguage || 'English'
  );
  const [targetLanguage, setTargetLanguage] = useState(
    user?.targetLanguage && user.targetLanguage !== user.nativeLanguage
      ? user.targetLanguage
      : 'Spanish'
  );
  const [learningLevel, setLearningLevel] = useState<LearningLevel>(
    (user?.learningLevel as LearningLevel) || 'beginner'
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(
    user?.dailyGoalMinutes || 15
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (nativeLanguage === targetLanguage) {
      setError('Please pick a target language different from your native language.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        nativeLanguage,
        targetLanguage,
        learningLevel,
        dailyGoalMinutes,
        onboardingCompleted: true,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save preferences.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <span className="font-display text-lg font-semibold text-slate-900">
            LinguaBridge
          </span>
          <h1 className="font-display text-3xl font-semibold text-slate-900 mt-4">
            Personalize your study workspace
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            All grammar explanations, corrections, and translations will be delivered in your native language while you practice your target language.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {/* Native Language */}
          <div>
            <label
              htmlFor="nativeLanguage"
              className="block text-sm font-semibold text-slate-900"
            >
              1. What is your native language?
            </label>
            <p className="text-xs text-slate-500 mt-0.5 mb-3">
              Used for tutor explanations, lesson overviews, and translation notes.
            </p>
            <select
              id="nativeLanguage"
              value={nativeLanguage}
              onChange={(e) => setNativeLanguage(e.target.value)}
              className="w-full sm:w-80 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.name}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>

          {/* Target Language */}
          <div className="pt-6 border-t border-slate-200">
            <p className="text-sm font-semibold text-slate-900">
              2. Which language do you want to learn?
            </p>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Select your active language track. You can switch languages anytime later.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const selected = targetLanguage === lang.name;
                const isSameAsNative = nativeLanguage === lang.name;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    disabled={isSameAsNative}
                    onClick={() => setTargetLanguage(lang.name)}
                    className={`text-left px-3.5 py-3 rounded-lg border transition-colors cursor-pointer ${
                      isSameAsNative
                        ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                        : selected
                          ? 'border-blue-700 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{lang.name}</span>
                      {selected && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{lang.nativeName}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Proficiency Level */}
          <div className="pt-6 border-t border-slate-200">
            <p className="text-sm font-semibold text-slate-900">
              3. Select your current proficiency level
            </p>
            <div className="mt-3 grid sm:grid-cols-3 gap-3">
              {(['beginner', 'intermediate', 'advanced'] as LearningLevel[]).map(
                (lvl) => {
                  const selected = learningLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLearningLevel(lvl)}
                      className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-700 bg-blue-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {LEVEL_LABELS[lvl]}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {LEVEL_DESCRIPTIONS[lvl]}
                      </p>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Daily Study Goal */}
          <div className="pt-6 border-t border-slate-200">
            <p className="text-sm font-semibold text-slate-900">
              4. Daily study goal
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[10, 15, 25, 40].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyGoalMinutes(mins)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer font-mono tabular-nums ${
                    dailyGoalMinutes === mins
                      ? 'border-blue-700 bg-blue-50 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {mins} min/day
                </button>
              ))}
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

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Enter Learning Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
