require('dotenv').config();
const jwt = require('jsonwebtoken');

const generateAccessToken = (user) => {
  return jwt.sign(user, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_SECRET_EXPIRES_IN || '1d',
  });
};

const generateRefreshToken = (user) => {
  return jwt.sign(user, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.REFRESH_SECRET_EXPIRES_IN || '7d',
  });
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
};
