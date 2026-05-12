require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Message, MessageTypeEnum, MessagePopulate } = db.message;
const { pick, normalize } = require('../../utils/utils');
const {
  getLowerBoundIdByRangeDays,
} = require('../../services/snowflake.service');

const getMessageGroupValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  // for sort
  sort: Joi.number().integer().optional(),
  // for search
  search: Joi.string().optional().allow(''),
  conversationId: Joi.string().hex().length(24).required(),
  // startTime: Joi.date().optional().allow('').messages({
  //   'date.base': '開始日は有効な日付である必要があります',
  // }),
  // endTime: Joi.date().optional().allow('').messages({
  //   'date.base': '終了日は有効な日付である必要があります',
  // }),
  timeRange: Joi.number().integer().min(1).optional(),
});

const getMessageGroup = async (req, res) => {
  console.log('getMessageGroup');
  try {
    const { search, conversationId } = req.query;
    // const user = req.user;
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
      messageType: MessageTypeEnum.GROUP,
      conversationId,
    };

    if (search) {
      conditions.$or = [
        {
          contentNoAccent: {
            $regex: normalize(search?.trim()),
            $options: 'i',
          },
        },
      ];
    }

    const timeRangeDays = req.query.timeRange
      ? parseInt(req.query.timeRange, 10)
      : 30;
    conditions.id = { $gte: getLowerBoundIdByRangeDays(timeRangeDays) };

    const sort = {};
    sort['id'] = sortById;

    const [total, items] = await Promise.all([
      Message.countDocuments(conditions),
      Message.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(MessagePopulate)
        .select('-password')
        .lean(),
    ]);

    const hasNextPage = page * limit < total;

    res.send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: {
        items: items.reverse(),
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
  getMessageGroupValidation,
  getMessageGroup,
};
