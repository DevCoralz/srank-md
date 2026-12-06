import { config } from '../config/index.js';
import { logger } from '../core/logger.js';

const SYSTEM_PROMPT =
  'You are a concise personal assistant inside a chat app. Answer in plain text, no markdown tables, keep replies under 1200 characters unless the user asks for detail.';

export async function askAI(prompt, { sessionId } = {}) {
  if (!config.ai.apiKey) {
    return { ok: false, error: 'AI is not configured yet. Add OPENAI_API_KEY to .env and restart.' };
  }

  try {
    const response = await fetch(`${config.ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify({
        model: config.ai.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        max_tokens: 700,
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(45_000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      logger.error(`AI request failed (${response.status})`, detail.slice(0, 200), sessionId || 'AI');
      return { ok: false, error: `The AI provider returned HTTP ${response.status}.` };
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) return { ok: false, error: 'The AI provider sent an empty reply.' };
    return { ok: true, text };
  } catch (error) {
    logger.error('AI request errored', error, sessionId || 'AI');
    return { ok: false, error: 'Could not reach the AI provider.' };
  }
}
