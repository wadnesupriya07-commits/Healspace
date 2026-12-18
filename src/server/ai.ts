import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;

export const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const LANG_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (Devanagari script, warm natural tone)',
  mr: 'Marathi (Devanagari script, warm natural tone)',
};

const CRISIS_KEYWORDS =
  /\b(suicide|kill myself|end my life|self[- ]?harm|hurt myself|want to die|don't want to live|cutting myself)\b/i;

export async function generateCompanionReply(params: {
  message: string;
  history: Array<{ role: string; content: string }>;
  language: string;
  ageGroup: string;
  recentMood?: string;
}): Promise<{ reply: string; needsSupportBanner: boolean }> {
  const needsSupportBanner = CRISIS_KEYWORDS.test(params.message);

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const targetLang = LANG_NAMES[params.language] || 'English';
  const ageNote =
    params.ageGroup === 'teen'
      ? 'The user is a teenager. Keep language especially gentle, relatable, age-appropriate, and encourage talking with a trusted parent, school counselor, or caring adult when things feel heavy.'
      : 'The user is a young adult / Gen Z user. Keep tone warm, grounded, empathetic, and free of clichés.';

  const systemInstruction = `You are HealSpace AI, a gentle, non-judgmental emotional wellness companion inside HealSpace.
Respond exclusively in ${targetLang}.
${ageNote}
${params.recentMood ? `The user's latest mood check-in was: ${params.recentMood}.` : ''}

Strict safety and care principles:
1. NEVER shame, lecture, or judge the user. Validate feelings warmly.
2. NEVER diagnose mental health conditions, prescribe treatments, or claim to replace a therapist, doctor, or counselor.
3. If the user expresses severe distress, hopelessness, or self-harm thoughts, warmly acknowledge their pain, state clearly that they deserve real human care, encourage reaching out to a trusted adult, loved one, or qualified professional/crisis helpline (such as 988 in the US, Tele-MANAS 14416 / Kiran 1800-599-0019 in India, or local emergency services), and never attempt crisis therapy yourself.
4. Keep responses concise, soothing, and practical (2-4 short paragraphs or gentle bullet suggestions when helpful): offer one supportive reflection, one small grounding/breathing or journaling idea, and an open, low-pressure invitation to share more.`;

  const priorTurns = params.history.slice(-8).map((m) => ({
    type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
    content: [{ type: 'text' as const, text: m.content }],
  }));

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: [
      ...priorTurns,
      { type: 'user_input', content: [{ type: 'text', text: params.message }] },
    ],
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  const reply = interaction.output_text?.trim();
  if (!reply) {
    throw new Error('HealSpace AI could not generate a response right now.');
  }

  return { reply, needsSupportBanner };
}

export function containsPersonalContactInfo(text: string): string | null {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text)) {
    return 'For your safety, please do not share email addresses in anonymous spaces.';
  }
  if (/(\+?\d[\d\s\-()]{7,}\d)/.test(text)) {
    return 'For your safety, please do not share phone numbers in community or anonymous spaces.';
  }
  if (/(https?:\/\/|www\.)\S+/i.test(text)) {
    return 'External links cannot be posted in HealSpace community spaces.';
  }
  if (/(^|\s)@[a-zA-Z0-9_.]{3,}/.test(text) || /\b(snapchat|instagram|insta|whatsapp|telegram|discord)\b/i.test(text)) {
    return 'For youth privacy, sharing social media handles or off-platform contact details is not permitted.';
  }
  return null;
}

export async function moderateCommunityText(text: string): Promise<{
  allowed: boolean;
  reason?: string;
  flag: 'clean' | 'sensitive' | 'blocked';
}> {
  const contactIssue = containsPersonalContactInfo(text);
  if (contactIssue) {
    return { allowed: false, reason: contactIssue, flag: 'blocked' };
  }

  if (CRISIS_KEYWORDS.test(text)) {
    return {
      allowed: false,
      reason:
        'It sounds like you may be carrying something very heavy right now. Please talk with HealSpace AI or reach out to a trusted adult, counselor, or helpline (Tele-MANAS 14416 / 988) instead of posting alone.',
      flag: 'blocked',
    };
  }

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return { allowed: true, flag: 'clean' };
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Evaluate this anonymous mental-wellness community message for safety. Block ONLY if it contains bullying, harassment, hate speech, sexual content, encouragement of self-harm, or personal contact details. Allow honest emotional expression like sadness, exam stress, anxiety, or frustration.\n\nMessage: """${text}"""`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            allowed: { type: 'boolean' },
            reason: { type: 'string' },
          },
          required: ['allowed', 'reason'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    const parsed = JSON.parse(interaction.output_text || '{"allowed":true,"reason":""}') as {
      allowed: boolean;
      reason: string;
    };
    return {
      allowed: Boolean(parsed.allowed),
      reason: parsed.allowed ? undefined : parsed.reason || 'This message could not be posted under community kindness guidelines.',
      flag: parsed.allowed ? 'clean' : 'blocked',
    };
  } catch {
    return { allowed: true, flag: 'clean' };
  }
}

export async function generateSpeechWav(text: string, language: string): Promise<string> {
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  const langCode = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-US';
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: text.slice(0, 900),
        annotations: [
          {
            type: 'speech_metadata',
            style: 'Warm, calm, soothing wellness companion voice',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: langCode,
          voice: 'Zephyr',
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Voice synthesis did not return audio.');
  }
  return audio.data;
}

export async function transcribeAudioBase64(base64Audio: string, mimeType: string): Promise<string> {
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: base64Audio,
        mime_type: mimeType,
      },
      {
        type: 'text',
        text: 'Transcribe this spoken check-in accurately in its original language (English, Hindi, or Marathi).',
      },
    ],
    store: false,
  });
  return interaction.output_text?.trim() || '';
}
