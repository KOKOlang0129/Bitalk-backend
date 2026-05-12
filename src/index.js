require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const routes = require('./routes');
const cors = require('cors');
const dbConfig = require('./config/db.config');
const { STATUS } = require('./utils/constants');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
// REQ-X / CORS fix (2026-05-09): xss-clean and express-mongo-sanitize both
// attempt to mutate req.query, which is a read-only getter on Node 24+.
// They throw synchronously before the cors() middleware can write
// Access-Control-Allow-Origin, surfacing as 400 + missing CORS headers in
// the browser. Replaced with body/params-only sanitisation below.
// const xss = require('xss-clean');
// const mongoSanitize = require('express-mongo-sanitize');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');

// limit requests per IP
const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5000, // Limit each IP to 5000 requests per `window` (1 minute)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: function (req, res) {
    res.status(StatusCodes.TOO_MANY_REQUESTS).send({
      status: StatusCodes.TOO_MANY_REQUESTS,
      message: ReasonPhrases.TOO_MANY_REQUESTS,
    });
  },
});

const app = express();
// CORS allow-list. Sources merged in order:
//  1. URL_ADMIN / URL_CHAT  (single-origin convenience vars)
//  2. ALLOWED_ORIGINS       (comma-separated, env-driven for prod)
//  3. fallback dev origins  (localhost + LAN IP, only when not in production)
const envList = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const devOrigins =
  process.env.NODE_ENV === 'production'
    ? []
    : [
        'http://localhost:3000',
        'http://localhost:3003',
        'http://103.179.45.21:3000',
        'http://103.179.45.21:3003',
        'https://localhost:3000',
        'https://localhost:3003',
        'https://103.179.45.21:3000',
        'https://103.179.45.21:3003',
      ];
const baseOrigins = [
  process.env.URL_ADMIN,
  process.env.URL_CHAT,
  ...envList,
  ...devOrigins,
].filter(Boolean);
const allowedOrigins = Array.from(new Set(baseOrigins));
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        // Postmanや同一originの場合originがundefined。許可リストに含まれていれば許可
        callback(null, origin);
      } else {
        callback(new Error('CORS not allowed'), false);
      }
    },
    credentials: true,
    // Tell the browser not to cache preflight responses. This costs one extra
    // OPTIONS round-trip per request but avoids stale CORS denials when the
    // server config changes during development.
    maxAge: 0,
  })
);

// オリジンを誤ってキャッシュさせないため 'Vary' ヘッダーを追加
app.use((req, res, next) => {
  res.setHeader("Vary", "Origin");
  next();
});

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// JSON と URL-encoded データを処理
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
// Cookie 処理のための cookie-parser
app.use(cookieParser());
// IP ごとのリクエスト数を制限するため rate-limiting を有効化
app.use(generalLimiter);
// XSS / NoSQL injection sanitisation — body & params only (Node 24 safe).
// We intentionally skip req.query because express 4.x exposes it as a
// non-writable getter on Node 24, and any property assignment throws.
app.use((req, res, next) => {
  const sanitizeKeys = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    for (const key of Object.keys(obj)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete obj[key];
        continue;
      }
      const v = obj[key];
      if (v && typeof v === 'object') sanitizeKeys(v);
    }
  };
  sanitizeKeys(req.body);
  sanitizeKeys(req.params);
  next();
});
// JSON を処理
// app.use(express.json());
// プロキシ設定 (Nginx などのプロキシ配下で動かす場合)
app.set('trust proxy', 'loopback'); // ローカルプロキシを信頼 (localhost, 127.0.0.1)

// Heath check
app.get('/', async (req, res) => {
  const healthCheck = {
    uptime: process.uptime(),
    message: STATUS.OK,
    timestamp: Date.now(),
  };
  try {
    res.send(healthCheck);
  } catch (error) {
    healthCheck.message = error;
    res.status(503).send();
  }
});

// Routes
routes(app);

// Database
const CONNECTION_STRING = `${dbConfig.URI}`;
const clientOptions = {
  dbName: dbConfig.DB_NAME,
  maxPoolSize: 50,
};

const connectDb = () => {
  return mongoose.connect(CONNECTION_STRING, clientOptions);
};

connectDb().then(async () => {
  console.log(`Connected to database: ${mongoose.connection.db.databaseName}`);
  const PORT = process.env.PORT || 3001;

  // Use HTTPS when cert files are present (dev: self-signed for getUserMedia
  // over the LAN public IP). Fallback to plain HTTP when not available.
  const certPath = path.resolve(__dirname, '../certs/server.crt');
  const keyPath = path.resolve(__dirname, '../certs/server.key');
  if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
    const credentials = {
      cert: fs.readFileSync(certPath),
      key: fs.readFileSync(keyPath),
    };
    https.createServer(credentials, app).listen(PORT, '0.0.0.0', 511, () => {
      console.log(`API listening on HTTPS port ${PORT}! (0.0.0.0, backlog=511)`);
    });
  } else {
    http.createServer(app).listen(PORT, '0.0.0.0', 511, () => {
      console.log(`API listening on HTTP port ${PORT}! (0.0.0.0, backlog=511)`);
    });
  }
});

module.exports = app;
