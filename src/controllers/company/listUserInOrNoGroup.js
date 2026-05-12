require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { UserCompanyLink, UserCompanyLinkPopulate } = db.userCompanyLink;
const { Conversation } = db.conversation;
const { Participant } = db.participant;
const { User, UserTypeEnum } = db.user;
const { pick } = require('../../utils/utils');

const getUserInOrNoGroupListByCompanyValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  companyId: Joi.string().hex().length(24).optional(),
  conversationId: Joi.string().hex().length(24).required().messages({
    'string.base': 'Conversation ID must be a string',
    'any.only': 'Invalid conversation ID',
  }),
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

const getUserInOrNoGroupListByCompany = async (req, res) => {
  try {
    const user = req.user;
    const { companyId, userType, conversationId } = req.query;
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
      const [conversationIds, participantIdsInCompanyGroup] = await Promise.all(
        [
          Conversation.distinct('_id', { companyId }), // conversationId 一覧を取得
          Participant.distinct('userId', { conversationId }), // グループに所属している userId 一覧を取得
        ]
      );

      if (conversationIds?.length > 0) {
        // グループ所属済みのユーザーを抽出
        const participantIdsInGroup = await Participant.distinct('userId', {
          conversationId: { $in: conversationIds },
        });
        if (participantIdsInGroup?.length > 0) {
          if (userType !== undefined) {
            // グループ未所属で userType を持ち、かつ対象グループ内のユーザーを抽出
            const userIds = await User.distinct('_id', {
              userType,
              $or: [
                { _id: { $nin: participantIdsInGroup } }, // グループ未所属のユーザー
                { _id: { $in: participantIdsInCompanyGroup } }, // グループ所属済みのユーザー
              ],
            });

            // 有効なユーザーがいれば条件を適用
            if (userIds.length > 0) {
              conditions.userId = { $in: userIds };
            }
          } else {
            // グループ未所属のユーザーを抽出
            conditions.$or = [
              { userId: { $nin: participantIdsInGroup } }, // グループ未所属のユーザー
              { userId: { $in: participantIdsInCompanyGroup } }, // グループ所属済みのユーザー
            ];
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
        const [conversationIds, participantIdsInCompanyGroup] =
          await Promise.all([
            Conversation.distinct('_id', {
              companyId: existCompanyLink.companyId,
            }), // conversationId 一覧を取得
            Participant.distinct('userId', { conversationId }), // グループに所属している userId 一覧を取得
          ]);
        if (conversationIds?.length > 0) {
          const participantIdsInGroup = await Participant.distinct('userId', {
            conversationId: { $in: conversationIds },
          });
          if (participantIdsInGroup?.length > 0) {
            if (userType !== undefined) {
              // グループ未所属で userType を持ち、かつ対象グループ内のユーザーを抽出
              const userIds = await User.distinct('_id', {
                userType,
                $or: [
                  { _id: { $nin: participantIdsInGroup } }, // グループ未所属のユーザー
                  { _id: { $in: participantIdsInCompanyGroup } }, // グループ所属済みのユーザー
                ],
              });

              // 有効なユーザーがいれば条件を適用
              if (userIds.length > 0) {
                conditions.userId = { $in: userIds };
              }
            } else {
              conditions.$or = [
                { userId: { $nin: participantIdsInGroup } }, // グループ未所属のユーザー
                { userId: { $in: participantIdsInCompanyGroup } }, // グループ所属済みのユーザー
              ];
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
  getUserInOrNoGroupListByCompanyValidation,
  getUserInOrNoGroupListByCompany,
};
