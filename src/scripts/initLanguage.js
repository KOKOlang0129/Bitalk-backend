const mongoose = require('mongoose');
const dbConfig = require('../config/db.config');
const db = require('../models');
const { Language } = db.language;

// 追加対象となる言語の一覧
const languages = [
  { name: 'Afrikaans', code: 'af' },
  { name: 'Arabic', code: 'ar' },
  { name: 'Armenian', code: 'hy' },
  { name: 'Azerbaijani', code: 'az' },
  { name: 'Belarusian', code: 'be' },
  { name: 'Bosnian', code: 'bs' },
  { name: 'Bulgarian', code: 'bg' },
  { name: 'Catalan', code: 'ca' },
  { name: 'Chinese (Simplified)', code: 'zh-CN' },
  { name: 'Chinese (Traditional)', code: 'zh-TW' },
  { name: 'Croatian', code: 'hr' },
  { name: 'Czech', code: 'cs' },
  { name: 'Danish', code: 'da' },
  { name: 'Dutch', code: 'nl' },
  { name: 'English', code: 'en' },
  { name: 'Estonian', code: 'et' },
  { name: 'Finnish', code: 'fi' },
  { name: 'French', code: 'fr' },
  { name: 'Galician', code: 'gl' },
  { name: 'German', code: 'de' },
  { name: 'Greek', code: 'el' },
  { name: 'Hebrew', code: 'he' },
  { name: 'Hindi', code: 'hi' },
  { name: 'Hungarian', code: 'hu' },
  { name: 'Icelandic', code: 'is' },
  { name: 'Indonesian', code: 'id' },
  { name: 'Italian', code: 'it' },
  { name: 'Japanese', code: 'ja' },
  { name: 'Kannada', code: 'kn' },
  { name: 'Kazakh', code: 'kk' },
  { name: 'Korean', code: 'ko' },
  { name: 'Latvian', code: 'lv' },
  { name: 'Lithuanian', code: 'lt' },
  { name: 'Malay', code: 'ms' },
  { name: 'Marathi', code: 'mr' },
  { name: 'Maori', code: 'mi' },
  { name: 'Nepali', code: 'ne' },
  { name: 'Norwegian', code: 'no' },
  { name: 'Persian', code: 'fa' },
  { name: 'Polish', code: 'pl' },
  { name: 'Portuguese', code: 'pt' },
  { name: 'Romanian', code: 'ro' },
  { name: 'Russian', code: 'ru' },
  { name: 'Serbian', code: 'sr' },
  { name: 'Slovak', code: 'sk' },
  { name: 'Slovenian', code: 'sl' },
  { name: 'Spanish', code: 'es' },
  { name: 'Swahili', code: 'sw' },
  { name: 'Swedish', code: 'sv' },
  { name: 'Tagalog', code: 'tl' },
  { name: 'Tamil', code: 'ta' },
  { name: 'Thai', code: 'th' },
  { name: 'Turkish', code: 'tr' },
  { name: 'Ukrainian', code: 'uk' },
  { name: 'Urdu', code: 'ur' },
  { name: 'Vietnamese', code: 'vi' },
  { name: 'Welsh', code: 'cy' },
];

const clearDatabase = async () => {
  try {
    await Language.deleteMany();
    console.log('🗑️ Language テーブルの既存データをすべて削除しました。');
  } catch (error) {
    console.error('❌ データ削除時のエラー:', error);
  }
};

const addLanguages = async () => {
  try {
    await Language.insertMany(languages);
    console.log('✅ 言語一覧の登録に成功しました!');
  } catch (error) {
    console.error('❌ 言語追加時のエラー:', error);
  }
};

const CONNECTION_STRING = dbConfig.URI;
const clientOptions = {
  dbName: dbConfig.DB_NAME,
  maxPoolSize: 50,
};

const connectDb = async () => {
  try {
    await mongoose.connect(CONNECTION_STRING, clientOptions);
    console.log('✅ MongoDB への接続に成功しました。');
  } catch (error) {
    console.error('❌ MongoDB 接続エラー:', error);
    process.exit(1);
  }
};

// スクリプトを実行
connectDb().then(async () => {
  await clearDatabase();
  await addLanguages();
  mongoose.disconnect();
  console.log('🔌 MongoDB 接続を切断しました。');

  // 完了したらすぐにプログラムを終了
  process.exit(0);
});
