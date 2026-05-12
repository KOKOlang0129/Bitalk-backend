require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { translateText } = require('../../services/translate.service.gemini');

const translateValidation = Joi.object({
  sourceLanguage: Joi.string().trim().optional().messages({
    'string.base': 'Source language must be a string',
  }),
  targetLanguage: Joi.string().trim().required().messages({
    'string.base': 'Target language must be a string',
    'any.required': 'Target language is required',
  }),
  content: Joi.string().required().trim().allow('').messages({
    'string.base': 'Content must be a string',
    'any.required': 'Content is required',
  }),
});

// ✅ 内容リストを翻訳する関数
const translateContent = async (req, res) => {
  console.log('[translate] Start processing request.');

  try {
    const { content, sourceLanguage, targetLanguage } = req.body;

    const translated = await translateText(content, targetLanguage, sourceLanguage);

    console.log('[translate] Translation completed successfully.');
    res.send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: translated,
    });
  } catch (error) {
    console.error('[translate] Error:', error.message || error);

    // ✅ Google Translate API のエラー処理
    if (error.code === 'BAD_REQUEST') {
      return res.status(StatusCodes.BAD_REQUEST).send({
        status: StatusCodes.BAD_REQUEST,
        message: 'Google Translate API error: ' + error.message,
      });
    }

    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = {
  translateValidation,
  translateContent,
};
