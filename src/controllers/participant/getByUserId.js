require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Participant, ParticipantPopulate } = db.participant;

const getParticipantByUserId = async (req, res) => {
  try {
    const { _id } = req.params;
    const user = req.user;

    const isExistParticipant = await Participant.findOne({ userId: _id });
    if (!isExistParticipant) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    const isParticipant = await Participant.findOne({
      conversationId: isExistParticipant.conversationId,
      userId: user._id,
    });
    if (!isParticipant) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: ReasonPhrases.FORBIDDEN,
      });
    }

    const data = await Participant.findOne({ userId: _id })
      .populate(ParticipantPopulate)
      .lean();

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
  getParticipantByUserId,
};
