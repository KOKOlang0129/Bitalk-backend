/**
 * Homophone seed dictionary used to gate the β context-aware translation mode
 * (REQ-A-02). Only when an utterance is short AND matches a known homophone
 * stem do we attach recent conversation context to the Gemini call. This keeps
 * token cost low while disambiguating the cases that matter most.
 *
 * Extend this list as production telemetry surfaces real ambiguities.
 */

// Each entry: stem text (lowercased / normalized) -> short note for ops review.
// Phase 1.7 expansion: focused on Japanese business / daily-life homophones
// that frequently confuse single-shot translators.
const HOMOPHONES = {
  ja: {
    // Core ambiguous nouns
    'はし': '橋 / 箸 / 端',
    'かみ': '紙 / 髪 / 神',
    'あめ': '雨 / 飴',
    'くも': '雲 / 蜘蛛',
    'はな': '花 / 鼻',
    'いし': '石 / 意志 / 医師',
    'まち': '町 / 街 / 待ち',
    'やま': '山 / 病 / 邪魔',
    // Business / generic kango
    'きかい': '機械 / 機会',
    'こうえん': '公園 / 講演 / 公演 / 後援',
    'せいか': '成果 / 製菓 / 聖歌 / 青果',
    'しゅうしょく': '就職 / 修飾',
    'たいしょう': '対象 / 対称 / 大将 / 大正',
    'いじょう': '以上 / 異常 / 異状',
    'かいけん': '会見 / 改憲',
    'かてい': '家庭 / 過程 / 仮定 / 課程',
    'こうせい': '構成 / 公正 / 厚生 / 校正',
    'しんこう': '進行 / 信仰 / 振興 / 親交',
    'しょうかい': '紹介 / 照会 / 商会',
    'けんとう': '検討 / 健闘 / 見当',
    // Education / civic
    'しりつ': '私立 / 市立',
    'かがく': '化学 / 科学',
    'こうとう': '高等 / 口頭',
    // Workplace / time / location
    'いどう': '移動 / 異動',
    'しじ': '指示 / 支持 / 私事 / 師事',
    'たいか': '対価 / 大家 / 退化',
    'ようけん': '用件 / 要件',
    // Disaster / safety
    'ひなん': '避難 / 非難',
    'たいおう': '対応 / 退欧',
  },
  en: {
    'bank': 'river bank / financial bank',
    'bat': 'animal / sports bat',
    'bow': 'archery / greeting / ribbon',
    'lead': 'metal / to guide',
    'tear': 'rip / cry',
    'wind': 'breeze / to coil',
    'bass': 'fish / low frequency',
    'minute': 'time unit / very small',
    'object': 'thing / to oppose',
    'present': 'gift / current / to introduce',
    'record': 'log / vinyl / to log',
    'subject': 'topic / citizen / to subject',
  },
  ko: {
    '배': '배 (boat / pear / belly)',
    '눈': '눈 (eye / snow)',
    '말': '말 (horse / speech)',
    '차': '차 (car / tea / order)',
    '밤': '밤 (night / chestnut)',
    '병': '병 (illness / bottle)',
  },
  zh: {
    '行': 'háng / xíng (row / to walk)',
    '长': 'cháng / zhǎng (long / elder)',
    '重': 'zhòng / chóng (heavy / again)',
    '为': 'wéi / wèi (to be / for)',
    '会': 'huì / kuài (meeting / accounting)',
  },
};

const SHORT_THRESHOLD_CHARS = 8;
const SHORT_THRESHOLD_WORDS = 3;

function langKeyOf(code) {
  if (!code) return null;
  const lc = code.toLowerCase();
  if (lc.startsWith('ja')) return 'ja';
  if (lc.startsWith('en')) return 'en';
  if (lc.startsWith('ko')) return 'ko';
  if (lc.startsWith('zh') || lc === 'cmn-cn' || lc === 'cmn-tw') return 'zh';
  return null;
}

/**
 * Decide whether to attach context to a Gemini call.
 * @param {string} text - source text
 * @param {string} sourceLanguage - e.g. 'ja', 'en', 'ko', 'zh-CN'
 * @returns {boolean}
 */
function shouldUseContext(text, sourceLanguage) {
  if (!text) return false;
  const t = text.trim();
  if (!t) return false;

  const charsOk = t.length <= SHORT_THRESHOLD_CHARS;
  const wordsOk = t.split(/\s+/).length <= SHORT_THRESHOLD_WORDS;
  if (!charsOk && !wordsOk) return false;

  const lang = langKeyOf(sourceLanguage);
  if (!lang) return charsOk; // unknown lang: short-only heuristic

  const dict = HOMOPHONES[lang];
  if (!dict) return false;

  const lower = t.toLowerCase();
  for (const stem of Object.keys(dict)) {
    if (lower.includes(stem.toLowerCase())) return true;
  }
  return false;
}

module.exports = { HOMOPHONES, shouldUseContext };
