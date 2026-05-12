require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const Token = db.token;

const logout = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) {
    await Token.findOneAndDelete({ token: refreshToken });
  }
  //Clear cookies when user logs out
  res.clearCookie('refreshToken');

  res.status(StatusCodes.OK).send({
    status: StatusCodes.OK,
    message: ReasonPhrases.OK,
  });
};

module.exports = {
  logout,
};
