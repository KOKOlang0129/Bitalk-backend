// One-shot maintenance: existing user docs that were inserted with email=""
// or phone="" before the REQ-Y-03 fix violate the sparse unique index. This
// strips the empty-string values so future inserts can also be empty.

require('dotenv').config();
const mongoose = require('mongoose');
const dbCfg = require('../config/db.config');

(async () => {
  await mongoose.connect(dbCfg.URI, { dbName: dbCfg.DB_NAME });
  const c = mongoose.connection.collection('users');
  const r1 = await c.updateMany({ email: '' }, { $unset: { email: '' } });
  const r2 = await c.updateMany({ phone: '' }, { $unset: { phone: '' } });
  console.log('cleared empty email:', r1.modifiedCount, 'phone:', r2.modifiedCount);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
