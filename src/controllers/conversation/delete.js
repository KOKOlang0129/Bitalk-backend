require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Conversation } = db.conversation;
const { Participant } = db.participant;
const { Company } = db.company;

const deleteConversation = async (req, res) => {
  try {
    const { _id } = req.params;
    const user = req.user;

    const conversation = await Conversation.findOne({ _id });
    if (!conversation) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }
    const existCompanyOwner = await Company.findOne({
      companyOwnerId: user._id,
      _id: conversation.companyId,
    });

    if (!existCompanyOwner) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'You must be the owner of a company to perform this action',
      });
    }

    const data = await Conversation.findOneAndDelete({ _id });

    if (!data) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      });
    }

    await Participant.deleteMany({
      conversationId: _id,
    });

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
  deleteConversation,
};
