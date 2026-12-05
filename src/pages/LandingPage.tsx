import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Languages, MessageSquare, Mic, Volume2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_LANGUAGES } from '../data/curriculum';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            LinguaBridge
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#curriculum"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Curriculum
            </a>
            <a
              href="#languages"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Dashboard' : 'Sign In'}
            </Link>
          </nav>

          <div className="shrink-0">
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{user ? 'Open Studio' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-700 mb-3">
                Multilingual Language Learning Studio
              </p>
              <h1
                className="font-display font-semibold tracking-tight text-slate-900 leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Learn any language with explanations in your own.
              </h1>
              <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                Practice natural conversations with an AI tutor, speak into your microphone for instant transcription and feedback, hear target-language pronunciation, and track every lesson and quiz from one studio.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/auth'}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Go to Dashboard' : 'Start Learning Free'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#capabilities"
                  className="inline-flex items-center px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Explore Features
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span>12 Languages Supported</span>
                <span aria-hidden="true">·</span>
                <span>Beginner to Advanced</span>
                <span aria-hidden="true">·</span>
                <span>Voice &amp; Text Tutoring</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_language_studio_1796482919266.jpg"
                  alt="Two people practicing conversation across a sunlit wooden table with notebooks"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="capabilities" className="max-w-6xl mx-auto px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
              Built around how learners actually acquire fluency
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Switch seamlessly between guided lessons, live dialogue, voice practice, and contextual translation without losing your thread.
            </p>
          </div>

          <div className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-blue-700 mb-3">
                  <MessageSquare className="w-5 h-5" />
                  <span className="text-sm font-semibold">01. Contextual AI Tutor</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900">
                  Real-time grammar corrections explained in your native language
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Type or speak in your target language. Your tutor responds naturally to keep the conversation moving, highlights spelling or grammar slips, explains why in your native tongue, and provides extra example sentences.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-4">
                <img
                  src="/src/assets/images/tutor_portrait_1796482919933.jpg"
                  alt="Language tutor portrait"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div className="text-xs text-slate-600">
                  <p className="font-medium text-slate-900">Persistent conversation memory</p>
                  <p>Every session stays saved per target language so you can pick up anytime.</p>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-blue-700 mb-3">
                  <Mic className="w-5 h-5" />
                  <span className="text-sm font-semibold">02. Voice In, Audio Out</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900">
                  Speak directly and listen to native pronunciation
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Record spoken phrases with your microphone, review the transcribed text, and submit straight to your tutor for pronunciation and grammar feedback. Play back any lesson phrase or tutor message with adjustable speed.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                <Volume2 className="w-4 h-4 text-slate-700" />
                <span>Natural target-language voices · 0.8x and 1.0x playback</span>
              </div>
            </div>

            <div className="md:col-span-5 bg-white border border-slate-200 rounded-xl p-7">
              <div className="flex items-center gap-2.5 text-blue-700 mb-3">
                <Languages className="w-5 h-5" />
                <span className="text-sm font-semibold">03. Nuanced Translation</span>
              </div>
              <h3 className="text-xl font-semibold text-slate-900">
                Word-for-word meaning and register notes
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Translate between your native and target languages with phonetic guides, literal breakdowns, usage notes, and formal versus casual alternatives.
              </p>
            </div>

            <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-7">
              <div className="flex items-center gap-2.5 text-blue-700 mb-3">
                <BookOpen className="w-5 h-5" />
                <span className="text-sm font-semibold">04. Structured Curriculum &amp; Live Tracking</span>
              </div>
              <h3 className="text-xl font-semibold text-slate-900">
                Modules across vocabulary, grammar, phrases, and dialogues
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Follow beginner, intermediate, and advanced modules with interactive quizzes. Every completed lesson, saved word, quiz score, and daily study streak is stored in your learning record and plotted on your dashboard.
              </p>
            </div>
          </div>
        </section>

        {/* Curriculum Visual Section */}
        <section id="curriculum" className="bg-white border-y border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-16 grid lg:grid-cols-2 gap-10 items-center">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                <img
                  src="/src/assets/images/lesson_vocab_editorial_1796482920007.jpg"
                  alt="Vocabulary flashcards and study notebook"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                <img
                  src="/src/assets/images/lesson_culture_cafe_1796482920163.jpg"
                  alt="Travel phrasebook and coffee cup at an outdoor cafe"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
                Structured from first greetings to nuanced debate
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Every module adapts to your exact native and target language pair, pairing essential vocabulary with realistic multi-speaker dialogues and immediate quiz checks.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4 pt-6 border-t border-slate-200 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">01. Vocabulary</p>
                  <p className="text-slate-600 mt-0.5">Phonetics, context sentences, personal word bank</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">02. Grammar</p>
                  <p className="text-slate-600 mt-0.5">Sentence order, tenses, polite moods</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">03. Common Phrases</p>
                  <p className="text-slate-600 mt-0.5">Courtesy, clarifying, everyday idioms</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">04. Daily Conversations</p>
                  <p className="text-slate-600 mt-0.5">Cafes, errands, storytelling dialogues</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Languages Directory */}
        <section id="languages" className="max-w-6xl mx-auto px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
                Pair any native and target language
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Switch your learning pair anytime in onboarding or your profile settings.
              </p>
            </div>
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Choose your language pair →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <div
                key={lang.code}
                className="bg-white border border-slate-200 rounded-lg px-4 py-3.5"
              >
                <p className="text-sm font-semibold text-slate-900">{lang.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">{lang.nativeName}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span className="font-display text-sm font-semibold text-slate-900">
            LinguaBridge
          </span>
          <div className="flex items-center gap-6">
            <a href="#capabilities" className="hover:text-slate-900">
              Capabilities
            </a>
            <a href="#curriculum" className="hover:text-slate-900">
              Curriculum
            </a>
            <Link to="/auth" className="hover:text-slate-900">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
