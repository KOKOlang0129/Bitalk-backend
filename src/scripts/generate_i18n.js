// E-2: auto-translate existing English UI keys to 10+ languages via Gemini.
//
// Reads /c/bsrc/chat-frontend/src/language/index.js, extracts the en
// translation block, batch-translates each value, and writes a new
// language/index.js with all target locales.

require('dotenv').config({ path: 'C:/bsrc/backend/.env' });
const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const I18N_PATH = 'C:/bsrc/chat-frontend/src/language/index.js';
const OUTPUT_PATH = 'C:/bsrc/chat-frontend/src/language/index.js';
const BACKUP_PATH = 'C:/bsrc/chat-frontend/src/language/index.original.js';

// IETF tags matching backend TTS / Speech support. ja and en already exist.
const TARGET_LANGS = {
  ko: { name: 'Korean', code: 'ko' },
  'zh-CN': { name: 'Simplified Chinese', code: 'zh-CN' },
  'zh-TW': { name: 'Traditional Chinese', code: 'zh-TW' },
  th: { name: 'Thai', code: 'th' },
  vi: { name: 'Vietnamese', code: 'vi' },
  fr: { name: 'French', code: 'fr' },
  de: { name: 'German', code: 'de' },
  it: { name: 'Italian', code: 'it' },
  es: { name: 'Spanish', code: 'es' },
  pt: { name: 'Portuguese', code: 'pt' },
  ru: { name: 'Russian', code: 'ru' },
};

function extractBlock(src, code) {
  // Match "  en: {" or "  ja: {" then capture until the matching close "    },"
  const re = new RegExp(`  ${code}: \\{\\s*translation: \\{([\\s\\S]*?)\\n    \\},?\\s*\\n  \\},?`);
  const m = src.match(re);
  if (!m) return null;
  const pairs = [];
  for (const line of m[1].split('\n')) {
    const km = line.match(/^\s*([a-zA-Z0-9_]+):\s*"((?:[^"\\]|\\.)*)"/);
    if (km) pairs.push([km[1], km[2].replace(/\\"/g, '"')]);
  }
  return pairs;
}

function extractEnPairs(src) {
  const pairs = extractBlock(src, 'en');
  if (!pairs) throw new Error('en block not found');
  return pairs;
}

function extractJaPairs(src) {
  return extractBlock(src, 'ja') || [];
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function translateBatch(ai, langName, enPairs) {
  const obj = Object.fromEntries(enPairs);
  const prompt = `Translate the following JSON object's VALUES from English to ${langName}.
Keep the keys exactly the same. Keep punctuation that affects layout (..., :, ?, !) consistent with the target language conventions.
For technical UI strings, use the conventional ${langName} term used in mainstream messaging apps.
Output ONLY the translated JSON object, no markdown fences, no commentary.

Input:
${JSON.stringify(obj, null, 2)}`;

  let lastErr;
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-2.5-flash-lite',
        contents: prompt,
        config: { temperature: 0.2 },
      });
      let txt = res.text || '';
      txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      return JSON.parse(txt);
    } catch (e) {
      lastErr = e;
      const transient = e?.status === 503 || e?.status === 429 || /UNAVAILABLE|overload/i.test(e?.message || '');
      if (!transient) throw e;
      const backoff = Math.min(60000, 2000 * Math.pow(2, attempt - 1));
      process.stdout.write(`(retry ${attempt} after ${backoff}ms) `);
      await sleep(backoff);
    }
  }
  throw lastErr;
}

function formatBlock(code, pairs) {
  const lines = pairs.map(([k, v]) => `      ${k}: "${v.replace(/"/g, '\\"').replace(/\n/g, '\\n')}",`);
  return `  ${code}: {\n    translation: {\n${lines.join('\n')}\n    }\n  },`;
}

(async () => {
  console.log('Loading i18n source...');
  const src = fs.readFileSync(I18N_PATH, 'utf8');
  const enPairs = extractEnPairs(src);
  const jaPairs = extractJaPairs(src);
  console.log('  en keys:', enPairs.length);
  console.log('  ja keys:', jaPairs.length);

  if (!fs.existsSync(BACKUP_PATH)) {
    fs.copyFileSync(I18N_PATH, BACKUP_PATH);
    console.log('  backup written:', BACKUP_PATH);
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const allBlocks = {};
  allBlocks.en = formatBlock('en', enPairs);
  allBlocks.ja = formatBlock('ja', jaPairs.length ? jaPairs : enPairs);

  for (const [code, { name }] of Object.entries(TARGET_LANGS)) {
    process.stdout.write(`Translating to ${name} (${code})... `);
    const translated = await translateBatch(ai, name, enPairs);
    const pairs = enPairs.map(([k]) => [k, translated[k] || k]);
    allBlocks[code] = formatBlock(code, pairs);
    console.log(`done (${pairs.length} keys)`);
  }

  // Compose final file.
  const order = ['en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'vi', 'fr', 'de', 'it', 'es', 'pt', 'ru'];
  const blocks = order.filter(c => allBlocks[c]).map(c => allBlocks[c]).join('\n');
  // For zh-CN / zh-TW the key has a hyphen; needs quoting.
  const blocksQuoted = blocks.replace(/^  (zh-[A-Z]{2}):/gm, '  "$1":');

  const out = `import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// REQ-E-02: multilingual UI extension. Auto-generated translations via
// Gemini 2.5 Flash-Lite for ko / zh-CN / zh-TW / th / vi / fr / de / it /
// es / pt / ru. Edit src/scripts/generate_i18n.js to regenerate.
const resources = {
${blocksQuoted}
};

const lang = localStorage.getItem("lang") || "ja";

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: lang,
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });

export default i18n;
`;

  fs.writeFileSync(OUTPUT_PATH, out, 'utf8');
  console.log('Wrote', OUTPUT_PATH);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
