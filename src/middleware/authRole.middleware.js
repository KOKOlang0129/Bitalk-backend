const jwt = require('jsonwebtoken');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { UserTypeEnum } = require('../models/user.model');

exports.verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (token) {
    const accessToken = token.split(' ')[1];
    jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET, (err, user) => {
      if (err) {
        return res.status(StatusCodes.FORBIDDEN).send({
          status: StatusCodes.FORBIDDEN,
          message: ReasonPhrases.FORBIDDEN,
        });
      }

      req.user = user;
      next();
    });
  } else {
    return res.status(StatusCodes.UNAUTHORIZED).send({
      status: StatusCodes.UNAUTHORIZED,
      message: ReasonPhrases.UNAUTHORIZED,
    });
  }
};

exports.verifyAdminPermission = (req, res, next) => {
  const user = req?.user;

  if (!user) {
    return res.status(StatusCodes.UNAUTHORIZED).send({
      status: StatusCodes.UNAUTHORIZED,
      message: ReasonPhrases.UNAUTHORIZED,
    });
  }

  const isAdmin =
    user?.userType === UserTypeEnum.SUPER_ADMIN || UserTypeEnum.ADMIN;
  // user?.userType === UserTypeEnum.ADMIN;

  if (isAdmin) {
    return next();
  }

  return res.status(StatusCodes.FORBIDDEN).send({
    status: StatusCodes.FORBIDDEN,
    message: ReasonPhrases.FORBIDDEN,
  });
};

exports.verifySuperAdminPermission = (req, res, next) => {
  const user = req?.user;

  if (!user) {
    return res.status(StatusCodes.UNAUTHORIZED).send({
      status: StatusCodes.UNAUTHORIZED,
      message: ReasonPhrases.UNAUTHORIZED,
    });
  }

  const isSuperAdmin = user?.userType === UserTypeEnum.SUPER_ADMIN;

  if (isSuperAdmin) {
    return next();
  }

  return res.status(StatusCodes.FORBIDDEN).send({
    status: StatusCodes.FORBIDDEN,
    message: ReasonPhrases.FORBIDDEN,
  });
};
