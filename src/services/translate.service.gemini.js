/**
 * Gemini-backed translation service (Week 2 / REQ-A-01, A-02, A-03)
 *
 * Drop-in replacement for translate.service.js. Same exported signature:
 *   translateText(text, targetLanguage, sourceLanguage) -> Promise<string>
 *
 * Adds:
 *  - Filler removal (REQ-A-03) via prompt instructions for ja/en/ko/zh.
 *  - Optional context-aware mode for homophone disambiguation (REQ-A-02 β).
 *    Pass an array of recent messages as the 4th argument to enable.
 *  - Tone preservation (敬語/カジュアル) and short-utterance completion (REQ-A-01).
 *
 * Model: gemini-2.5-flash-lite (low latency, cost-efficient).
 */

const { GoogleGenAI } = require('@google/genai');
const { shouldUseContext } = require('./homophoneDict');
const { pickGlossary } = require('./industryTerms');

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn('[translate.gemini] GEMINI_API_KEY is not set; calls will fail.');
}

const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Latency fix: LRU-style cache keyed by (text, source, target). Same
// utterance translated within 10 minutes hits the cache instead of Gemini.
const TRANSLATE_CACHE_MAX = 500;
const TRANSLATE_CACHE_TTL_MS = 10 * 60 * 1000;
const translateCache = new Map();
function cacheGet(key) {
  const v = translateCache.get(key);
  if (!v) return null;
  if (Date.now() - v.ts > TRANSLATE_CACHE_TTL_MS) {
    translateCache.delete(key);
    return null;
  }
  // touch (LRU)
  translateCache.delete(key);
  translateCache.set(key, v);
  return v.value;
}
function cacheSet(key, value) {
  if (translateCache.size >= TRANSLATE_CACHE_MAX) {
    const first = translateCache.keys().next().value;
    translateCache.delete(first);
  }
  translateCache.set(key, { ts: Date.now(), value });
}

const LANG_NAME = {
  ja: '日本語', en: 'English', ko: '한국어',
  'zh-CN': '简体中文', 'zh-TW': '繁體中文',
  fr: 'Français', de: 'Deutsch', it: 'Italiano',
  es: 'Español', ru: 'Русский', th: 'ไทย', vi: 'Tiếng Việt',
  af: 'Afrikaans',
};

function nameOf(code) {
  if (!code) return 'auto-detected source language';
  return LANG_NAME[code] || LANG_NAME[code.split('-')[0]] || code;
}

const FILLER_INSTRUCTIONS = `
Remove conversational fillers from the output, including but not limited to:
- Japanese: えーと, あのー, うーんと, そのー, まあ, なんか
- English: um, uh, well, you know, like, I mean
- Korean: 어, 음, 그, 저
- Chinese: 那个, 嗯, 这个
Preserve all substantive content. Do not summarize or paraphrase.
`.trim();

const STYLE_INSTRUCTIONS = `
Tone preservation rules (REQ-A-01):
- If the Japanese source uses 敬語 (です・ます形, ご〜, お〜, 致します, 申し上げます…),
  produce a polite/formal rendering in the target language (e.g. English: "Thank
  you very much for…", "Could you kindly…"). Avoid contractions in this case.
- If the source is plain/casual (だ・である / ねぇ / じゃん / sup / yo / 哥 / 형),
  use casual phrasing in the target language ("yeah", "thanks", "やあ", "고마워").
- Korean honorific levels (합니다체 / 해요체 / 해체) and Chinese 您/你 also map
  through this rule.
- For very short or incomplete utterances, render a natural translation; do not
  invent meaning that is not in the source.
- Numbers, dates, place names, proper nouns: keep as-is unless the target script
  conventionally rewrites them.
`.trim();

function buildPrompt(text, targetLanguage, sourceLanguage, contextMessages, glossary) {
  const tgt = nameOf(targetLanguage);
  const src = nameOf(sourceLanguage);

  const ctxBlock = (contextMessages && contextMessages.length)
    ? `\n\nRecent conversation context (most recent last), to disambiguate homophones, references, and discourse continuity:\n${contextMessages.map((m, i) => `${i + 1}. ${m}`).join('\n')}`
    : '';

  const glossaryBlock = (glossary && glossary.length)
    ? `\n\nDomain glossary (use these renderings exactly when the source term appears):\n${glossary.map((g) => `- ${g}`).join('\n')}`
    : '';

  return `You are a high-fidelity translator for a real-time multilingual chat product.

Translate the SOURCE text into ${tgt}.
${sourceLanguage ? `Source language is ${src}.` : 'Source language is auto-detected.'}

ALWAYS produce output in ${tgt}, even if the source is already in another script. Never echo the source verbatim. If the source and target are the same language, this function will not be called — assume they differ.

${FILLER_INSTRUCTIONS}

${STYLE_INSTRUCTIONS}

Output ONLY the translated text. No quotes, no preamble, no explanation, no language labels, no romanization unless it is the conventional script for the target language.${glossaryBlock}${ctxBlock}

SOURCE:
${text}`;
}

/**
 * @param {string} text
 * @param {string} targetLanguage  e.g. 'ja', 'en', 'zh-CN'
 * @param {string} [sourceLanguage]
 * @param {string[]} [contextMessages]  Optional recent messages for β context mode
 * @returns {Promise<string>}
 */
async function translateText(text, targetLanguage, sourceLanguage, contextMessages) {
  if (!ai) throw new Error('Gemini client not initialized (GEMINI_API_KEY missing).');
  if (!text || !text.trim()) return '';

  if (sourceLanguage && targetLanguage &&
      sourceLanguage.toLowerCase() === targetLanguage.toLowerCase()) {
    return text;
  }

  // Cache hit shortcut.
  const cacheKey = `${sourceLanguage || 'auto'}|${targetLanguage}|${text}`;
  const cached = cacheGet(cacheKey);
  if (cached !== null) return cached;

  // REQ-A-02 (β): only attach context when the utterance is short AND matches
  // a known homophone stem. Saves tokens on the common case.
  const ctx = (contextMessages && contextMessages.length && shouldUseContext(text, sourceLanguage))
    ? contextMessages
    : undefined;

  // REQ-A-01: lookup industry terms inline as a glossary hint.
  const glossary = pickGlossary(text, sourceLanguage, targetLanguage);

  const prompt = buildPrompt(text, targetLanguage, sourceLanguage, ctx, glossary);

  const MAX_ATTEMPTS = 3;
  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          temperature: 0.2,
          maxOutputTokens: 1024,
        },
      });
      const out = (response.text || '').trim();
      cacheSet(cacheKey, out);
      return out;
    } catch (error) {
      lastErr = error;
      const msg = error?.message || String(error);
      const retryable = /429|RESOURCE_EXHAUSTED|UNAVAILABLE|503|500|ETIMEDOUT|ECONNRESET/i.test(msg);
      if (!retryable || attempt === MAX_ATTEMPTS) break;
      const m = msg.match(/retry[ -]?(?:after|delay|in)?[^0-9]*(\d+(?:\.\d+)?)\s*s/i);
      const serverHint = m ? Math.ceil(parseFloat(m[1]) * 1000) : 0;
      const backoff = Math.max(serverHint, 600 * Math.pow(2, attempt - 1));
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
  console.error('[translate.gemini] error:', lastErr?.message || lastErr);
  throw new Error('Unable to translate text.');
}

/**
 * Latency-fix variant: translate the same source text into MULTIPLE target
 * languages in a SINGLE Gemini call. Cuts API round-trips from N to 1.
 * Per-language results land in the same LRU cache used by translateText().
 *
 * @param {string} text
 * @param {string|null} sourceLanguage
 * @param {string[]} targetLanguages — non-empty array of target lang codes
 * @returns {Promise<Record<string,string>>} map of targetLang → translation
 */
async function translateToMultiple(text, sourceLanguage, targetLanguages) {
  if (!ai) throw new Error('Gemini client not initialized.');
  if (!text || !text.trim()) return Object.fromEntries(targetLanguages.map((l) => [l, '']));
  if (!Array.isArray(targetLanguages) || targetLanguages.length === 0) return {};

  // Filter out targets that are same as source — no API call needed.
  const result = {};
  const todo = [];
  for (const t of targetLanguages) {
    if (sourceLanguage && t && sourceLanguage.toLowerCase() === t.toLowerCase()) {
      result[t] = text;
      continue;
    }
    // Cache hit shortcut.
    const cacheKey = `${sourceLanguage || 'auto'}|${t}|${text}`;
    const cached = cacheGet(cacheKey);
    if (cached !== null) {
      result[t] = cached;
      continue;
    }
    todo.push(t);
  }
  if (todo.length === 0) return result;
  if (todo.length === 1) {
    // Single target — use the existing translateText path (already cached).
    result[todo[0]] = await translateText(text, todo[0], sourceLanguage);
    return result;
  }

  // ≥2 targets: combined JSON call.
  const glossary = pickGlossary(text, sourceLanguage, todo[0]);
  const srcName = nameOf(sourceLanguage);
  const tgtList = todo.map((t) => `- ${t}: ${nameOf(t)}`).join('\n');
  const glossaryBlock = (glossary && glossary.length)
    ? `\n\nDomain glossary (use these renderings exactly when the source term appears):\n${glossary.map((g) => `- ${g}`).join('\n')}`
    : '';

  const prompt = `You are a high-fidelity translator for a real-time multilingual chat product.
Translate the following SOURCE text into EACH of the listed target languages.

Source language: ${srcName}
Target languages:
${tgtList}

${FILLER_INSTRUCTIONS}

${STYLE_INSTRUCTIONS}
${glossaryBlock}

Return ONLY a strict JSON object whose KEYS are the target language codes
listed above and whose VALUES are the translated strings. No markdown
fences, no commentary. Example shape: {"ja":"…","en":"…"}

Source text:
${text}`;

  const MAX_ATTEMPTS = 3;
  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: { temperature: 0.2, maxOutputTokens: 1024 },
      });
      let txt = (res.text || '').trim();
      txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(txt);
      for (const t of todo) {
        const v = parsed[t] || parsed[t.toLowerCase()] || '';
        result[t] = v || text;
        cacheSet(`${sourceLanguage || 'auto'}|${t}|${text}`, result[t]);
      }
      return result;
    } catch (error) {
      lastErr = error;
      const msg = error?.message || String(error);
      const retryable = /429|RESOURCE_EXHAUSTED|UNAVAILABLE|503|500|ETIMEDOUT|ECONNRESET/i.test(msg);
      if (!retryable || attempt === MAX_ATTEMPTS) break;
      const backoff = 600 * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
  console.error('[translate.gemini] multi error:', lastErr?.message || lastErr);
  // On failure, fall back to per-language calls in parallel so we at least
  // return something useful.
  const arr = await Promise.all(
    todo.map((t) => translateText(text, t, sourceLanguage).catch(() => text))
  );
  todo.forEach((t, i) => (result[t] = arr[i]));
  return result;
}

module.exports = { translateText, translateToMultiple };
