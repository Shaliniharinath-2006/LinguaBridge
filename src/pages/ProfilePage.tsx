import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import {
  LEVEL_LABELS,
  LearningLevel,
  SUPPORTED_LANGUAGES,
} from '../data/curriculum';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [nativeLanguage, setNativeLanguage] = useState(
    user?.nativeLanguage || 'English'
  );
  const [targetLanguage, setTargetLanguage] = useState(
    user?.targetLanguage || 'Spanish'
  );
  const [learningLevel, setLearningLevel] = useState<LearningLevel>(
    (user?.learningLevel as LearningLevel) || 'beginner'
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(
    user?.dailyGoalMinutes || 15
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (nativeLanguage === targetLanguage) {
      setError('Native and target language should be different.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim(),
        nativeLanguage,
        targetLanguage,
        learningLevel,
        dailyGoalMinutes,
        onboardingCompleted: true,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Profile & Language Preferences"
      subtitle="Manage your account details, native explanation language, target language, and study goals"
    >
      <div className="max-w-2xl">
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="profileName"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Display Name
              </label>
              <input
                id="profileName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="profileEmail"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Account Email
              </label>
              <input
                id="profileEmail"
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3.5 py-2.5 text-sm bg-slate-100 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200 grid sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="profileNative"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Native Language (Explanations)
              </label>
              <select
                id="profileNative"
                value={nativeLanguage}
                onChange={(e) => setNativeLanguage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.name}>
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profileTarget"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Target Language (Learning)
              </label>
              <select
                id="profileTarget"
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.name}>
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-700 mb-2.5">
              Proficiency Level
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {(['beginner', 'intermediate', 'advanced'] as LearningLevel[]).map(
                (lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLearningLevel(lvl)}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      learningLevel === lvl
                        ? 'border-blue-700 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {LEVEL_LABELS[lvl]}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-700 mb-2.5">
              Daily Study Goal
            </p>
            <div className="flex flex-wrap gap-2">
              {[10, 15, 25, 40].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyGoalMinutes(mins)}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg border font-mono tabular-nums cursor-pointer ${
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

          {savedNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>Preferences saved to your profile.</span>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Preferences</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
