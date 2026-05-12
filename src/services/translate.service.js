const translate = require('google-translate-api-x');

/**
 * テキストを指定の言語に翻訳する
 * @param {string} text - 翻訳対象のテキスト
 * @param {string} targetLanguage - 翻訳先の言語コード (例: ベトナム語なら 'vi')
 * @param {string} sourceLanguage - 翻訳元の言語コード (例: ベトナム語なら 'vi')
 * @returns {Promise<string>} - 翻訳後のテキスト
 */
async function translateText(text, targetLanguage, sourceLanguage) {
  try {
    const options = {};
    if (targetLanguage) options.to = targetLanguage;
    if (sourceLanguage) options.from = sourceLanguage;
    const res = await translate(text, options);
    return res.text;
  } catch (error) {
    console.error('Error translating text:', error);
    throw new Error('Unable to translate text.');
  }
}

module.exports = { translateText };
