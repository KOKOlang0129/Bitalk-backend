const serviceConfig = require('../config/service.config');
const fs = require('fs');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');
// Pin fluent-ffmpeg to the bundled static binary so STT works regardless of
// whether ffmpeg is on the system PATH (Windows VPS, fresh containers, etc.).
if (ffmpegStatic) ffmpeg.setFfmpegPath(ffmpegStatic);
const { Readable } = require('stream');
const { UPLOAD_BASE_FOLDER, UPLOAD_FOLDERS } = require('../utils/constants');
const speech = require('@google-cloud/speech');
const speechClient = new speech.SpeechClient({
  keyFilename: serviceConfig.GOOGLE_CLOUD.KEY_FILE_PATH,
});

// ✅ Convert buffer (mp3/webm/ogg) → wav (LINEAR16, 16kHz, mono)
function convertToLinear16(inputBuffer, outputPath) {
  return new Promise((resolve, reject) => {
    const stream = new Readable();
    stream.push(inputBuffer);
    stream.push(null);

    ffmpeg(stream)
      .audioFrequency(16000)
      .audioChannels(1)
      .format('wav')
      .on('end', () => {
        const resultBuffer = fs.readFileSync(outputPath);
        fs.unlinkSync(outputPath); // cleanup
        resolve(resultBuffer);
      })
      .on('error', (err) => reject(err))
      .save(outputPath);
  });
}

async function googelClouldTranscribeAudio(audioBuffer, languageCode = 'vi-VN') {
  try {
    if (!audioBuffer) {
      throw new Error('Invalid audio data.');
    }

    const uploadFolder = `${UPLOAD_BASE_FOLDER}/${UPLOAD_FOLDERS.AUDIO_INPUT}`;
    if (!fs.existsSync(uploadFolder)) {
      fs.mkdirSync(uploadFolder, { recursive: true });
    }

    // 変換用の一時ファイル
    const rawTempFile = path.join(uploadFolder, `${Date.now()}-raw.webm`);
    const convertedTempFile = path.join(uploadFolder, `${Date.now()}-converted.wav`);

    // 変換用に元のバッファ (webm/mp3/...) を書き出す
    fs.writeFileSync(rawTempFile, audioBuffer);

    // 標準的な WAV へ変換
    const wavBuffer = await convertToLinear16(audioBuffer, convertedTempFile);

    // Google へ送信するため base64 へ変換
    const audioBytes = wavBuffer.toString('base64');

    const audio = {
      content: audioBytes,
    };

    const config = {
      encoding: 'LINEAR16',
      sampleRateHertz: 16000,
      languageCode,
      enableAutomaticPunctuation: true,
    };

    const request = {
      audio,
      config,
    };

    console.log('📞 Calling Google Speech-to-Text API...');
    const [response] = await speechClient.recognize(request);

    // Cleanup
    fs.unlinkSync(rawTempFile);

    const transcription = response.results
      .map((result) => result.alternatives[0].transcript)
      .join('\n');

    console.log('✅ Audio-to-text transcription completed.', transcription);
    return transcription;
  } catch (error) {
    console.error('❌ Speech-to-Text error:', error);
    throw new Error('Unable to convert audio to text');
  }
}

module.exports = { googelClouldTranscribeAudio };
