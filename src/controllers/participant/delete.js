require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Conversation } = db.conversation;
const { Participant } = db.participant;

const deleteParticipant = async (req, res) => {
  try {
    const { _id } = req.params;
    const user = req.user;

    const existParticipant = await Participant.findOne({ _id });
    if (!existParticipant) {
      return res.status(StatusCodes.BAD_REQUEST).send({
        status: StatusCodes.BAD_REQUEST,
        message: ReasonPhrases.BAD_REQUEST,
      });
    }

    const isHost = Conversation.findOne({
      _id: existParticipant.conversationId,
      hostId: user._id,
    });

    if (!isHost) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'Insufficient permissions!',
      });
    }

    const data = await Participant.findOneAndDelete({ _id });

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
  deleteParticipant,
};
