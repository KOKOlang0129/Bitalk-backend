require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { recordExistsValidation } = require('../../validations');
const { Company } = db.company;
const { User } = db.user;
const { UserCompanyLink } = db.userCompanyLink;

const updateCompanyValidation = Joi.object({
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

const updateCompany = async (req, res) => {
  try {
    const { _id } = req.params;
    const updateData = req.body;

    if (updateData?.companyOwnerId) {
      const company = await Company.findOne({
        _id: { $ne: _id },
        companyOwnerId: updateData.companyOwnerId,
      });
      if (company) {
        return res.status(StatusCodes.NOT_FOUND).send({
          status: StatusCodes.NOT_FOUND,
         message: `This owner is already associated with the company "${company.name}"`,
        });
      }
    }

    const data = await Company.findOneAndUpdate({ _id }, updateData, {
      new: true,
    });

    if (!data) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    await UserCompanyLink.findOneAndUpdate(
      {
        userId: updateData.companyOwnerId,
        companyId: data._id,
      },
      {
        userId: updateData.companyOwnerId,
        companyId: data._id,
      },
      {
        upsert: true,
        new: true,
      }
    );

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
  updateCompanyValidation,
  updateCompany,
};
