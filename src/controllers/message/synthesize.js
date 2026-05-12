// REQ-T-01 / REQ-Z-01: backend-proxied Google Cloud TTS endpoint.
// Replaces browser-side AWS Polly so AWS credentials are no longer
// shipped to the client (Week 2 security finding).
//
// Returns base64-encoded MP3; the chat-frontend plays via
// <audio src="data:audio/mp3;base64,..."/>.

require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { synthesize } = require('../../services/googleCloudTextToSpeech.service');

const synthesizeValidation = Joi.object({
  text: Joi.string().trim().min(1).required().messages({
    'string.empty': 'Text cannot be empty',
    'any.required': 'Text is required',
  }),
  languageCode: Joi.string().trim().required().messages({
    'string.empty': 'Language code cannot be empty',
    'any.required': 'Language code is required',
  }),
  speakingRate: Joi.number().min(0.25).max(4.0).optional(),
});

const synthesizeContent = async (req, res) => {
  try {
    const { text, languageCode, speakingRate } = req.body;
    const result = await synthesize(text, languageCode,
      speakingRate ? { speakingRate } : {});
    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: result, // { audioBase64, mimeType, voiceName }
    });
  } catch (error) {
    console.error('[synthesize] error:', error.message || error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: 'Unable to synthesize speech.',
    });
  }
};

module.exports = { synthesizeValidation, synthesizeContent };
