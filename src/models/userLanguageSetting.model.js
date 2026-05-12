require('dotenv').config();
const mongoose = require('mongoose');

const UserLanguageSettingSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      comment: '_id người gửi',
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      comment: '_id người nhận',
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      index: true,
      comment: '_id cuộc hội thoại',
    },
    mainLanguageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Language',
      index: true,
      comment: '_id ngôn ngữ chính',
    },
    guestLanguageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Language',
      index: true,
      comment: '_id ngôn ngữ khách',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

UserLanguageSettingSchema.virtual('sender', {
  ref: 'User',
  localField: 'senderId',
  foreignField: '_id',
  justOne: true,
});

UserLanguageSettingSchema.virtual('receiver', {
  ref: 'User',
  localField: 'receiverId',
  foreignField: '_id',
  justOne: true,
});

UserLanguageSettingSchema.virtual('conversation', {
  ref: 'Conversation',
  localField: 'conversationId',
  foreignField: '_id',
  justOne: true,
});

UserLanguageSettingSchema.virtual('mainLanguage', {
  ref: 'Language',
  localField: 'mainLanguageId',
  foreignField: '_id',
  justOne: true,
});

UserLanguageSettingSchema.virtual('guestLanguage', {
  ref: 'Language',
  localField: 'guestLanguageId',
  foreignField: '_id',
  justOne: true,
});

UserLanguageSettingSchema.methods.toJSON = function () {
  const message = this.toObject({ virtual: true });
  return message;
};

const UserLanguageSettingPopulate = [
  //   { path: 'sender', select: 'username name age email phone userType' },
  //   { path: 'receiver', select: 'username name age email phone userType' },
  //   { path: 'conversation', select: 'name' },
  { path: 'mainLanguage', select: 'name code note' },
  { path: 'guestLanguage', select: 'name code note' },
];

const UserLanguageSetting = mongoose.model(
  'UserLanguageSetting',
  UserLanguageSettingSchema
);

module.exports = { UserLanguageSetting, UserLanguageSettingPopulate };
