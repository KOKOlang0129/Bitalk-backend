require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { User, UserTypeEnum, UserPopulate } = db.user;
const { UserCompanyLink } = db.userCompanyLink;
const { Company } = db.company;
const { pick, normalize } = require('../../utils/utils');

const getUserValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  // for sort
  sort: Joi.number().integer().optional(),
  email: Joi.number().valid(-1, 0, 1).optional(),
  name: Joi.number().valid(-1, 0, 1).optional(),
  age: Joi.number().valid(-1, 0, 1).optional(),
  // for search
  search: Joi.string().optional().allow(''),
  userType: Joi.number()
    .valid(...Object.values(UserTypeEnum))
    .optional()
    .messages({
      'number.base': 'User type must be a number',
      'any.only': 'Invalid user type',
    }),
  companyId: Joi.string().hex().length(24).optional(),
});

const getUser = async (req, res) => {
  try {
    const { search, userType, companyId } = req.query;
    const user = req.user;
    const options = pick(req.query, [
      'limit',
      'page',
      'sort',
      'email',
      'name',
      'age',
    ]);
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

    const conditions = {};

    if (userType !== undefined) {
      conditions.userType = { $lte: user?.userType, $eq: userType };
    } else {
      conditions.userType = { $lt: user?.userType };
    }

    if (search) {
      conditions.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        {
          nameNoAccent: {
            $regex: normalize(search?.trim()),
            $options: 'i',
          },
        },
      ];
    }

    if (user?.userType === UserTypeEnum.ADMIN) {
      const company = await Company.findOne({ companyOwnerId: user?._id });
      if (company) {
        const usersInCompany = await UserCompanyLink.distinct('userId', {
          companyId: company._id,
          userId: {
            $ne: user?._id,
          },
        });
        if (usersInCompany) {
          conditions._id = { $in: usersInCompany };
        }
      }
    } else {
      if (companyId) {
        const usersInCompany = await UserCompanyLink.distinct('userId', {
          companyId,
          userId: {
            $ne: user?._id,
          },
        });
        if (usersInCompany) {
          conditions._id = { $in: usersInCompany };
        }
      }
    }

    // Mapping of sort options to database fields
    const fieldMappings = {
      email: 'email',
      name: 'name',
      age: 'age',
    };

    const sort = {};

    Object.entries(fieldMappings).forEach(([optionKey, dbField]) => {
      if (
        options[optionKey] !== undefined &&
        options[optionKey] !== null &&
        Number(options[optionKey]) !== 0
      ) {
        sort[dbField] = Number(options[optionKey]);
      }
    });

    if (Object.keys(sort).length === 0) {
      sort['_id'] = sortById;
    }

    const [total, items] = await Promise.all([
      User.countDocuments(conditions),
      User.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(UserPopulate)
        .select('-password')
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
  getUserValidation,
  getUser,
};
