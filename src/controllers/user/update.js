require('dotenv').config();
const Joi = require('joi');
const bcrypt = require('bcrypt');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { ERROR_MESSAGE } = require('../../utils/constants');
const { User, UserTypeEnum } = db.user;
const { recordExistsValidation } = require('../../validations');
const { Language } = db.language;

const updateUserValidation = Joi.object({
  username: Joi.string()
    .trim()
    .min(3) // ユーザー名は最低 3 文字
    .max(30) // 長さの上限
    .required()
    .messages({
      'string.base': 'Username must be a string',
      'string.empty': 'Username cannot be empty',
      'string.min': 'Username must be at least 3 characters long',
      'string.max': 'Username must not exceed 30 characters',
      'any.required': 'Username is required',
    }),

  password: Joi.string().trim().min(1).optional().messages({
    'string.base': 'Password must be a string',
    'string.empty': 'Password cannot be empty',
    'string.min': 'Password cannot be empty',
  }),

  name: Joi.string().trim().min(1).required().messages({
    'string.base': 'Name must be a string',
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name cannot be empty',
    'any.required': 'Name is required',
  }),

  phone: Joi.string().trim().required().messages({
    'string.base': 'Phone number must be a string',
    'string.empty': 'Phone number cannot be empty',
    'any.required': 'Phone number is required',
  }),

  age: Joi.number().required().messages({
    'number.base': 'Age must be a number',
    'any.required': 'Age is required',
  }),

  email: Joi.string().trim().email().required().messages({
    'string.base': 'Email must be a string',
    'string.email': 'Email must be a valid email address',
    'string.empty': 'Email cannot be empty',
    'any.required': 'Email is required',
  }),

  userType: Joi.number()
    .valid(...Object.values(UserTypeEnum))
    .required()
    .messages({
      'number.base': 'User type must be a number',
      'any.only': 'Invalid user type',
      'any.required': 'User type is required',
    }),

  userLanguageId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(Language, value, helpers);
    }),
});

const updateUser = async (req, res) => {
  try {
    const { _id } = req.params;
    const updateData = req.body;
    const user = req.user;

    if (
      updateData?.userType &&
      Number(user.userType) <= Number(updateData.userType)
    ) {
      return res.status(StatusCodes.UNAUTHORIZED).send({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Insufficient permissions',
      });
    }

    const { password } = updateData;
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateData.password = hashedPassword;
    }

    const queryConditions = [
      { username: updateData.username },
      { email: updateData.email },
      { phone: updateData.phone },
    ];

    const existingUser = await User.findOne({
      _id: { $ne: _id },
      $or: queryConditions,
    });

    if (existingUser) {
      if (existingUser.username === updateData.username) {
        return res.status(StatusCodes.CONFLICT).send({
          status: StatusCodes.CONFLICT,
          message: ERROR_MESSAGE.USERNAME_ALREADY_EXISTS,
        });
      }

      if (existingUser.email === updateData.email) {
        return res.status(StatusCodes.CONFLICT).send({
          status: StatusCodes.CONFLICT,
          message: ERROR_MESSAGE.EMAIL_ALREADY_EXISTS,
        });
      }

      if (existingUser.phone === updateData.phone) {
        return res.status(StatusCodes.CONFLICT).send({
          status: StatusCodes.CONFLICT,
          message: ERROR_MESSAGE.PHONE_ALREADY_EXISTS,
        });
      }
    }

    updateData.creatorId = user._id;
    const data = await User.findOneAndUpdate({ _id }, updateData, {
      new: true,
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
  updateUserValidation,
  updateUser,
};
