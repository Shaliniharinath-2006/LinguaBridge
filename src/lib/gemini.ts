import { GoogleGenAI, Type } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;

export const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client required for speechMetadata and speechConfig in TTS
export const ttsAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface TutorResponsePayload {
  reply: string;
  correction: string | null;
  explanation: string;
  examples: Array<{
    target: string;
    native: string;
  }>;
  keyVocabulary: Array<{
    term: string;
    translation: string;
    phonetic: string;
  }>;
}

export async function generateTutorReply(params: {
  message: string;
  nativeLanguage: string;
  targetLanguage: string;
  learningLevel: string;
  history: Array<{ role: string; content: string }>;
}): Promise<TutorResponsePayload> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const recentHistory = params.history.slice(-10).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  const systemInstruction = `You are a patient, knowledgeable multilingual language tutor on LinguaBridge.
The learner's native language is ${params.nativeLanguage}.
The learner is studying ${params.targetLanguage} at the ${params.learningLevel} level.

Your responsibilities on every message:
1. Respond naturally and encouragingly in ${params.targetLanguage} (matching their ${params.learningLevel} proficiency) inside "reply" so the conversation flows contextually.
2. Carefully check the learner's message for spelling, grammar, word-choice, or phrasing mistakes in ${params.targetLanguage}. If there are mistakes, provide the corrected natural version in "correction". If their sentence has no errors or if they asked a question in ${params.nativeLanguage}, set "correction" to null or empty string.
3. In "explanation", explain any corrections, grammar rules, or vocabulary nuances clearly in ${params.nativeLanguage} (the user's native language). Keep it concise, practical, and easy to understand.
4. Provide 2 helpful example sentences in "examples" showing how to use the pattern naturally in ${params.targetLanguage} with ${params.nativeLanguage} translations.
5. Extract up to 3 useful vocabulary words or phrases from this exchange in "keyVocabulary" with phonetic guidance.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      ...recentHistory,
      { role: 'user', parts: [{ text: params.message }] },
    ],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: `Conversational reply in ${params.targetLanguage}`,
          },
          correction: {
            type: Type.STRING,
            description: `Corrected ${params.targetLanguage} version if mistakes were found, or empty string if no correction is needed`,
          },
          explanation: {
            type: Type.STRING,
            description: `Grammar/vocabulary explanation written in ${params.nativeLanguage}`,
          },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                target: { type: Type.STRING },
                native: { type: Type.STRING },
              },
              required: ['target', 'native'],
            },
          },
          keyVocabulary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                translation: { type: Type.STRING },
                phonetic: { type: Type.STRING },
              },
              required: ['term', 'translation', 'phonetic'],
            },
          },
        },
        required: ['reply', 'explanation', 'examples', 'keyVocabulary'],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('AI Tutor returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as {
    reply: string;
    correction?: string;
    explanation: string;
    examples?: Array<{ target: string; native: string }>;
    keyVocabulary?: Array<{ term: string; translation: string; phonetic: string }>;
  };

  return {
    reply: parsed.reply,
    correction:
      parsed.correction && parsed.correction.trim().length > 0
        ? parsed.correction.trim()
        : null,
    explanation: parsed.explanation,
    examples: parsed.examples ?? [],
    keyVocabulary: parsed.keyVocabulary ?? [],
  };
}

export interface TranslationPayload {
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

export async function translateTextWithGemini(params: {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
}): Promise<TranslationPayload> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Translate the following text from ${params.sourceLanguage} to ${params.targetLanguage}:\n\n"${params.text}"`,
    config: {
      systemInstruction: `You are a bilingual linguistic translator. Provide an accurate, natural translation from ${params.sourceLanguage} to ${params.targetLanguage}, phonetic pronunciation guide, literal word-by-word meaning (written in ${params.sourceLanguage}), concise usage notes (written in ${params.sourceLanguage}), and 2 alternative phrasings (e.g. formal vs casual).`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translatedText: { type: Type.STRING },
          phonetic: { type: Type.STRING },
          literalMeaning: { type: Type.STRING },
          usageNotes: { type: Type.STRING },
          alternativePhrases: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phrase: { type: Type.STRING },
                register: { type: Type.STRING },
                meaning: { type: Type.STRING },
              },
              required: ['phrase', 'register', 'meaning'],
            },
          },
        },
        required: [
          'translatedText',
          'phonetic',
          'literalMeaning',
          'usageNotes',
          'alternativePhrases',
        ],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Translation service returned an empty response.');
  }

  return JSON.parse(rawText) as TranslationPayload;
}

export async function transcribeAudioWithGemini(params: {
  audioBase64: string;
  mimeType: string;
  expectedLanguage: string;
}): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType || 'audio/webm',
            data: params.audioBase64,
          },
        },
        {
          text: `Transcribe this spoken audio accurately. The speaker is likely speaking ${params.expectedLanguage} or their native language. Return only the clean transcribed text without extra commentary.`,
        },
      ],
    },
  });

  const transcript = response.text?.trim();
  if (!transcript) {
    throw new Error('No speech could be transcribed from the recording.');
  }
  return transcript;
}

export async function synthesizeSpeechWithGemini(params: {
  text: string;
  language: string;
  voiceName?: string;
}): Promise<{ audioBase64: string; mimeType: string }> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
  const selectedVoice =
    params.voiceName && allowedVoices.includes(params.voiceName)
      ? params.voiceName
      : 'Kore';

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: params.text,
            speechMetadata: {
              style: `Clear, natural native pronunciation in ${params.language} suitable for language learners`,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: selectedVoice },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

  if (!base64Audio) {
    throw new Error('Speech synthesis did not return audio data.');
  }

  return {
    audioBase64: base64Audio,
    mimeType: 'audio/wav',
  };
}

export interface GeneratedLessonContent {
  overview: string;
  culturalNote: string;
  items: Array<{
    term: string;
    translation: string;
    phonetic: string;
    exampleTarget: string;
    exampleNative: string;
    grammarTip: string;
  }>;
  dialogue: Array<{
    speaker: string;
    lineTarget: string;
    lineNative: string;
  }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export async function generateLessonContentWithGemini(params: {
  lessonTitle: string;
  category: string;
  level: string;
  topicPrompt: string;
  targetLanguage: string;
  nativeLanguage: string;
}): Promise<GeneratedLessonContent> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Create a structured ${params.level} ${params.category} lesson titled "${params.lessonTitle}" (${params.topicPrompt}) for a ${params.nativeLanguage} speaker learning ${params.targetLanguage}.`,
    config: {
      systemInstruction: `Design an engaging, accurate language lesson. All explanations, overviews, cultural notes, and quiz explanations MUST be written in ${params.nativeLanguage}. All target terms, example sentences, and dialogue lines in ${params.targetLanguage} must be natural and level-appropriate (${params.level}). Include 5 core study items, a 4-line realistic dialogue, and a 4-question multiple-choice quiz with 4 options each.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overview: { type: Type.STRING },
          culturalNote: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                translation: { type: Type.STRING },
                phonetic: { type: Type.STRING },
                exampleTarget: { type: Type.STRING },
                exampleNative: { type: Type.STRING },
                grammarTip: { type: Type.STRING },
              },
              required: [
                'term',
                'translation',
                'phonetic',
                'exampleTarget',
                'exampleNative',
                'grammarTip',
              ],
            },
          },
          dialogue: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING },
                lineTarget: { type: Type.STRING },
                lineNative: { type: Type.STRING },
              },
              required: ['speaker', 'lineTarget', 'lineNative'],
            },
          },
          quiz: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['overview', 'culturalNote', 'items', 'dialogue', 'quiz'],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Lesson generator returned an empty response.');
  }

  return JSON.parse(rawText) as GeneratedLessonContent;
}
