require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { recordExistsValidation } = require('../../validations');
const { TenantLanguageConfig } = db.tenantLanguageConfig;
const { Language } = db.language;
const { Company } = db.company;

const updateTenantLanguageConfigValidation = Joi.object({
  companyId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .messages({
      'array.base': 'Company ID must be a string',
    })
    .external(async (value, helpers) => {
      return await recordExistsValidation(Company, value, helpers);
    }),
  languages: Joi.array()
    .items(
      Joi.object({
        languageId: Joi.string()
          .hex()
          .length(24)
          .required()
          .messages({
            'array.base': 'Language ID must be a string',
            'any.required': 'Language ID is required',
          })
          .external(async (value, helpers) => {
            return await recordExistsValidation(Language, value, helpers);
          }),
        displayOrder: Joi.number().integer().min(0).default(0),
      })
    )
    .required()
    .messages({
      'array.base': 'Languages must be an array',
      'any.required': 'Languages list is required',
    }),
});

const updateTenantLanguageConfig = async (req, res) => {
  try {
    const user = req.user;
    const input = req.body;
    const companyId = input.companyId;

    const options = {
      companyOwnerId: user?._id,
    };
    if (companyId) options._id = companyId;
    const existCompany = await Company.findOne(options);

    if (!existCompany) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: 'Company does not exist or you are not the owner',
      });
    }

    const config = await TenantLanguageConfig.findOneAndUpdate(
      { companyId: existCompany._id },
      { languages: input.languages },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: config,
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
  updateTenantLanguageConfigValidation,
  updateTenantLanguageConfig,
};
