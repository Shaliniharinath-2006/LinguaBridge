export interface LanguageOption {
  name: string;
  nativeName: string;
  code: string;
  bcp47: string;
  voiceName: string;
  sampleGreeting: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    name: 'English',
    nativeName: 'English',
    code: 'en',
    bcp47: 'en-US',
    voiceName: 'Kore',
    sampleGreeting: 'Hello, ready to practice today?',
  },
  {
    name: 'Spanish',
    nativeName: 'Español',
    code: 'es',
    bcp47: 'es-ES',
    voiceName: 'Puck',
    sampleGreeting: '¡Hola! ¿Cómo estás hoy?',
  },
  {
    name: 'French',
    nativeName: 'Français',
    code: 'fr',
    bcp47: 'fr-FR',
    voiceName: 'Zephyr',
    sampleGreeting: 'Bonjour ! Prêt pour une conversation ?',
  },
  {
    name: 'German',
    nativeName: 'Deutsch',
    code: 'de',
    bcp47: 'de-DE',
    voiceName: 'Charon',
    sampleGreeting: 'Hallo! Schön, dich zu sehen.',
  },
  {
    name: 'Italian',
    nativeName: 'Italiano',
    code: 'it',
    bcp47: 'it-IT',
    voiceName: 'Kore',
    sampleGreeting: 'Ciao! Prendiamo un caffè insieme.',
  },
  {
    name: 'Portuguese',
    nativeName: 'Português',
    code: 'pt',
    bcp47: 'pt-PT',
    voiceName: 'Fenrir',
    sampleGreeting: 'Olá! Vamos praticar português?',
  },
  {
    name: 'Japanese',
    nativeName: '日本語',
    code: 'ja',
    bcp47: 'ja-JP',
    voiceName: 'Kore',
    sampleGreeting: 'こんにちは！今日も一緒に頑張りましょう。',
  },
  {
    name: 'Korean',
    nativeName: '한국어',
    code: 'ko',
    bcp47: 'ko-KR',
    voiceName: 'Zephyr',
    sampleGreeting: '안녕하세요! 오늘 회화 연습해 볼까요?',
  },
  {
    name: 'Mandarin Chinese',
    nativeName: '中文',
    code: 'zh',
    bcp47: 'zh-CN',
    voiceName: 'Kore',
    sampleGreeting: '你好！我们今天练习什么？',
  },
  {
    name: 'Hindi',
    nativeName: 'हिन्दी',
    code: 'hi',
    bcp47: 'hi-IN',
    voiceName: 'Puck',
    sampleGreeting: 'नमस्ते! आज हम क्या सीखेंगे?',
  },
  {
    name: 'Arabic',
    nativeName: 'العربية',
    code: 'ar',
    bcp47: 'ar-SA',
    voiceName: 'Charon',
    sampleGreeting: 'مرحباً! هل أنت مستعد للتمرين اليوم؟',
  },
  {
    name: 'Dutch',
    nativeName: 'Nederlands',
    code: 'nl',
    bcp47: 'nl-NL',
    voiceName: 'Fenrir',
    sampleGreeting: 'Hallo! Zullen we vandaag oefenen?',
  },
];

export type LearningCategory =
  | 'vocabulary'
  | 'grammar'
  | 'phrases'
  | 'conversations';

export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';

export interface LessonCatalogItem {
  id: string;
  title: string;
  subtitle: string;
  category: LearningCategory;
  level: LearningLevel;
  estimatedMinutes: number;
  wordCount: number;
  topicPrompt: string;
}

export const LESSON_CATALOG: LessonCatalogItem[] = [
  // Vocabulary
  {
    id: 'vocab-foundations-1',
    title: 'Everyday Essentials & Time',
    subtitle: 'Core nouns, numbers, days of the week, and daily objects.',
    category: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 10,
    wordCount: 5,
    topicPrompt:
      'Essential everyday nouns, time expressions, and common descriptive adjectives for beginners',
  },
  {
    id: 'vocab-work-travel-2',
    title: 'City Navigation & Workspaces',
    subtitle: 'Transit vocabulary, directions, office terms, and scheduling.',
    category: 'vocabulary',
    level: 'intermediate',
    estimatedMinutes: 12,
    wordCount: 5,
    topicPrompt:
      'Urban transit, giving directions, remote work, and scheduling appointments',
  },
  {
    id: 'vocab-nuance-discourse-3',
    title: 'Abstract Ideas & Rhetoric',
    subtitle: 'Precision verbs, nuance connectors, and formal opinion markers.',
    category: 'vocabulary',
    level: 'advanced',
    estimatedMinutes: 15,
    wordCount: 5,
    topicPrompt:
      'Advanced discourse markers, nuanced verbs for debate, and abstract analytical vocabulary',
  },

  // Grammar
  {
    id: 'grammar-present-core-1',
    title: 'Present Tense & Sentence Order',
    subtitle: 'Subject pronouns, core verb patterns, and simple questions.',
    category: 'grammar',
    level: 'beginner',
    estimatedMinutes: 12,
    wordCount: 5,
    topicPrompt:
      'Present tense sentence structure, basic negation, and forming yes/no questions',
  },
  {
    id: 'grammar-past-aspect-2',
    title: 'Past Actions & Connectors',
    subtitle: 'Describing completed events, habits, and cause-and-effect.',
    category: 'grammar',
    level: 'intermediate',
    estimatedMinutes: 15,
    wordCount: 5,
    topicPrompt:
      'Narrating past events, contrasting completed vs ongoing past actions, and causal connectors',
  },
  {
    id: 'grammar-subjunctive-conditional-3',
    title: 'Hypotheticals & Polite Moods',
    subtitle: 'Conditional clauses, wishes, and diplomatic phrasing.',
    category: 'grammar',
    level: 'advanced',
    estimatedMinutes: 18,
    wordCount: 5,
    topicPrompt:
      'Hypothetical conditionals, expressing uncertainty or wishes, and formal diplomatic register',
  },

  // Common Phrases
  {
    id: 'phrases-courtesy-1',
    title: 'Warm Greetings & Politeness',
    subtitle: 'Meeting people, thanking naturally, and asking for help.',
    category: 'phrases',
    level: 'beginner',
    estimatedMinutes: 8,
    wordCount: 5,
    topicPrompt:
      'Natural greetings, polite requests, apologies, and expressing gratitude',
  },
  {
    id: 'phrases-opinions-2',
    title: 'Agreeing, Clarifying & Idioms',
    subtitle: 'Everyday conversational fillers and expressing preferences.',
    category: 'phrases',
    level: 'intermediate',
    estimatedMinutes: 12,
    wordCount: 5,
    topicPrompt:
      'Polite disagreement, asking for clarification, and common everyday idiomatic phrases',
  },
  {
    id: 'phrases-negotiation-3',
    title: 'Persuasion & Cultural Idioms',
    subtitle: 'Subtle diplomatic expressions and native-level turns of phrase.',
    category: 'phrases',
    level: 'advanced',
    estimatedMinutes: 15,
    wordCount: 5,
    topicPrompt:
      'Nuanced negotiation expressions, diplomatic hedging, and idiomatic proverbs',
  },

  // Daily Conversations
  {
    id: 'conv-cafe-order-1',
    title: 'Ordering at a Neighborhood Cafe',
    subtitle: 'Reading menus, customizing drinks, and paying the bill.',
    category: 'conversations',
    level: 'beginner',
    estimatedMinutes: 10,
    wordCount: 5,
    topicPrompt:
      'Ordering coffee and pastries, dietary questions, and asking for the check politely',
  },
  {
    id: 'conv-doctor-errands-2',
    title: 'Appointments & Local Errands',
    subtitle: 'Explaining needs at a pharmacy, clinic, or neighborhood shop.',
    category: 'conversations',
    level: 'intermediate',
    estimatedMinutes: 14,
    wordCount: 5,
    topicPrompt:
      'Describing symptoms or practical needs, confirming schedules, and resolving minor issues',
  },
  {
    id: 'conv-editorial-debate-3',
    title: 'Roundtable Discussion & Storytelling',
    subtitle: 'Sharing anecdotes, summarizing viewpoints, and fluent follow-ups.',
    category: 'conversations',
    level: 'advanced',
    estimatedMinutes: 18,
    wordCount: 5,
    topicPrompt:
      'Multi-turn cultural discussion, telling a vivid story, and responding thoughtfully to counterpoints',
  },
];

export const CATEGORY_LABELS: Record<LearningCategory, string> = {
  vocabulary: 'Vocabulary',
  grammar: 'Grammar',
  phrases: 'Common Phrases',
  conversations: 'Daily Conversations',
};

export const LEVEL_LABELS: Record<LearningLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};
