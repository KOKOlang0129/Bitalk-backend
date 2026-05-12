require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { ObjectId } = require('mongoose').Types;
const { Participant } = db.participant;
const { UserTypeEnum } = db.user;
const { pick } = require('../../utils/utils');

const getParticipantValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  conversationId: Joi.string().hex().length(24).optional(),
  isAll: Joi.boolean().optional(),
  // for sort
  sort: Joi.number().integer().optional(),
});

const getParticipant = async (req, res) => {
  try {
    const user = req.user;
    const { conversationId, isAll } = req.query;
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
      userId: { $ne: new ObjectId(user._id) },
    };

    if (conversationId)
      conditions.conversationId = new ObjectId(conversationId);
    else {
      const conversation = await Participant.findOne({
        userId: user._id,
      });
      if (conversation) {
        conditions.conversationId = new ObjectId(conversation.conversationId);
      } else {
        return res.status(StatusCodes.NOT_FOUND).send({
          status: StatusCodes.NOT_FOUND,
          message: ReasonPhrases.NOT_FOUND,
        });
      }
    }

    const pipeline = [
      { $match: conditions },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' }, // user を配列からオブジェクトへ変換
    ];

    if (!isAll) {
      const userType = user?.userType;
      if (userType === UserTypeEnum.USER) {
        pipeline.push({
          $match: { 'user.userType': UserTypeEnum.GUIDER },
        });
      } else if (userType === UserTypeEnum.GUIDER) {
        pipeline.push({
          $match: { 'user.userType': UserTypeEnum.USER },
        });
      }
    }

    pipeline.push(
      { $sort: { _id: sortById } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          'user.password': 0, // password は返却しない
        },
      }
    );

    // 総件数カウント用のパイプラインを作成 (sort/skip/limit 不要)
    const pipelineTotal = [...pipeline.slice(0, 4), { $count: 'total' }];

    const [total, items] = await Promise.all([
      Participant.aggregate(pipelineTotal), // レコード件数をカウント
      Participant.aggregate(pipeline), // participants の一覧を取得
    ]);

    const totalCount = total.length > 0 ? total[0].total : 0;
    const hasNextPage = page * limit < totalCount;

    res.send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: {
        items,
        pagination: {
          page,
          limit,
          hasNextPage,
          total: totalCount,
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
  getParticipantValidation,
  getParticipant,
};
