require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { recordExistsValidation } = require('../../validations');
const { Company } = db.company;
const { User } = db.user;
const { UserCompanyLink } = db.userCompanyLink;

const addCompanyValidation = Joi.object({
  name: Joi.string().trim().min(1).required().messages({
    'string.base': 'Company name must be a string',
    'string.empty': 'Company name cannot be empty',
    'string.min': 'Company name cannot be empty',
    'any.required': 'Company name is required',
  }),
  companyOwnerId: Joi.string()
    .hex()
    .length(24)
    .required()
    .messages({
      'any.required': 'Company owner is required',
    })
    .external(async (value, helpers) => {
      return await recordExistsValidation(User, value, helpers);
    }),
});

const addCompany = async (req, res) => {
  try {
    const input = req.body;

    if (input?.companyOwnerId) {
      const company = await Company.findOne({
        companyOwnerId: input.companyOwnerId,
      });
      if (company) {
        return res.status(StatusCodes.NOT_FOUND).send({
          status: StatusCodes.NOT_FOUND,
          message: `This owner is already associated with company "${company.name}"`,
        });
      }
    }

    const data = await Company.create(input);

    if (!data) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      });
    }

    await UserCompanyLink.create({
      userId: input.companyOwnerId,
      companyId: data._id,
    });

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
  addCompanyValidation,
  addCompany,
};
