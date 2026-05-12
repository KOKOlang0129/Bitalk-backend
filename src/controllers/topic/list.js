require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Topic, TopicPopulate } = db.topic;
const { Device } = db.device;
const { pick } = require('../../utils/utils');

const getTopicValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  parentId: Joi.string().hex().length(24).optional(),
  level: Joi.number().integer().optional(),
  // for sort
  sort: Joi.number().integer().optional(),
  title: Joi.number().valid(-1, 0, 1).optional(),
  // for search
  search: Joi.string().optional().allow(''),
  deviceId: Joi.string().min(1).optional(),
});

const getTopic = async (req, res) => {
  try {
    const user = req.user;
    const { search, parentId, level, deviceId } = req.query;
    const options = pick(req.query, ['limit', 'page', 'sort', 'title']);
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

    if (deviceId) {
      const existDevice = await Device.findOne({
        userId: user?._id,
        deviceId,
      });
      if (!existDevice) {
        return res.status(StatusCodes.BAD_REQUEST).send({
          status: StatusCodes.BAD_REQUEST,
          message: 'Device ID does not exist in the system.',
        });
      }
      conditions.deviceId = deviceId;
    }

    if (parentId) conditions.parentId = parentId;

    if (level) conditions.level = level;

    if (search) {
      conditions.$or = [
        {
          title: {
            $regex: search?.trim(),
            $options: 'i',
          },
        },
      ];
    }

    // Mapping of sort options to database fields
    const fieldMappings = {
      title: 'title',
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
      Topic.countDocuments(conditions),
      Topic.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(TopicPopulate)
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
  getTopicValidation,
  getTopic,
};
