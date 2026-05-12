require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Message } = db.message;
const { UserTypeEnum } = db.user;

const deleteGroupMessage = async (req, res) => {
  try {
    const { _id } = req.params; // conversationId
    const user = req.user;

    if (user.userType !== UserTypeEnum.GUIDER) {
      res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'Insufficient permissions!',
      });
    }

    const data = await Message.deleteMany({
      // senderId: user?._id,
      conversationId: _id,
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
  deleteGroupMessage,
};
