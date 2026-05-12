require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Participant, ParticipantPopulate } = db.participant;

const getMyInfoInGroupValidation = Joi.object({
  conversationId: Joi.string().hex().length(24).optional(),
});

const getMyInfoInGroup = async (req, res) => {
  try {
    const user = req.user;
    const { conversationId } = req.query;
    const conditions = {
      userId: user._id,
    };

    if (conversationId) conditions.conversationId = conversationId;

    const data = await Participant.findOne(conditions)
      .populate(ParticipantPopulate)
      .lean();

    res.send({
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
  getMyInfoInGroup,
  getMyInfoInGroupValidation,
};
