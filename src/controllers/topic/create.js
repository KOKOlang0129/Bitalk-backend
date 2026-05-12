require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { recordExistsValidation } = require('../../validations');
const { Topic } = db.topic;

const addTopicValidation = Joi.object({
  title: Joi.string().trim().min(1).required().messages({
    'string.base': 'Title must be a string',
    'string.empty': 'Title cannot be empty',
    'string.min': 'Title cannot be empty',
    'any.required': 'Title is required',
  }),
  parentId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(Topic, value, helpers);
    }),
  level: Joi.number().optional().messages({
   'number.base': 'Level must be a number',
  }),
  deviceId: Joi.string().trim().optional().messages({
    'string.base': 'Device ID must be a string',
  }),
});

const addTopic = async (req, res) => {
  try {
    const input = req.body;

    const data = await Topic.create(input);

    if (!data) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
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
  addTopicValidation,
  addTopic,
};
