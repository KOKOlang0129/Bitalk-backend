require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { translateText } = require('../../services/translate.service.gemini');
const { GoogleGenAI } = require('@google/genai');

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
const _ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

// Latency fix: translate up to N items in ONE Gemini call by sending a
// JSON array prompt. Cuts the per-message Promise.all into a single
// API round-trip. Falls back to per-item translateText() on failure.
async function translateBatchJson(items, targetLanguage, sourceLanguage) {
  if (!_ai) throw new Error('Gemini not initialized');
  const prompt = `Translate each string in the JSON array below from ${sourceLanguage || 'auto-detected'} to ${targetLanguage}.
Preserve numbers, proper nouns, punctuation, emoji. Remove conversational fillers (uh/um/えーと/あのー/어/그/那个).
Output ONLY a JSON array of translated strings IN THE SAME ORDER, no markdown fences, no commentary.

Input:
${JSON.stringify(items)}`;
  const res = await _ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { temperature: 0.2, maxOutputTokens: 4096 },
  });
  let txt = (res.text || '').trim();
  txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const out = JSON.parse(txt);
  if (!Array.isArray(out) || out.length !== items.length) {
    throw new Error('Batch response shape mismatch');
  }
  return out.map((s, i) => (typeof s === 'string' ? s : items[i]));
}

const translateListValidation = Joi.object({
  sourceLanguage: Joi.string().trim().optional().messages({
    'string.base': 'Source language must be a string',
  }),
  targetLanguage: Joi.string().trim().required().messages({
    'string.base': 'Target language must be a string',
    'any.required': 'Target language is required',
  }),
  contentList: Joi.array()
    .items(
      Joi.string().required().trim().allow('').messages({
        'string.base': 'Content must be a string',
        'any.required': 'Content is required',
      })
    )
    .min(1)
    .max(100) // ✅ API 過負荷を避けるため最大 100 件に制限
    .messages({
      'array.min': 'Content list must contain at least one item.',
      'array.max': 'Cannot translate more than 100 items at once.',
    }),
});

// ✅ 内容リストを翻訳する関数
const translateList = async (req, res) => {
  console.log('[translateList] Start processing request.');

  try {
    const { contentList, sourceLanguage, targetLanguage } = req.body;

    console.log(`[translateList] Translating ${contentList.length} items via Gemini...`);

    // Separate empty entries from real items; only translate non-empty.
    const nonEmpty = [];
    const idxMap = [];
    contentList.forEach((c, i) => {
      if (c && c.trim()) {
        idxMap.push(i);
        nonEmpty.push(c);
      }
    });

    let translatedArray = contentList.map(() => '');
    if (nonEmpty.length > 0) {
      let results = null;
      // Try single-call batch first (much faster than N parallel calls).
      try {
        results = await translateBatchJson(nonEmpty, targetLanguage, sourceLanguage);
      } catch (e) {
        console.warn('[translateList] batch failed, falling back per-item:', e.message);
        results = await Promise.all(
          nonEmpty.map((c) =>
            translateText(c, targetLanguage, sourceLanguage).catch(() => '')
          )
        );
      }
      idxMap.forEach((origIdx, i) => {
        translatedArray[origIdx] = results[i] || '';
      });
    }

    console.log('[translateList] Translation completed successfully.');
    res.send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: { items: translatedArray },
    });
  } catch (error) {
    console.error('[translateList] Error:', error.message || error);

    // ✅ Google Translate API のエラー処理
    if (error.code === 'BAD_REQUEST') {
      return res.status(StatusCodes.BAD_REQUEST).send({
        status: StatusCodes.BAD_REQUEST,
        message: 'Google Translate API error: ' + error.message,
      });
    }

    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = {
  translateListValidation,
  translateList,
};
