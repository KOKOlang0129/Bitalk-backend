require('dotenv').config();
const mongoose = require('mongoose');
const { User, UserTypeEnum } = require('./user.model');
const { Conversation } = require('./conversation.model');

const MessageTypeEnum = Object.freeze(
  {
    PRIVATE: 0, // User
    GROUP: 1, // Guider
  },
  { _id: false }
);

const SenderObjectSchema = new mongoose.Schema({
  username: {
    type: String,
    trim: true,
    index: true,
    comment: 'Tên đăng nhập',
  },
  name: {
    type: String,
    trim: true,
    index: true,
    comment: 'Tên',
  },
  userType: {
    type: Number,
    enum: Object.values(UserTypeEnum),
    default: UserTypeEnum.USER,
    comment: 'Loại người dùng',
    index: true,
  },
});

const receiverObjectSchema = new mongoose.Schema({
  username: {
    type: String,
    trim: true,
    index: true,
    comment: 'Tên đăng nhập',
  },
  name: {
    type: String,
    trim: true,
    index: true,
    comment: 'Tên',
  },
  userType: {
    type: Number,
    enum: Object.values(UserTypeEnum),
    default: UserTypeEnum.USER,
    comment: 'Loại người dùng',
    index: true,
  },
});

const ConversationObjectSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true,
    comment: 'Tên cuộc hội thoại',
  },
  hostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
    comment: '_id user',
  },
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    index: true,
    comment: '_id công ty',
  },
});

const MessageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      comment: '_id người gửi',
    },
    senderObject: {
      type: SenderObjectSchema,
      comment: 'Save sender data on creating for search',
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      comment: '_id người nhận',
    },
    receiverObject: {
      type: receiverObjectSchema,
      comment: 'Save receiver data on creating for search',
    },
    id: {
      type: String,
      trim: true,
      unique: true,
      comment: 'Id tin nhắn',
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      index: true,
      comment: 'id cuộc hội thoại',
    },
    conversationObject: {
      type: ConversationObjectSchema,
      comment: 'Save conversation data on creating for search',
    },
    content: {
      type: String,
      required: true,
      index: true,
      comment: 'Nội dung tin nhắn',
    },
    contentNoAccent: {
      type: String,
      index: true,
      comment: 'Nội dung tin nhắn cho chức năng tìm kiếm',
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
      comment: 'Thời gian gửi',
    },
    editTimestamp: {
      type: Date,
      default: Date.now,
      index: true,
      comment: 'Thời gian sửa',
    },
    messageType: {
      type: Number,
      enum: Object.values(MessageTypeEnum),
      default: MessageTypeEnum.PRIVATE,
      comment: 'Loại tin nhắn',
      index: true,
    },
    mainLanguageCode: {
      type: String,
      trim: true,
      comment: 'Mã ngôn ngữ chính',
    },
    mainLanguageContent: {
      type: String,
      trim: true,
      comment: 'Nội dung tin nhắn chính',
    },
    guestLanguageCode: {
      type: String,
      trim: true,
      comment: 'Mã ngôn ngữ khách',
    },
    guestLanguageContent: {
      type: String,
      trim: true,
      comment: 'Nội dung tin nhắn khách',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

MessageSchema.virtual('sender', {
  ref: 'User',
  localField: 'senderId',
  foreignField: '_id',
  justOne: true,
});

MessageSchema.virtual('receiver', {
  ref: 'User',
  localField: 'receiverId',
  foreignField: '_id',
  justOne: true,
});

MessageSchema.virtual('conversation', {
  ref: 'Conversation',
  localField: 'conversationId',
  foreignField: '_id',
  justOne: true,
});

MessageSchema.pre('save', async function (next) {
  const message = this;

  if (message?.senderId) {
    try {
      const senderObject = await User.findById(message.senderId);
      if (senderObject) message.senderObject = senderObject;
    } catch (err) {
      return next(err);
    }
  }

  if (message?.receiverId) {
    try {
      const receiverObject = await User.findById(message.receiverId);
      if (receiverObject) message.receiverObject = receiverObject;
    } catch (err) {
      return next(err);
    }
  }

  if (message?.conversationId) {
    try {
      const conversationObject = await Conversation.findById(
        message.conversationId
      );
      if (conversationObject) message.conversationObject = conversationObject;
    } catch (err) {
      return next(err);
    }
  }

  next();
});

MessageSchema.methods.toJSON = function () {
  const message = this.toObject({ virtual: true });
  return message;
};

const MessagePopulate = [
  { path: 'sender', select: 'username name age email phone userType' },
  { path: 'receiver', select: 'username name age email phone userType' },
  { path: 'conversation', select: 'name' },
];

const Message = mongoose.model('Message', MessageSchema);

module.exports = { Message, MessageTypeEnum, MessagePopulate };
