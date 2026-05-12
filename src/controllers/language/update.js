require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Language } = db.language;

const updateLanguageValidation = Joi.object({
  name: Joi.string().trim().min(1).required().messages({
    'string.base': 'Language name must be a string',
    'string.empty': 'Language name cannot be empty',
    'string.min': 'Language name cannot be empty',
    'any.required': 'Language name is required',
  }),
  code: Joi.string().trim().min(1).required().messages({
    'string.base': 'Language code must be a string',
    'string.empty': 'Language code cannot be empty',
    'string.min': 'Language code cannot be empty',
    'any.required': 'Language code is required',
  }),
  note: Joi.string().trim().min(1).optional().messages({
    'string.base': 'Note must be a string',
    'string.empty': 'Note cannot be empty',
    'string.min': 'Note cannot be empty',
  }),
});

const updateLanguage = async (req, res) => {
  try {
    const { _id } = req.params;
    const updateData = req.body;

    const data = await Language.findOneAndUpdate({ _id }, updateData, {
      new: true,
    });

    if (!data) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data,
    });
  } catch (error) {
    console.error(error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = {
  updateLanguageValidation,
  updateLanguage,
};
