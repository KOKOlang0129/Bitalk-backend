require("dotenv").config();
const mongoose = require("mongoose");
const dbCfg = require("../config/db.config");

(async () => {
  await mongoose.connect(dbCfg.URI, { dbName: dbCfg.DB_NAME });
  const c = mongoose.connection.collection("languages");
  const langs = await c.find({ code: { $in: ["ja", "en", "ko", "zh-CN"] } }).toArray();
  for (const l of langs) console.log(JSON.stringify(l));
  await mongoose.disconnect();
})();
