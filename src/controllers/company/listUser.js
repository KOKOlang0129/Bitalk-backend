require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { UserCompanyLink, UserCompanyLinkPopulate } = db.userCompanyLink;
const { pick } = require('../../utils/utils');

const getUserListByCompanyValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  companyId: Joi.string().hex().length(24).optional(),
  // for sort
  sort: Joi.number().integer().optional(),
});

const getUserListByCompany = async (req, res) => {
  try {
    const user = req.user;
    const { companyId } = req.query;
    const options = pick(req.query, ['limit', 'page', 'sort']);
    const page =
      options.page && parseInt(options.page, 10) > 0
        ? parseInt(options.page, 10)
        : 1;
    const limit =
      options.limit && parseInt(options.limit, 10) > 0
        ? parseInt(options.limit, 10)
        : 10;
    const sortById =
      options.sort &&
      (parseInt(options.sort, 10) === 1 || parseInt(options.sort, 10) === -1)
        ? parseInt(options.sort, 10)
        : -1;
    const skip = (page - 1) * limit;

    const conditions = {
      userId: { $ne: user._id },
    };

    if (companyId) conditions.companyId = companyId;
    else {
      const existCompanyLink = await UserCompanyLink.findOne({
        userId: user._id,
      });
      if (existCompanyLink) {
        conditions.companyId = existCompanyLink.companyId;
      }
    }

    const sort = {};
    sort['_id'] = sortById;

    const [total, items] = await Promise.all([
      UserCompanyLink.countDocuments(conditions),
      UserCompanyLink.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(UserCompanyLinkPopulate)
        .lean(),
    ]);

    const hasNextPage = page * limit < total;

    res.send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: {
        items,
        pagination: {
          page,
          limit,
          hasNextPage,
          total,
        },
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
  getUserListByCompanyValidation,
  getUserListByCompany,
};
