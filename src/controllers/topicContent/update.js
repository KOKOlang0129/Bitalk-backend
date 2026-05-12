require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { recordExistsValidation } = require('../../validations');
const { TopicContent } = db.topicContent;
const { Topic } = db.topic;

const updateTopicContentValidation = Joi.object({
  content: Joi.string().trim().min(1).required().messages({
    'string.base': 'Content must be a string',
    'string.empty': 'Content cannot be empty',
    'string.min': 'Content cannot be empty',
    'any.required': 'Content is required',
  }),
  topicIds: Joi.array()
    .items(
      Joi.string()
        .hex()
        .length(24)
        .optional()
        .external(async (value, helpers) => {
          return await recordExistsValidation(Topic, value, helpers);
        })
    )
    .min(0)
    .optional()
    .messages({
      'array.base': 'Topic list must be an array',
    }),
  deviceId: Joi.string().trim().optional().messages({
    'string.base': 'Device ID must be a string',
  }),
});

const updateTopicContent = async (req, res) => {
  try {
    const { _id } = req.params;
    const updateData = req.body;

    const data = await TopicContent.findOneAndUpdate({ _id }, updateData, {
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
  updateTopicContentValidation,
  updateTopicContent,
};
