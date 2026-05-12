require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { synthesize } = require("../services/googleCloudTextToSpeech.service");

const cases = [
  { text: "こんにちは、明日の集合は午前9時です。", lang: "ja" },
  { text: "Hello, the meeting point is at the silver bell.", lang: "en" },
  { text: "안녕하세요, 잘 오셨습니다.", lang: "ko" },
  { text: "你好，欢迎来到日本。", lang: "zh-CN" },
];

const outDir = path.join(__dirname, "..", "..", "tts-samples");
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

(async () => {
  for (const c of cases) {
    process.stdout.write(`[${c.lang}] "${c.text.slice(0, 30)}..."\n`);
    try {
      const t0 = Date.now();
      const { audioBase64, voiceName, mimeType } = await synthesize(c.text, c.lang);
      const ms = Date.now() - t0;
      const file = path.join(outDir, `sample_${c.lang}.mp3`);
      fs.writeFileSync(file, Buffer.from(audioBase64, "base64"));
      process.stdout.write(`  voice=${voiceName} mime=${mimeType} bytes=${audioBase64.length} time=${ms}ms\n`);
      process.stdout.write(`  saved: ${file}\n`);
    } catch (e) {
      process.stdout.write(`  ERR: ${e.message}\n`);
    }
  }
})();
