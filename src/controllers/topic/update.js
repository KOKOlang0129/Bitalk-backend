require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { recordExistsValidation } = require('../../validations');
const { Topic } = db.topic;

const updateTopicValidation = Joi.object({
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

const updateTopic = async (req, res) => {
  try {
    const { _id } = req.params;
    const updateData = req.body;

    const data = await Topic.findOneAndUpdate({ _id }, updateData, {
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
  updateTopicValidation,
  updateTopic,
};
