require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Device } = db.device;
const { TopicContent, TopicContentPopulate } = db.topicContent;
const { pick, normalize } = require('../../utils/utils');

const getTopicContentValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  sort: Joi.number().integer().optional(),
  content: Joi.number().valid(-1, 0, 1).optional(),
  search: Joi.string().optional().allow(''),
  topicIds: Joi.array()
    .items(Joi.string().hex().length(24).optional())
    .min(0)
    .optional(),
  deviceId: Joi.string().min(1).optional(),
});

const getTopicContent = async (req, res) => {
  try {
    const user = req.user;
    const { search, topicIds, deviceId } = req.query;
    const options = pick(req.query, ['limit', 'page', 'sort', 'content']);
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

    // 内容で検索
    if (search) {
      conditions.$or = [
        {
          content: {
            $regex: normalize(search?.trim()),
            $options: 'i',
          },
        },
      ];
    }

    // topicIds による絞り込み条件
    if (topicIds && topicIds.length > 0) {
      // id が 1 つの場合 → その id を含む内容を検索
      if (topicIds.length === 1) {
        conditions.topicIds = { $in: topicIds };

        // id が複数の場合 → 配列内の **すべての** ID を満たす内容を検索
      } else {
        conditions.topicIds = { $all: topicIds };
      }
    } else {
      conditions.topicIds = [];
    }

    // ソート対象フィールドのマッピング
    const fieldMappings = {
      content: 'content',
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
      TopicContent.countDocuments(conditions),
      TopicContent.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(TopicContentPopulate)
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
  getTopicContentValidation,
  getTopicContent,
};
