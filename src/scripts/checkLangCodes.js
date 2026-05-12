require("dotenv").config();
const mongoose = require("mongoose");
const dbCfg = require("../config/db.config");

(async () => {
  await mongoose.connect(dbCfg.URI, { dbName: dbCfg.DB_NAME });
  const c = mongoose.connection.collection("languages");
  const langs = await c.find({ name: { $in: ["Japanese", "English", "Korean", "Chinese (Simplified)"] } }).toArray();
  for (const l of langs) console.log(`${l.name}: code="${l.code}"`);
  await mongoose.disconnect();
})();
