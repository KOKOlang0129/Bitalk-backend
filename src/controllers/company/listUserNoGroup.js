require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { UserCompanyLink, UserCompanyLinkPopulate } = db.userCompanyLink;
const { Conversation } = db.conversation;
const { Participant } = db.participant;
const { User, UserTypeEnum } = db.user;
const { pick } = require('../../utils/utils');

const getUserNoGroupListByCompanyValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  companyId: Joi.string().hex().length(24).optional(),
  userType: Joi.number()
    .valid(...Object.values(UserTypeEnum))
    .optional()
    .messages({
      'number.base': 'User type must be a number',
      'any.only': 'Invalid user type',
    }),
  // for sort
  sort: Joi.number().integer().optional(),
});

const getUserNoGroupListByCompany = async (req, res) => {
  try {
    const user = req.user;
    const { companyId, userType } = req.query;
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

    if (companyId) {
      conditions.companyId = companyId;

      // check if user is in any conversation of this company
      const conversationIds = await Conversation.distinct('_id', {
        companyId,
      });
      if (conversationIds?.length > 0) {
        // グループ所属済みのユーザーを抽出
        const participantIdsInGroup = await Participant.distinct('userId', {
          conversationId: { $in: conversationIds },
        });
        if (participantIdsInGroup?.length > 0) {
          if (userType !== undefined) {
            // グループ未所属のユーザーを抽出 và có userType
            const userIds = await User.distinct('_id', {
              userType,
              _id: { $nin: participantIdsInGroup },
            });
            if (userIds?.length > 0) {
              conditions.userId = { $in: userIds };
            }
          } else {
            // グループ未所属のユーザーを抽出
            conditions.userId = { $nin: participantIdsInGroup };
          }
        }
      }
    } else {
      const existCompanyLink = await UserCompanyLink.findOne({
        userId: user._id,
      });
      if (existCompanyLink) {
        conditions.companyId = existCompanyLink.companyId;

        // check if user is in any conversation of this company
        const conversationIds = await Conversation.distinct('_id', {
          companyId: existCompanyLink.companyId,
        });
        if (conversationIds?.length > 0) {
          const participantIdsInGroup = await Participant.distinct('userId', {
            conversationId: { $in: conversationIds },
          });
          if (participantIdsInGroup?.length > 0) {
            if (userType !== undefined) {
              const userIds = await User.distinct('_id', {
                userType,
                _id: { $nin: participantIdsInGroup },
              });
              if (userIds?.length > 0) {
                conditions.userId = { $in: userIds };
              }
            } else {
              conditions.userId = { $nin: participantIdsInGroup };
            }
          }
        }
      } else {
        return res.status(StatusCodes.NOT_FOUND).send({
          status: StatusCodes.NOT_FOUND,
          message: 'No valid company found',
        });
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
  getUserNoGroupListByCompanyValidation,
  getUserNoGroupListByCompany,
};
