require('dotenv').config();
const path = require('path');

module.exports = {
  AWS: {
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
    AWS_REGION: process.env.AWS_REGION,
  },
  OPEN_AI_WHISPER: {
    OPEN_API_WHISPER_API_KEY: process.env.OPEN_API_WHISPER_API_KEY,
  },
  GOOGLE_CLOUD: {
    // Prefer GOOGLE_APPLICATION_CREDENTIALS env var (set in .env), fall back
    // to the legacy speech-service-account.json next to the backend folder.
    KEY_FILE_PATH:
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      path.resolve(__dirname, '../../speech-service-account.json'),
  },
};
