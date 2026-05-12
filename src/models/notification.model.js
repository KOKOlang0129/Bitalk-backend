require('dotenv').config();
const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      comment: '_id người gửi',
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      index: true,
      comment: 'id cuộc hội thoại',
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      required: true,
      comment: '_id người nhận',
    },
    has_new_message: {
      type: Boolean,
      default: false,
      comment: 'Trạng thái tin nhắn true khi có tin nhắn mới flase khi đã đọc',
    },
    last_message_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

NotificationSchema.virtual('receiver', {
  ref: 'User',
  localField: 'receiverId',
  foreignField: '_id',
  justOne: true,
});

NotificationSchema.virtual('conversation', {
  ref: 'Conversation',
  localField: 'conversationId',
  foreignField: '_id',
  justOne: true,
});

NotificationSchema.virtual('sender', {
  ref: 'User',
  localField: 'senderId',
  foreignField: '_id',
  justOne: true,
});

NotificationSchema.methods.toJSON = function () {
  const notification = this.toObject({ virtual: true });
  return notification;
};

const NotificationPopulate = [
  { path: 'receiver', select: 'name' },
  { path: 'sender', select: 'name ' },
  { path: 'conversation', select: 'name ' },
];

const Notification = mongoose.model('Notification', NotificationSchema);

module.exports = { Notification, NotificationPopulate };
