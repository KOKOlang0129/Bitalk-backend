require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Notification, NotificationPopulate } = db.notification;
const { Participant } = db.participant;
const { pick } = require('../../utils/utils');

const getNotificationsValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  // for sort
  sort: Joi.number().integer().optional(),
  // for search
  search: Joi.string().optional().allow(''),
  timeRange: Joi.number().integer().min(1).optional(),
});

const getNotifications = async (req, res) => {
  console.log('getNotifications');
  try {
    const user = req.user;
    const { search } = req.query;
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

    const conversationIds = await Participant.distinct('conversationId', {
      userId: user._id,
    });

    const conditions = {};

    if (search) {
      conditions.$or = [{ receiverId: user?._id }];
    }

    if (conversationIds && conversationIds.length > 0) {
      if (conditions?.$or && conditions.$or?.lenth > 0)
        conditions.$or.push({ conversationId: { $in: conversationIds } });
      else {
        conditions.$or = [{ conversationId: { $in: conversationIds } }];
      }
    }

    const sort = {};
    sort['_id'] = sortById;

    const [total, items] = await Promise.all([
      Notification.countDocuments(conditions),
      Notification.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(NotificationPopulate)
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
  getNotificationsValidation,
  getNotifications,
};
