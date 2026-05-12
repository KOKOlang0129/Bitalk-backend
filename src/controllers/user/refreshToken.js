require('dotenv').config();
const jwt = require('jsonwebtoken');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { generateAccessToken } = require('./generateToken');
const Token = db.token;

const refreshToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  const tokenDoc = await Token.findOne({ token: refreshToken });
  if (!refreshToken || !tokenDoc) {
    return res.status(StatusCodes.UNAUTHORIZED).send({
      status: StatusCodes.UNAUTHORIZED,
      message: ReasonPhrases.UNAUTHORIZED,
    });
  }

  jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, user) => {
    if (err) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      });
    }

    // Remove `exp` from the decoded token (user object)
    // eslint-disable-next-line no-unused-vars
    const { exp, iat, ...newUserPayload } = user;

    // Create a new access token with the rest of the payload
    const accessToken = generateAccessToken(newUserPayload);

    return res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: {
        accessToken,
      },
    });
  });
};

module.exports = {
  refreshToken,
};
