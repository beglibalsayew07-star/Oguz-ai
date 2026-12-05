import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
});

function getProviderErrorMessage(error) {
  const message = typeof error?.message === 'string' ? error.message : '';

  try {
    const parsed = JSON.parse(message);
    return parsed.error?.message || message;
  } catch {
    return message || 'No provider error message';
  }
}

function redactProviderError(message, apiKey) {
  return message
    .split(apiKey).join('[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
    .replace(/\bAQ\.[A-Za-z0-9_-]{20,}/g, '[REDACTED]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(/([?&](?:key|api_key)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/((?:api[_-]?key|token|password|secret)\s*[:=]\s*)["']?[^"'&\s,}]+/gi, '$1[REDACTED]')
    .slice(0, 1000);
}

export class AIServiceError extends Error {
  constructor(message, status = 503, providerStatus = null) {
    super(message);
    this.status = status;
    this.providerStatus = providerStatus;
  }
}

const maxProviderAttempts = 3;
const initialRetryDelayMs = 500;

function getProviderStatus(error) {
  return Number(error.status || error.response?.status) || null;
}

function getProviderCode(error) {
  return error.code || error.cause?.code || null;
}

function isRetryableRateLimit(message) {
  const normalizedMessage = message.toLowerCase();
  return !normalizedMessage.includes('quota')
    && (normalizedMessage.includes('rate limit')
      || normalizedMessage.includes('too many requests')
      || normalizedMessage.includes('rate exceeded'));
}

function isTemporaryNetworkError(error) {
  return [
    'ECONNABORTED',
    'ECONNRESET',
    'ECONNREFUSED',
    'EHOSTUNREACH',
    'ENETUNREACH',
    'EAI_AGAIN',
    'ENOTFOUND',
    'ETIMEDOUT',
    'UND_ERR_CONNECT_TIMEOUT',
  ].includes(getProviderCode(error))
    || ['AbortError', 'TimeoutError'].includes(error.name);
}

function shouldRetryProviderError(error, apiKey) {
  const status = getProviderStatus(error);
  if (status === 503 || [500, 502, 504].includes(status)) return true;
  if (status === 429) {
    return isRetryableRateLimit(redactProviderError(getProviderErrorMessage(error), apiKey));
  }
  return !status && isTemporaryNetworkError(error);
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function generateContentWithRetry(ai, request, apiKey) {
  for (let attempt = 0; attempt < maxProviderAttempts; attempt += 1) {
    try {
      return await ai.models.generateContent(request);
    } catch (error) {
      if (attempt === maxProviderAttempts - 1 || !shouldRetryProviderError(error, apiKey)) {
        throw error;
      }

      const delayMs = initialRetryDelayMs * (2 ** attempt);
      console.warn('Gemini temporary error; retrying request:', {
        attempt: attempt + 1,
        maxAttempts: maxProviderAttempts,
        status: getProviderStatus(error),
        code: getProviderCode(error),
        delayMs,
      });
      await wait(delayMs);
    }
  }

  throw new Error('Gemini request retry limit reached.');
}

const languageNames = {
  tk: 'Turkmen',
  en: 'English',
  ru: 'Russian',
  tr: 'Turkish',
};

function getProviderConfig() {
  const apiKey = process.env.AI_API_KEY?.trim();

  if (!apiKey) {
    console.error('Gemini configuration error: AI_API_KEY is missing.');
    throw new AIServiceError('AI hyzmaty sazlanmady. Serweriň .env sazlamasyny barlaň.');
  }

  return {
    apiKey,
    model: process.env.AI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  };
}

export function getAIServiceInfo() {
  return {
    model: process.env.AI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    configured: Boolean(process.env.AI_API_KEY?.trim()),
  };
}

export async function generateAIResponse({
  prompt,
  language = 'auto',
  history = [],
}) {
  const { apiKey, model } = getProviderConfig();
  const languageInstruction = language === 'auto'
    ? 'Determine the language of the latest user message and reply in that same language. Support Turkmen, English, Russian, and Turkish.'
    : `Reply in ${languageNames[language] || languageNames.tk}.`;
  const systemPrompt = `You are a helpful university academic assistant. ${languageInstruction} Be accurate, clear, and supportive.`;
  const contents = history.map(({ role, content }) => ({
    role: role === 'assistant' ? 'model' : 'user',
    parts: [{ text: content }],
  }));
  contents.push({ role: 'user', parts: [{ text: prompt }] });

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 60000,
        retryOptions: { attempts: 1 },
      },
    });
    const response = await generateContentWithRetry(ai, {
      model,
      contents,
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 1024,
      },
    }, apiKey);
    const reply = response.text;

    if (typeof reply !== 'string' || !reply.trim()) {
      throw new AIServiceError('AI hyzmaty boş jogap berdi.', 502);
    }

    return reply.trim();
  } catch (error) {
    if (error instanceof AIServiceError) {
      throw error;
    }

    const status = getProviderStatus(error);
    const providerMessage = redactProviderError(getProviderErrorMessage(error), apiKey);
    console.error('Gemini API request failed:', {
      model,
      status: status || null,
      code: getProviderCode(error),
      message: providerMessage,
    });

    if (status === 429 && isRetryableRateLimit(providerMessage)) {
      throw new AIServiceError('Gemini hyzmatyna soraglar köp geldi. Biraz garaşyp täzeden synanyşyň.', 503, status);
    }
    if (status === 400) {
      throw new AIServiceError('Gemini soragy kabul etmedi. Model sazlamasyny we söhbet taryhyny barlaň.', 502, status);
    }
    if (status === 401) {
      throw new AIServiceError('AI hyzmatynyň açary kabul edilmedi. Serweriň .env sazlamasyny barlaň.', 502, status);
    }
    if (status === 403) {
      throw new AIServiceError('Gemini API açaryna rugsat berilmedi. Google AI Studio açar rugsatlaryny barlaň.', 502, status);
    }
    if (status === 404) {
      throw new AIServiceError(`Gemini modeli tapylmady ýa-da elýeterli däl (${model}). AI_MODEL sazlamasyny barlaň.`, 502, status);
    }
    if (status === 429) {
      throw new AIServiceError('Gemini API üçin ulanyş kwotasy gutardy. Google AI Studio kwota sazlamasyny barlaň.', 429, status);
    }
    if (status === 503) {
      throw new AIServiceError('Gemini Flash hyzmaty häzirki wagtda ýokary isleg sebäpli jogap bermeýär. Biraz soň täzeden synanyşyň.', 503, status);
    }
    if (status === 500) {
      throw new AIServiceError('Gemini serwerinde içerki näsazlyk ýüze çykdy. Soňrak täzeden synanyşyň.', 502, status);
    }
    if (status && status >= 500) {
      throw new AIServiceError(`Gemini hyzmatynda serwer näsazlygy ýüze çykdy (HTTP ${status}). Soňrak täzeden synanyşyň.`, 502, status);
    }
    if (isTemporaryNetworkError(error) || error.code === 'ECONNABORTED') {
      throw new AIServiceError('AI jogaby gijä galdy. Täzeden synanyşyň.', 504);
    }
    if (error.code) {
      throw new AIServiceError('Gemini serwerine birikmek bolmady. Internet we serwer baglanyşygyny barlaň.', 502);
    }

    throw new AIServiceError('AI hyzmatyna häzir birikmek bolmady. Serweri we AI sazlamalaryny barlaň.', 502, status);
  }
}
