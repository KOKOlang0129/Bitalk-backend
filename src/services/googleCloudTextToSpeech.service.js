// REQ-T-01: Google Cloud Text-to-Speech replacement for AWS Polly.
//
// Drop-in backend service. Returns audio as base64-encoded MP3 so the chat
// frontend can play it via <audio src="data:audio/mp3;base64,..."/> without
// any AWS credential leakage to the browser (Week 2 security finding).
//
// speakingRate defaults to 0.95 per REQ-T-02 and is overridable per call.
// Voice mapping (female across all locales) lives in ./ttsVoiceMap.js.

const textToSpeech = require("@google-cloud/text-to-speech");
const { LRUCache } = require("lru-cache");
const serviceConfig = require("../config/service.config");
const { resolveVoice } = require("./ttsVoiceMap");

const DEFAULT_SPEAKING_RATE = parseFloat(process.env.TTS_SPEAKING_RATE || "0.95");

// Phase 1.2: in-memory LRU for TTS responses. Same text+voice+rate → same MP3,
// so caching wipes out billing on common phrases (greetings, formula sentences).
// 500 entries; no TTL (process restart resets the cache).
const ttsCache = new LRUCache({ max: 500 });

let client;
function getClient() {
  if (!client) {
    client = new textToSpeech.TextToSpeechClient({
      keyFilename: serviceConfig.GOOGLE_CLOUD.KEY_FILE_PATH,
    });
  }
  return client;
}

/**
 * Synthesize speech from text using Google Cloud TTS.
 * @param {string} text
 * @param {string} languageCode  e.g. 'ja', 'en', 'zh-CN'
 * @param {object} [opts]
 * @param {number} [opts.speakingRate=0.95]
 * @returns {Promise<{ audioBase64: string, mimeType: string, voiceName: string }>}
 */
async function synthesize(text, languageCode, opts = {}) {
  if (!text || !text.trim()) throw new Error("synthesize: empty text");
  const voice = resolveVoice(languageCode);
  const speakingRate = opts.speakingRate ?? DEFAULT_SPEAKING_RATE;

  // Phase 1.2: cache lookup before hitting the API.
  const cacheKey = `${voice.name}::${speakingRate}::${text}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    console.log(`[tts] cache hit: ${voice.name} (${text.length} chars)`);
    return { ...cached, cacheHit: true };
  }

  const request = {
    input: { text },
    voice: {
      languageCode: voice.languageCode,
      name: voice.name,
      ssmlGender: voice.ssmlGender,
    },
    audioConfig: {
      audioEncoding: "MP3",
      speakingRate,
    },
  };

  const [response] = await getClient().synthesizeSpeech(request);
  const audioBase64 = Buffer.from(response.audioContent, "binary").toString("base64");
  const result = { audioBase64, mimeType: "audio/mp3", voiceName: voice.name };
  ttsCache.set(cacheKey, result);
  console.log(`[tts] cache miss: ${voice.name} (${text.length} chars)`);
  return { ...result, cacheHit: false };
}

module.exports = { synthesize };
