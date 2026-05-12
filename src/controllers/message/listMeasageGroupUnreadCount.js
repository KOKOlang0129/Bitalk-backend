const { default: mongoose } = require('mongoose');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Notification } = db.notification;

const getUnreadMessagesCountByConversation = async (req, res) => {
  try {
    const userId = req.user._id;

    const items = await Notification.aggregate([
      {
        $match: {
          receiverId: new mongoose.Types.ObjectId(userId),
          conversationId: { $ne: null },
        },
      }, // グループのみ取得
      // {
      //   $lookup: {
      //     from: 'conversations', // Groups テーブルと結合してグループ情報を取得
      //     localField: 'conversationId',
      //     foreignField: '_id',
      //     as: 'conversation',
      //   },
      // },
      // {
      //   $unwind: { path: "$conversation", preserveNullAndEmptyArrays: true } // conversation を配列からオブジェクトへ変換
      // },
      {
        $project: {
          _id: 0,
          conversationId: 1,
          // conversation: { name: "$conversation.name" }, // グループ情報を取得
          has_new_message: 1,
          last_message_at: 1,
        },
      },
      { $sort: { last_message_at: -1 } }, // 最新メッセージ順にソート
    ]);

    res.status(StatusCodes.OK).json({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: { items },
    });
  } catch (error) {
    console.error('Error fetching unread messages count:', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = {
  getUnreadMessagesCountByConversation,
};
