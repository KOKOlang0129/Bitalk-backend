// CORS allowedOrigins 生成ロジックの単体検証スクリプト
// 実行: node test-cors-origins.js

function compute(env) {
  const envList = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const devOrigins =
    env.NODE_ENV === 'production'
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
  const baseOrigins = [env.URL_ADMIN, env.URL_CHAT, ...envList, ...devOrigins].filter(Boolean);
  return Array.from(new Set(baseOrigins));
}

function show(label, result, expectations) {
  console.log(`\n=== ${label} ===`);
  console.log('result:', result);
  if (expectations) {
    const pass = expectations.every((e) => result.includes(e));
    console.log(pass ? '✅ PASS' : '❌ FAIL', '— expected to include:', expectations);
  }
}

// T2-1: dev デフォルト（NODE_ENV 未設定 → devOrigins 含む）
show(
  'T2-1 dev defaults',
  compute({ URL_ADMIN: 'http://localhost:3000', URL_CHAT: 'http://localhost:3003' }),
  ['http://localhost:3000', 'http://localhost:3003', 'http://103.179.45.21:3000']
);

// T2-2: 本番モードでは devOrigins が含まれない
const t2_2 = compute({
  NODE_ENV: 'production',
  URL_ADMIN: 'https://admin.bitalk.co.jp',
  URL_CHAT: 'https://chat.bitalk.co.jp',
});
show('T2-2 production excludes dev origins', t2_2, [
  'https://admin.bitalk.co.jp',
  'https://chat.bitalk.co.jp',
]);
console.log(
  t2_2.some((o) => o.includes('localhost') || o.includes('103.179.45.21'))
    ? '❌ FAIL: dev origin leaked into production'
    : '✅ PASS: no dev origin in production'
);

// T2-3: ALLOWED_ORIGINS（カンマ区切り）が反映される
show(
  'T2-3 ALLOWED_ORIGINS comma-separated',
  compute({ NODE_ENV: 'production', ALLOWED_ORIGINS: 'https://a.example,https://b.example' }),
  ['https://a.example', 'https://b.example']
);

// T2-4: URL_ADMIN / URL_CHAT も引き続き含まれる
show(
  'T2-4 URL_ADMIN / URL_CHAT still respected',
  compute({
    NODE_ENV: 'production',
    URL_ADMIN: 'https://admin.bitalk.co.jp',
    URL_CHAT: 'https://chat.bitalk.co.jp',
    ALLOWED_ORIGINS: 'https://stg.bitalk.co.jp',
  }),
  ['https://admin.bitalk.co.jp', 'https://chat.bitalk.co.jp', 'https://stg.bitalk.co.jp']
);

// T2-5: 重複排除（複数源から同じ origin → 1件のみ）
const t2_5 = compute({
  URL_ADMIN: 'https://x.example',
  URL_CHAT: 'https://x.example',
  ALLOWED_ORIGINS: 'https://x.example',
  NODE_ENV: 'production',
});
console.log('\n=== T2-5 dedup ===');
console.log('result:', t2_5);
console.log(t2_5.length === 1 ? '✅ PASS: 1件のみ' : `❌ FAIL: ${t2_5.length}件残った`);

// T2-6: 空値・余分なカンマの除外
const t2_6 = compute({ NODE_ENV: 'production', ALLOWED_ORIGINS: ',,https://a.example,,' });
console.log('\n=== T2-6 empty values filtered ===');
console.log('result:', t2_6);
console.log(
  t2_6.length === 1 && t2_6[0] === 'https://a.example'
    ? '✅ PASS: 空値除外OK'
    : `❌ FAIL: ${JSON.stringify(t2_6)}`
);

console.log('\n--- すべてのテスト完了 ---');
