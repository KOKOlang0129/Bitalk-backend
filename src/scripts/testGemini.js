require('dotenv').config();
const https = require('https');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY not set in .env');
  process.exit(1);
}

const body = JSON.stringify({
  contents: [{ parts: [{ text: 'Translate to Japanese: Hello, how are you today?' }] }]
});

const options = {
  hostname: 'generativelanguage.googleapis.com',
  path: `/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', (c) => (data += c));
  res.on('end', () => {
    console.log('HTTP', res.statusCode);
    try {
      const j = JSON.parse(data);
      if (j.candidates && j.candidates[0]) {
        console.log('SUCCESS:', j.candidates[0].content.parts[0].text);
      } else {
        console.log('RESPONSE:', JSON.stringify(j, null, 2));
      }
    } catch (e) {
      console.log('RAW:', data);
    }
  });
});
req.on('error', (e) => console.error('ERR:', e.message));
req.write(body);
req.end();
