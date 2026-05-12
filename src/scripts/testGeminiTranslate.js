require('dotenv').config();
const { translateText } = require('../services/translate.service.gemini');

const cases = [
  { text: 'こんにちは、今日はお元気ですか？', tgt: 'en', src: 'ja', label: 'ja->en formal' },
  { text: 'えーと、あのー、明日のミーティングは何時からですか？', tgt: 'en', src: 'ja', label: 'ja->en (filler removal)' },
  { text: 'Um, well, I think the deadline is next Friday.', tgt: 'ja', src: 'en', label: 'en->ja (filler removal)' },
  { text: '안녕하세요, 만나서 반갑습니다.', tgt: 'ja', src: 'ko', label: 'ko->ja (regression)' },
  { text: '어, 음, 내일 회의는 몇 시예요?', tgt: 'en', src: 'ko', label: 'ko->en (filler removal)' },
  { text: '안녕하세요', tgt: 'zh-CN', src: 'ko', label: 'ko->zh-CN' },
  { text: '今天天气真好。', tgt: 'ja', src: 'zh-CN', label: 'zh->ja' },
  { text: '那个，明天的会议什么时候开始？', tgt: 'en', src: 'zh-CN', label: 'zh->en (filler removal)' },
  { text: 'はし', tgt: 'en', src: 'ja', label: 'short ambiguous (no context)' },
  {
    text: 'はし',
    tgt: 'en', src: 'ja',
    context: ['川の上にかかっています', '渡って向こう岸に行きます'],
    label: 'short ambiguous (β: bridge context)',
  },
  {
    text: 'はし',
    tgt: 'en', src: 'ja',
    context: ['お箸の使い方を教えてください', '日本料理が大好きです'],
    label: 'short ambiguous (β: chopsticks context)',
  },
  { text: '本日はご丁寧にありがとうございました。', tgt: 'en', src: 'ja', label: 'ja->en (keigo preservation)' },
  { text: 'Hi, sup?', tgt: 'ja', src: 'en', label: 'en->ja (casual preservation)' },
  { text: 'Hello', tgt: 'ja', src: 'en', label: 'en->ja (very short)' },
  // REQ-A-01: industry-term glossary
  { text: '集合場所は東京駅の銀の鈴です。', tgt: 'en', src: 'ja', label: 'industry: 集合場所→meeting point' },
  { text: '津波警報が発令されました。最寄りの避難所へ移動してください。', tgt: 'en', src: 'ja', label: 'industry: 津波/避難所' },
  { text: '保護者の皆様へ、明日の通学についてご連絡いたします。', tgt: 'en', src: 'ja', label: 'industry: 保護者/通学 + 敬語維持' },
  // REQ-A-01: keigo vs casual
  { text: 'お忙しいところ恐れ入りますが、ご確認いただけますでしょうか。', tgt: 'en', src: 'ja', label: 'keigo (very polite)' },
  { text: 'まじで助かった、ありがと！', tgt: 'en', src: 'ja', label: 'casual (slang)' },
];

(async () => {
  let pass = 0, fail = 0;
  for (const c of cases) {
    process.stdout.write(`\n[${c.label}]\n  IN : ${c.text}\n`);
    try {
      const t0 = Date.now();
      const out = await translateText(c.text, c.tgt, c.src, c.context);
      const ms = Date.now() - t0;
      const echoed = out.trim() === c.text.trim();
      if (echoed) { fail++; process.stdout.write(`  OUT: ${out}  [${ms}ms]\n  ❌ ECHOED SOURCE\n`); }
      else { pass++; process.stdout.write(`  OUT: ${out}  [${ms}ms]\n`); }
    } catch (e) {
      fail++;
      process.stdout.write(`  ERR: ${e.message}\n`);
    }
  }
  process.stdout.write(`\n=== ${pass} pass / ${fail} fail (total ${cases.length}) ===\n`);
})();
