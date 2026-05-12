require('dotenv').config();
const Joi = require('joi');
const bcrypt = require('bcrypt');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { ERROR_MESSAGE } = require('../../utils/constants');
const { recordExistsValidation } = require('../../validations');
const { Language } = db.language;
const { User, UserTypeEnum } = db.user;
const { Company } = db.company;
const { UserCompanyLink } = db.userCompanyLink;

const addUserValidation = Joi.object({
  username: Joi.string()
    .trim()
    .min(3) // ユーザー名は最低 3 文字
    .max(30) // 長さの上限
    .required()
    .messages({
      'string.base': 'Username must be a string',
      'string.empty': 'Username cannot be empty',
      'string.min': 'Username must be at least 3 characters',
      'string.max': 'Username must not exceed 30 characters',
      'any.required': 'Username is required',
    }),

  // REQ-Y-01: password optional when authMode === 'id_only'.
  password: Joi.string().trim().when('authMode', {
    is: 'id_only',
    then: Joi.string().optional().allow('', null),
    otherwise: Joi.string().min(1).required().messages({
      'string.empty': 'Password cannot be empty',
      'string.min': 'Password cannot be empty',
      'any.required': 'Password is required',
    }),
  }),

  // REQ-Y-01: authentication mode for the new user.
  authMode: Joi.string().valid('id_password', 'id_only').default('id_password'),

  // REQ-Y-02 A: optional valid-until date (ISO string) for time-limited usage.
  validUntil: Joi.date().iso().optional().allow(null, ''),

  // REQ-Y-02 B: caller may pass a pre-generated QR token; if absent, server
  // synthesizes one when authMode === 'id_only' AND validUntil is unset
  // (i.e. one-time QR flow chosen by admin via UI checkbox).
  oneTimeQRTtlHours: Joi.number().min(1).max(720).optional(), // up to 30 days

  name: Joi.string().trim().min(1).required().messages({
    'string.base': 'Name must be a string',
    'string.empty': 'Name cannot be empty',
    'string.min': 'Name cannot be empty',
    'any.required': 'Name is required',
  }),

  // REQ-Y-03: phone optional for guest users
  phone: Joi.string().trim().optional().allow('', null).messages({
    'string.base': 'Phone number must be a string',
  }),

  // REQ-Y-03: empty string from form is treated as "not provided"
  age: Joi.number().empty(['', null]).optional().messages({
    'number.base': 'Age must be a number',
  }),

  // REQ-Y-03: email optional for guest users
  email: Joi.string().trim().email().optional().allow('', null).messages({
    'string.base': 'Email must be a string',
    'string.email': 'Email must be a valid email',
  }),

  userType: Joi.number()
    .valid(...Object.values(UserTypeEnum))
    .required()
    .messages({
      'number.base': 'User type must be a number',
      'any.only': 'Invalid user type',
      'any.required': 'User type is required',
    }),

  companyName: Joi.string().trim().min(1).optional().messages({
    'string.base': 'Company name must be a string',
    'string.empty': 'Company name cannot be empty',
    'string.min': 'Company name cannot be empty',
  }),

  userLanguageId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(Language, value, helpers);
    }),
});

const addUser = async (req, res) => {
  try {
    const input = req.body;
    const user = req.user;

    if (input?.userType && Number(user.userType) <= Number(input.userType)) {
      return res.status(StatusCodes.UNAUTHORIZED).send({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Insufficient permissions',
      });
    }

    // REQ-Y-01: hash the password only when one was supplied. id_only mode
    // creates accounts with no password at all.
    const password = input.password;
    if (password) {
      input.password = await bcrypt.hash(password, 10);
    } else {
      delete input.password;
    }
    // REQ-Y-03: empty string `""` would otherwise collide on the sparse
    // unique index (sparse only skips null/missing). Strip empty contact
    // fields before insert so multiple guests w/o contact info can coexist.
    if (input.email === '' || input.email === null) delete input.email;
    if (input.phone === '' || input.phone === null) delete input.phone;
    if (input.age === '' || input.age === null) delete input.age;
    if (input.validUntil === '' || input.validUntil === null) delete input.validUntil;

    // REQ-Y-02 B: synthesize a one-time QR token for every id_only guest.
    // Default TTL = 24 hours when the admin didn't specify oneTimeQRTtlHours,
    // so the QR + token are always visible in the user detail modal.
    if (input.authMode === 'id_only') {
      const crypto = require('crypto');
      const ttlHours = Number(input.oneTimeQRTtlHours) > 0
        ? Number(input.oneTimeQRTtlHours)
        : 24;
      input.oneTimeQR = {
        token: crypto.randomBytes(24).toString('base64url'),
        expiresInHours: ttlHours,
        consumed: false,
      };
      delete input.oneTimeQRTtlHours;
    }

    // REQ-Y-03: skip uniqueness check on email/phone when not supplied,
    // so multiple guests can be created without contact details.
    const queryConditions = [{ username: input.username }];
    if (input.email) queryConditions.push({ email: input.email });
    if (input.phone) queryConditions.push({ phone: input.phone });

    const existingUser = await User.findOne({
      $or: queryConditions,
    });

    if (existingUser) {
      if (existingUser.username === input.username) {
        return res.status(StatusCodes.CONFLICT).send({
          status: StatusCodes.CONFLICT,
          message: ERROR_MESSAGE.USERNAME_ALREADY_EXISTS,
        });
      }

      if (input.email && existingUser.email === input.email) {
        return res.status(StatusCodes.CONFLICT).send({
          status: StatusCodes.CONFLICT,
          message: ERROR_MESSAGE.EMAIL_ALREADY_EXISTS,
        });
      }

      if (input.phone && existingUser.phone === input.phone) {
        return res.status(StatusCodes.CONFLICT).send({
          status: StatusCodes.CONFLICT,
          message: ERROR_MESSAGE.PHONE_ALREADY_EXISTS,
        });
      }
    }

    const data = await User.create(input);

    if (!data) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      });
    }

    if (data.userType === UserTypeEnum.ADMIN) {
      if (input.companyName) {
        const company = await Company.create({
          companyOwnerId: data._id,
          name: input.companyName,
        });

        if (company) {
          await UserCompanyLink.create({
            userId: data._id,
            companyId: company._id,
          });
        }
      }
    }

    if (
      (data.userType === UserTypeEnum.USER ||
        data.userType === UserTypeEnum.GUIDER) &&
      user?.userType === UserTypeEnum.ADMIN
    ) {
      const company = await Company.findOne({
        companyOwnerId: user._id,
      });

      if (company) {
        await UserCompanyLink.create({
          userId: data._id,
          companyId: company._id,
        });
      }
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
  addUserValidation,
  addUser,
};
