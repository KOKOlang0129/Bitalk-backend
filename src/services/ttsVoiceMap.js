/**
 * Female-voice unification map for Google Cloud Text-to-Speech (REQ-T-01).
 * Used by the Week 3 TTS migration (REQ-Z-01) which moves TTS from
 * browser-side AWS Polly to a backend-proxied Google Cloud TTS endpoint.
 *
 * speakingRate default per REQ-T-02 (final tuning in Week 4).
 */

const DEFAULT_SPEAKING_RATE = 0.95;

const VOICE_MAP = {
  ja: { languageCode: 'ja-JP', name: 'ja-JP-Wavenet-A', ssmlGender: 'FEMALE' },
  en: { languageCode: 'en-US', name: 'en-US-Wavenet-F', ssmlGender: 'FEMALE' },
  ko: { languageCode: 'ko-KR', name: 'ko-KR-Wavenet-A', ssmlGender: 'FEMALE' },
  'zh-CN': { languageCode: 'cmn-CN', name: 'cmn-CN-Wavenet-A', ssmlGender: 'FEMALE' },
  'zh-TW': { languageCode: 'cmn-TW', name: 'cmn-TW-Wavenet-A', ssmlGender: 'FEMALE' },
  fr: { languageCode: 'fr-FR', name: 'fr-FR-Wavenet-C', ssmlGender: 'FEMALE' },
  de: { languageCode: 'de-DE', name: 'de-DE-Wavenet-F', ssmlGender: 'FEMALE' },
  it: { languageCode: 'it-IT', name: 'it-IT-Wavenet-A', ssmlGender: 'FEMALE' },
  es: { languageCode: 'es-ES', name: 'es-ES-Wavenet-C', ssmlGender: 'FEMALE' },
  ru: { languageCode: 'ru-RU', name: 'ru-RU-Wavenet-A', ssmlGender: 'FEMALE' },
  th: { languageCode: 'th-TH', name: 'th-TH-Neural2-C', ssmlGender: 'FEMALE' },
  vi: { languageCode: 'vi-VN', name: 'vi-VN-Wavenet-A', ssmlGender: 'FEMALE' },
  af: { languageCode: 'af-ZA', name: 'af-ZA-Standard-A', ssmlGender: 'FEMALE' },
};

function resolveVoice(langCode) {
  if (!langCode) return VOICE_MAP.en;
  return VOICE_MAP[langCode] || VOICE_MAP[langCode.split('-')[0]] || VOICE_MAP.en;
}

function buildSynthesizeRequest(text, langCode, opts = {}) {
  const voice = resolveVoice(langCode);
  return {
    input: { text },
    voice: {
      languageCode: voice.languageCode,
      name: voice.name,
      ssmlGender: voice.ssmlGender,
    },
    audioConfig: {
      audioEncoding: opts.audioEncoding || 'MP3',
      speakingRate: opts.speakingRate || DEFAULT_SPEAKING_RATE,
      pitch: opts.pitch || 0.0,
    },
  };
}

module.exports = { VOICE_MAP, resolveVoice, buildSynthesizeRequest, DEFAULT_SPEAKING_RATE };
