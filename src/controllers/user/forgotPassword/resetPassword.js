require('dotenv').config();
const Joi = require('joi');
const bcrypt = require('bcrypt');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../../models');
const { User } = db.user;

const resetPasswordValidation = Joi.object({
  passwordOld: Joi.string().required().trim().messages({
    'string.base': 'Old password must be a string',
    'any.required': 'Old password is required',
  }),
  password: Joi.string().required().trim().messages({
    'string.base': 'Password must be a string',
    'any.required': 'Password is required',
  }),
  confirmPassword: Joi.string()
    .required()
    .valid(Joi.ref('password'))
    .trim()
    .messages({
      'string.base': 'Confirm password must be a string',
      'any.required': 'Confirm password is required',
      'any.only': 'Confirm password must match the new password',
    }),
});

const resetPassword = async (req, res) => {
  try {
    const input = req.body;
    const user = req.user;

    const userOld = await User.findOne({
      email: user.email,
      username: user.username,
    });
    const isPasswordValid = await bcrypt.compare(
      input.passwordOld,
      userOld.password
    );
    if (!isPasswordValid) {
      return res.status(StatusCodes.UNAUTHORIZED).send({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Old password is incorrect',
      });
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);
    const data = await User.findOneAndUpdate(
      { email: user.email, username: user.username },
      { password: hashedPassword },
      {
        new: true,
      }
    );

    if (!data) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: 'Password change failed',
      });
    }

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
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
  resetPasswordValidation,
  resetPassword,
};
