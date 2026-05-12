require("dotenv").config();

module.exports = {
  URI: process.env.MONGO_DB_URI,
  DB_NAME: process.env.DB_NAME,
};
