require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { User } = db.user;
// const { Company } = db.company;
const { UserCompanyLink } = db.userCompanyLink;

const deleteUser = async (req, res) => {
  try {
    const { _id } = req.params;
    const admin = req.user;
    const user = await User.findOneAndDelete({ _id });

    if (admin?.userType && Number(admin.userType) <= Number(user.userType)) {
      return res.status(StatusCodes.UNAUTHORIZED).send({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Insufficient permissions',
      });
    }

    if (!user) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    await UserCompanyLink.findOneAndDelete({ userId: user._id });

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: user,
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
  deleteUser,
};
