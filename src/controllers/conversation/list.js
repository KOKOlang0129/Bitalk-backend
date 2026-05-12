require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Conversation, ConversationPopulate } = db.conversation;
const { UserTypeEnum } = db.user;
const { UserCompanyLink } = db.userCompanyLink;
const { pick, normalize } = require('../../utils/utils');

const getConversationValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  hostId: Joi.string().hex().length(24).optional(),
  // for sort
  sort: Joi.number().integer().optional(),
  name: Joi.number().valid(-1, 0, 1).optional(),
  // for search
  search: Joi.string().optional().allow(''),
});

const getConversation = async (req, res) => {
  try {
    const user = req.user;
    const { search, hostId } = req.query;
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

    if (hostId) conditions.hostId = hostId;

    if (user?.userType === UserTypeEnum.ADMIN) {
      const companyLink = await UserCompanyLink.findOne({
        userId: user?._id,
      })
      if(companyLink){
        conditions.companyId = companyLink.companyId;
      }
    }

    if (search) {
      conditions.$or = [
        {
          nameNoAccent: {
            $regex: normalize(search?.trim()),
            $options: 'i',
          },
        },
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
      Conversation.countDocuments(conditions),
      Conversation.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(ConversationPopulate)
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
  getConversationValidation,
  getConversation,
};
