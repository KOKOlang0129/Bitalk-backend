require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Device, DevicePopulate, DeviceTypeEnum } = db.device;
const { Company } = db.company;
const { UserCompanyLink } = db.userCompanyLink;
const { pick, normalize } = require('../../utils/utils');

const getDeviceValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  deviceId: Joi.string().min(1).optional(),
  userId: Joi.string().hex().length(24).optional(),
  deviceType: Joi.string()
    .valid(...DeviceTypeEnum)
    .optional()
    .trim()
    .messages({
      'string.base': 'Device type must be a string',
      'any.only': `Device type must be one of: ${DeviceTypeEnum.join(', ')}`,
    }),
  // for sort
  sort: Joi.number().integer().optional(),
  name: Joi.number().valid(-1, 0, 1).optional(),
  // for search
  search: Joi.string().optional().allow(''),
});

const getDevice = async (req, res) => {
  try {
    const user = req.user;
    const { search, deviceId, userId } = req.query;
    const options = pick(req.query, ['limit', 'page', 'sort', 'name']);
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

    const company = await Company.findOne({
      companyOwnerId: user._id,
    });

    if (company) {
      const userIds = await UserCompanyLink.distinct('userId', {
        companyId: company._id,
      });
      if (userIds && userIds.length > 0) {
        conditions.userId = { $in: userIds };
      } else {
        conditions.userId = { $in: [] };
      }
    } else {
      conditions.userId = { $in: [] };
    }

    if (deviceId) conditions.deviceId = deviceId;

    if (userId) conditions.userId = userId;

    if (search) {
      conditions.$or = [
        {
          'userObject.nameNoAccent': {
            $regex: normalize(search?.trim()),
            $options: 'i',
          },
        },
        { 'userObject.email': { $regex: search?.trim(), $options: 'i' } },
        { 'userObject.phone': { $regex: search?.trim(), $options: 'i' } },
      ];
    }

    // Mapping of sort options to database fields
    const fieldMappings = {
      name: 'name',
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
      Device.countDocuments(conditions),
      Device.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(DevicePopulate)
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
  getDeviceValidation,
  getDevice,
};
