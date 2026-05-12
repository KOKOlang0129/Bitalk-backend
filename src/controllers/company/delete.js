require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Company } = db.company;
// const { User } = db.user;
const { UserCompanyLink } = db.userCompanyLink;
const { Conversation } = db.conversation;
const { Participant } = db.participant;

const deleteCompany = async (req, res) => {
  try {
    const { _id } = req.params;

    const data = await Company.findOneAndDelete({ _id });

    if (!data) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    await UserCompanyLink.findOneAndDelete({ companyId: data._id });
    const conversation = await Conversation.findOne({ companyId: data._id });
    if (conversation) {
      await Participant.deleteMany({ conversationId: conversation._id });
      await Conversation.findOneAndDelete({ _id: conversation._id });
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
  deleteCompany,
};
