require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { User } = require('../../models/user.model');

const getUserById = async (req, res) => {
  try {
    const { _id } = req.params;
    const user = req.user;
    const data = await User.findOne({ _id, userType: { $lt: user?.userType } });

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
  getUserById,
};
