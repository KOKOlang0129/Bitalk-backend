require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Conversation, ConversationPopulate } = db.conversation;

const getConversationById = async (req, res) => {
  try {
    const { _id } = req.params;
    const data = await Conversation.findOne({ _id })
      .populate(ConversationPopulate)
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
  getConversationById,
};
