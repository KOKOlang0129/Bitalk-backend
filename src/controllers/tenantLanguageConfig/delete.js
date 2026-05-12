require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { TenantLanguageConfig } = db.tenantLanguageConfig;
const { Company } = db.company;

const deleteTenantLanguageConfig = async (req, res) => {
  try {
    const { _id } = req.params;
    const user = req.user;

    const tenantLanguageConfig = await TenantLanguageConfig.findOne({ _id });
    if (!tenantLanguageConfig) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }
    const existCompanyOwner = await Company.findOne({
      companyOwnerId: user._id,
      _id: tenantLanguageConfig.companyId,
    });

    if (!existCompanyOwner) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'Insufficient permissions!',
      });
    }

    const data = await TenantLanguageConfig.findOneAndDelete({ _id });

    if (!data) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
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
  deleteTenantLanguageConfig,
};
