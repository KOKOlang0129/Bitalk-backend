require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const bcrypt = require('bcrypt');
const db = require('../../models');
const {
  generateAccessToken,
  generateRefreshToken,
} = require('./generateToken');

const { User } = db.user;
const Token = db.token;
const { DeviceTypeEnum, Device } = db.device;

const loginValidationAdmin = Joi.object({
  usernameOrEmail: Joi.string().required().trim().messages({
    'string.base': 'Username or email must be a string',
    'any.required': 'Username or email is required',
  }),
  // REQ-Y-01: password optional to support id_only guests / REQ-Y-02 QR login.
  password: Joi.string().optional().allow('').trim().messages({
    'string.base': 'Password must be a string',
  }),
  // REQ-Y-02 B: one-time QR token (alternative to password)
  qrToken: Joi.string().optional().allow('').trim(),
  deviceId: Joi.string().optional().trim().messages({
    'string.base': 'Device ID must be a string',
  }),
  deviceType: Joi.string()
    .valid(...DeviceTypeEnum)
    .optional()
    .trim()
    .messages({
      'string.base': 'Device type must be a string',
      'any.only': `	Device type must be one of: ${DeviceTypeEnum.join(
        ', '
      )}`,
    }),
  metadata: Joi.object()
    .optional()
    .unknown(true) // 任意のキーを許容 (詳細な定義は不要)
    .messages({
      'object.base': 'Metadata must be an object',
    }),
});

const loginAdmin = async (req, res) => {
  try {
    const { usernameOrEmail, password, qrToken, deviceId, deviceType, metadata } =
      req.body;

    const user = await User.findOne({
      $or: [
        // { email: usernameOrEmail },
        { username: usernameOrEmail },
      ],
    });

    if (!user) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    // REQ-Y-02 C: manually-revoked accounts cannot log in.
    if (user.isExpired) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'このアカウントは管理者により無効化されました',
      });
    }

    // REQ-Y-02 A: validUntil-based expiry.
    if (user.validUntil && new Date(user.validUntil) < new Date()) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'このアカウントは有効期限を過ぎています',
      });
    }

    // REQ-Y-02 B: one-time QR token authentication path.
    let qrAuthSucceeded = false;
    if (qrToken && user.oneTimeQR && user.oneTimeQR.token) {
      if (qrToken === user.oneTimeQR.token) {
        if (user.oneTimeQR.consumed) {
          return res.status(StatusCodes.FORBIDDEN).send({
            status: StatusCodes.FORBIDDEN,
            message: 'このQRコードは既に使用済みです',
          });
        }
        const expiresInMs = (user.oneTimeQR.expiresInHours || 24) * 60 * 60 * 1000;
        if (user.oneTimeQR.firstLoginAt) {
          const elapsed = Date.now() - new Date(user.oneTimeQR.firstLoginAt).getTime();
          if (elapsed > expiresInMs) {
            user.oneTimeQR.consumed = true;
            await user.save();
            return res.status(StatusCodes.FORBIDDEN).send({
              status: StatusCodes.FORBIDDEN,
              message: 'このQRコードは有効期限を過ぎています',
            });
          }
        } else {
          user.oneTimeQR.firstLoginAt = new Date();
          await user.save();
        }
        qrAuthSucceeded = true;
      }
    }

    // REQ-Y-01: id_only accounts skip the password step.
    // QR-authenticated logins also skip password verification.
    const requiresPassword = user.authMode !== 'id_only' && !qrAuthSucceeded;

    if (requiresPassword) {
      if (!password || !user.password) {
        return res.status(StatusCodes.UNAUTHORIZED).send({
          status: StatusCodes.UNAUTHORIZED,
          message: 'パスワードが必要です',
        });
      }
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(StatusCodes.UNAUTHORIZED).send({
          status: StatusCodes.UNAUTHORIZED,
          message: ReasonPhrases.UNAUTHORIZED,
        });
      }
    }

    // delete user.password;
    const userData = JSON.parse(JSON.stringify(user));

    const accessToken = generateAccessToken(userData);

    const refreshToken = generateRefreshToken(userData);

    // Save refresh token in database
    await new Token({ id: user._id, token: refreshToken }).save();

    // Save device
    if (deviceId) {
      const filter = { deviceId, userId: user._id };
      const options = { ...filter };
      if (deviceType) options.deviceType = deviceType;
      if (metadata) options.metadata = metadata;
      if (user) options.userObject = user;
      options.lastLoginAt = new Date();
      await Device.findOneAndUpdate(filter, options, {
        new: true,
        upsert: true,
      });
    }

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax', // マルチドメインでは 'None'、ローカル実行時は 'Lax'
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 日間
      domain: process.env.DOMAIN || 'localhost', // 本番ではサブドメインをサポート
    });

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: {
        user,
        accessToken,
      },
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
  loginValidationAdmin,
  loginAdmin,
};
