require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { recordExistsValidation } = require('../../validations');
const { Participant } = db.participant;
const { Conversation } = db.conversation;
const { User } = db.user;

const addParticipantValidation = Joi.object({
  conversationId: Joi.string()
    .hex()
    .length(24)
    .required()
    .messages({
      'any.required': 'Conversation ID is required',
    })
    .external(async (value, helpers) => {
      return await recordExistsValidation(Conversation, value, helpers);
    }),
  userId: Joi.string()
    .hex()
    .length(24)
    .required()
    .messages({
      'any.required': 'User ID is required',
    })
    .external(async (value, helpers) => {
      return await recordExistsValidation(User, value, helpers);
    }),
  canChat: Joi.boolean().optional(),
});

const addParticipant = async (req, res) => {
  try {
    const input = req.body;
    const user = req.user;

    const [isParticipant, isHost, isExistParticipant] = await Promise.all([
      Participant.findOne({
        conversationId: input.conversationId,
        userId: user._id,
      }),
      Conversation.findOne({
        conversationId: input.conversationId,
        hostId: user._id,
      }),
      Participant.findOne(input),
    ]);

    if (!isParticipant && !isHost) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: ReasonPhrases.FORBIDDEN,
      });
    }

    if (isExistParticipant) {
      return res.status(StatusCodes.CONFLICT).send({
        status: StatusCodes.CONFLICT,
        message: 'The user is already in this conversation',
      });
    }

    const data = await Participant.create(input);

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
  addParticipantValidation,
  addParticipant,
};
