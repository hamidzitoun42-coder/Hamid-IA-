import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '30mb' }));

// Shared server-side Gemini client (never exposed to browser)
const getApiKey = () => process.env.GEMINI_API_KEY?.trim() || '';

const ai = new GoogleGenAI({
  apiKey: getApiKey(),
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for speech transcription & TTS
const audioAi = new GoogleGenAI({
  apiKey: getApiKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const e = err as { status?: number; message?: string; code?: string | number };
  const rawMessage = e?.message || 'Unexpected error communicating with the AI service.';
  const status = typeof e?.status === 'number' ? e.status : 500;

  if (!getApiKey()) {
    return {
      status: 503,
      code: 'KEY_MISSING',
      message: 'API key is not configured. Please check your key in Settings > Secrets.',
    };
  }
  if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 403,
      code: 'AUTH_ERROR',
      message: 'The AI service rejected the API key. Please check Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'Rate limit or quota reached for this model. Paid-tier models (such as image generation) require a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: `Requested model endpoint was not found: ${rawMessage}`,
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: 'AI_ERROR',
    message: rawMessage,
  };
}

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  ary: 'Primary language: Moroccan Darija (الدارجة المغربية). Respond naturally in authentic Moroccan Darija (using Arabic script by default unless the user writes in Arabizi/Latin Darija, in which case match their script naturally). Keep technical terms and code in standard English/French where appropriate.',
  ar: 'Primary language: Modern Standard Arabic (العربية الفصحى). Respond clearly and accurately in Arabic.',
  fr: 'Primary language: French (Français). Respond naturally and professionally in French.',
  en: 'Primary language: English. Respond clearly, concisely, and helpfully in English.',
};

function buildSystemInstruction(language: string, memories?: string[], extra?: string): string {
  const parts = [
    'You are HAMYD AI, a refined, independent multilingual AI assistant crafted with clarity, warmth, and precision.',
    LANGUAGE_INSTRUCTIONS[language] || LANGUAGE_INSTRUCTIONS.ary,
    'Use clean Markdown formatting (headings, bullet lists, tables, and fenced code blocks with language tags) whenever helpful. Be concise, accurate, and practical.',
    'If the user explicitly writes in a different language than the selected default, match the language of their latest message gracefully.',
  ];
  if (Array.isArray(memories) && memories.length > 0) {
    const clean = memories.filter((m) => typeof m === 'string' && m.trim()).slice(0, 25);
    if (clean.length > 0) {
      parts.push(
        `User-approved personal preferences and memory (respect these silently without awkwardly reciting them):\n${clean.map((m) => `- ${m.trim()}`).join('\n')}`
      );
    }
  }
  if (extra) {
    parts.push(extra);
  }
  return parts.join('\n\n');
}

const VALID_THINKING_LEVELS = new Set(['minimal', 'low', 'medium', 'high']);

// Health & real server status (never exposes API keys)
app.get('/api/status', (_req: Request, res: Response) => {
  res.json({
    online: true,
    configured: Boolean(getApiKey()),
    models: {
      chat: 'gemini-helium',
      imageAnalyze: 'gemini-helium',
      imageGenerate: 'gemini-3.1-flash-lite-image',
      documents: 'gemini-helium',
      transcribe: 'gemini-3.5-transcribe',
      tts: 'gemini-3.8-flash-lite-tts',
    },
    timestamp: new Date().toISOString(),
  });
});

// Streaming Multi-Turn Chat via Interactions API
app.post('/api/chat/stream', async (req: Request, res: Response) => {
  if (!getApiKey()) {
    res.status(503).json({
      error: 'API key is not configured. Please check Settings > Secrets.',
      code: 'KEY_MISSING',
    });
    return;
  }

  const {
    messages,
    language = 'ary',
    memories = [],
    thinkingLevel = 'low',
    model = 'gemini-helium',
  } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'Messages array is required.' });
    return;
  }

  const allowedModel = model === 'gemini-3.5-flash-lite' ? 'gemini-3.5-flash-lite' : 'gemini-helium';
  const safeThinking = VALID_THINKING_LEVELS.has(thinkingLevel) ? thinkingLevel : 'minimal';

  const cleanMessages = messages
    .slice(-16)
    .filter(
      (msg: { role?: string; content?: string }) =>
        typeof msg?.content === 'string' &&
        msg.content.trim().length > 0 &&
        msg.content.trim() !== '(Empty response)'
    );

  if (cleanMessages.length === 0) {
    res.status(400).json({ error: 'At least one non-empty message is required.' });
    return;
  }

  const inputPayload =
    cleanMessages.length === 1 && cleanMessages[0].role === 'user'
      ? cleanMessages[0].content.trim()
      : cleanMessages.map((msg: { role?: string; content?: string }) => {
          const text = msg.content!.trim();
          if (msg.role === 'assistant') {
            return {
              type: 'model_output' as const,
              content: [{ type: 'text' as const, text }],
            };
          }
          return {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text }],
          };
        });

  const controller = new AbortController();
  // In Node.js 16+, req 'close' fires right after the POST body is parsed.
  // Listen on res 'close' instead to detect actual client disconnects.
  res.on('close', () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.write(': connected\n\n');

  const sendEvent = (event: string, data: unknown) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  try {
    const stream = await ai.interactions.create(
      {
        model: allowedModel,
        input: inputPayload,
        system_instruction: buildSystemInstruction(language, memories),
        generation_config: {
          thinking_level: safeThinking as 'minimal' | 'low' | 'medium' | 'high',
        },
        stream: true,
        store: false,
      },
      { signal: controller.signal }
    );

    let totalChars = 0;
    for await (const event of stream) {
      if (controller.signal.aborted) break;
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        totalChars += event.delta.text.length;
        sendEvent('delta', { text: event.delta.text });
      }
    }

    if (totalChars === 0 && !controller.signal.aborted) {
      sendEvent('error', {
        message: 'The model returned an empty response. Please try again.',
        code: 'EMPTY_RESPONSE',
      });
    } else {
      sendEvent('done', { approxTokens: Math.max(1, Math.round(totalChars / 4)) });
    }
  } catch (err) {
    if (!controller.signal.aborted) {
      const formatted = formatGeminiError(err);
      sendEvent('error', { message: formatted.message, code: formatted.code });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

// Helper to extract Office file text as fallback if inline MIME is rejected
async function extractOfficeFallbackText(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<string | null> {
  const lower = fileName.toLowerCase();
  try {
    if (
      lower.endsWith('.docx') ||
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value.trim() || null;
    }
    if (
      lower.endsWith('.xlsx') ||
      lower.endsWith('.xls') ||
      lower.endsWith('.csv') ||
      mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ) {
      const wb = XLSX.read(buffer, { type: 'buffer' });
      const sheets = wb.SheetNames.map((name) => {
        const sheet = wb.Sheets[name];
        const csv = XLSX.utils.sheet_to_csv(sheet);
        return `### Sheet: ${name}\n${csv}`;
      });
      return sheets.join('\n\n').trim() || null;
    }
    if (
      lower.endsWith('.txt') ||
      lower.endsWith('.md') ||
      lower.endsWith('.json') ||
      mimeType.startsWith('text/')
    ) {
      return buffer.toString('utf-8').trim() || null;
    }
  } catch {
    return null;
  }
  return null;
}

function getStandardMimeType(fileName: string, providedMime?: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx'))
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lower.endsWith('.xlsx'))
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (lower.endsWith('.pptx'))
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.md')) return 'text/markdown';
  if (lower.endsWith('.txt')) return 'text/plain';
  return providedMime || 'application/octet-stream';
}

// Document Assistant (PDF, DOCX, XLSX, PPTX, TXT, CSV, MD)
app.post('/api/docs/analyze', async (req: Request, res: Response) => {
  try {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'API key is not configured. Please check Settings > Secrets.',
        code: 'KEY_MISSING',
      });
      return;
    }

    const {
      fileName = 'document',
      mimeType: providedMime,
      dataBase64,
      action = 'summary',
      question = '',
      language = 'ary',
    } = req.body ?? {};

    if (!dataBase64 || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Uploaded file data is required.' });
      return;
    }

    const mimeType = getStandardMimeType(fileName, providedMime);
    const cleanBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');

    const actionPrompts: Record<string, string> = {
      summary:
        'Provide a clear executive summary of this document, followed by key takeaways as concise bullet points and any important dates, figures, or action items.',
      extract:
        'Extract structured data from this document (key entities, numbers, tables, deadlines, contacts, amounts, and obligations) using clean Markdown tables and lists.',
      letter:
        'Using the facts in this document, draft a polished, formal professional letter or report referencing all relevant details accurately.',
      qa:
        question.trim() ||
        'Answer the key questions a reader would have about this document.',
    };

    const userPrompt = `File: ${fileName}\n\nTask: ${actionPrompts[action] || actionPrompts.summary}${
      action === 'qa' && question ? `\n\nUser Question: ${question}` : ''
    }`;

    const sys = buildSystemInstruction(
      language,
      [],
      'You are analyzing an uploaded document. Ground every statement strictly in the document contents. If information is missing from the file, state that clearly.'
    );

    let outputText = '';
    try {
      // Primary path: pass file directly with standard MIME type via inline data
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'document',
            mime_type: mimeType,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: userPrompt,
          },
        ],
        system_instruction: sys,
        store: false,
      });
      outputText = interaction.output_text || '';
    } catch (primaryErr) {
      // Graceful fallback for Office/text formats if inline MIME isn't accepted directly
      const extracted = await extractOfficeFallbackText(buffer, fileName, mimeType);
      if (!extracted) {
        throw primaryErr;
      }
      const truncated = extracted.slice(0, 120000);
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `${userPrompt}\n\n--- EXTRACTED DOCUMENT CONTENT ---\n${truncated}`,
        system_instruction: sys,
        store: false,
      });
      outputText = interaction.output_text || '';
    }

    res.json({
      result: outputText,
      fileName,
      mimeType,
      approxTokens: Math.max(1, Math.round(outputText.length / 4)),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Image Analysis via gemini-helium
app.post('/api/image/analyze', async (req: Request, res: Response) => {
  try {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'API key is not configured. Please check Settings > Secrets.',
        code: 'KEY_MISSING',
      });
      return;
    }

    const { imageBase64, mimeType = 'image/jpeg', prompt = '', language = 'ary' } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Image data is required.' });
      return;
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const question =
      prompt.trim() ||
      'Analyze this image carefully: describe what you see, extract any visible text, and highlight useful insights.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: question,
        },
      ],
      system_instruction: buildSystemInstruction(language),
      store: false,
    });

    const text = interaction.output_text || '';
    res.json({
      analysis: text,
      approxTokens: Math.max(1, Math.round(text.length / 4)),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Image Generation via gemini-3.1-flash-lite-image (paid-tier model)
app.post('/api/image/generate', async (req: Request, res: Response) => {
  try {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'API key is not configured. Please check Settings > Secrets.',
        code: 'KEY_MISSING',
      });
      return;
    }

    const { prompt = '', aspectRatio = '1:1' } = req.body ?? {};
    if (!prompt.trim()) {
      res.status(400).json({ error: 'Please describe the image you want to generate.' });
      return;
    }

    const validRatios = new Set(['1:1', '16:9', '9:16', '4:3', '3:4']);
    const safeRatio = validRatios.has(aspectRatio) ? aspectRatio : '1:1';

    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-lite-image',
      input: prompt.trim(),
      response_format: {
        type: 'image',
        aspect_ratio: safeRatio as '1:1' | '16:9' | '9:16' | '4:3' | '3:4',
      },
      store: false,
    });

    const img = interaction.output_image;
    if (!img?.data) {
      res.status(502).json({
        error: 'No image was returned by the model. Try refining your prompt.',
        code: 'EMPTY_IMAGE',
      });
      return;
    }

    const mimeType = img.mime_type || 'image/png';
    res.json({
      imageUrl: `data:${mimeType};base64,${img.data}`,
      mimeType,
      prompt: prompt.trim(),
      aspectRatio: safeRatio,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Writing & Productivity Studio
app.post('/api/writing', async (req: Request, res: Response) => {
  try {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'API key is not configured. Please check Settings > Secrets.',
        code: 'KEY_MISSING',
      });
      return;
    }

    const {
      tool = 'email',
      text = '',
      targetLanguage = 'fr',
      tone = 'professional',
      language = 'ary',
    } = req.body ?? {};

    if (!text.trim()) {
      res.status(400).json({ error: 'Please provide input text or a topic.' });
      return;
    }

    const toolInstructions: Record<string, string> = {
      email: `Draft a crisp, ready-to-send email or message with a clear subject line and body. Desired tone: ${tone}.`,
      translate: `Translate the text accurately into ${targetLanguage === 'ary' ? 'Moroccan Darija (الدارجة المغربية)' : targetLanguage === 'ar' ? 'Modern Standard Arabic' : targetLanguage === 'fr' ? 'French' : 'English'}. Preserve tone and nuance.`,
      grammar:
        'Correct all spelling, grammar, punctuation, and clarity issues. Return the corrected version first, followed by a brief bullet list of the key fixes made.',
      summarize:
        'Summarize the text clearly with a short headline summary, key bullet points, and main conclusion.',
      ideas:
        'Generate 8 distinct, creative, actionable ideas tailored to the topic, explaining briefly why each one works.',
      lesson:
        'Explain this lesson clearly like an expert tutor: start with a simple intuition, break down core concepts step-by-step, give a real-world example, and end with 2 quick practice questions.',
      math:
        'Solve this math problem step-by-step with clear algebraic formatting, verifying the final result at the end.',
      code:
        'Write clean, well-structured, production-ready code for the request, followed by a concise explanation of how it works and any edge cases.',
    };

    const outputLang = tool === 'translate' ? targetLanguage : language;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: text.trim(),
      system_instruction: buildSystemInstruction(
        outputLang,
        [],
        toolInstructions[tool] || toolInstructions.email
      ),
      store: false,
    });

    const result = interaction.output_text || '';
    res.json({
      result,
      approxTokens: Math.max(1, Math.round(result.length / 4)),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Audio Transcription via gemini-3.5-transcribe (v1beta)
app.post('/api/voice/transcribe', async (req: Request, res: Response) => {
  try {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'API key is not configured. Please check Settings > Secrets.',
        code: 'KEY_MISSING',
      });
      return;
    }

    const { audioBase64, mimeType = 'audio/webm' } = req.body ?? {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Audio data is required.' });
      return;
    }

    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: cleanBase64,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: 'Transcribe this audio accurately in the exact language spoken (Moroccan Darija, Arabic, French, or English).',
        },
      ],
      store: false,
    });

    res.json({ text: interaction.output_text || '' });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Cloud TTS via gemini-3.8-flash-lite-tts (v1beta) -> returns audio/wav
app.post('/api/voice/tts', async (req: Request, res: Response) => {
  try {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'API key is not configured. Please check Settings > Secrets.',
        code: 'KEY_MISSING',
      });
      return;
    }

    const { text = '', voice = 'Kore', language = 'ar-MA' } = req.body ?? {};
    if (!text.trim()) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const safeVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
    const chosenVoice = safeVoices.has(voice) ? voice : 'Kore';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: text.trim().slice(0, 1200),
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, articulate, calm personal AI assistant',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice: chosenVoice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Speech synthesis returned no audio.' });
      return;
    }

    res.json({
      audioUrl: `data:audio/wav;base64,${audio.data}`,
      mimeType: audio.mime_type || 'audio/wav',
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Mount Vite middlewares in dev or static dist/ in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HAMYD AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
