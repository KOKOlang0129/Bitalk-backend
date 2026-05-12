require('dotenv').config();
const mongoose = require('mongoose');
const { normalize } = require('../utils/utils');

const ConversationSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      trim: true,
      unique: true,
      comment: 'Id cuộc hội thoại',
    },
    name: {
      type: String,
      trim: true,
      comment: 'Tên cuộc hội thoại',
    },
    nameNoAccent: {
      type: String,
      trim: true,
      index: true,
      comment: 'Sử dụng cho tìm kiếm theo tên',
    },
    // REQ-Y-04: legacy single-host pointer kept for backward compatibility.
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      comment: '_id user (主担当ガイド・後方互換用)',
    },
    // REQ-Y-04: multiple guides per group. hostId is always included here.
    hostIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      index: true,
      comment: '複数ガイド対応（REQ-Y-04）',
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
      comment: '_id công ty',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

ConversationSchema.virtual('author', {
  ref: 'User',
  localField: 'hostId',
  foreignField: '_id',
  justOne: true,
});

// REQ-Y-04: populate the full hosts list as User docs.
ConversationSchema.virtual('hosts', {
  ref: 'User',
  localField: 'hostIds',
  foreignField: '_id',
  justOne: false,
});

ConversationSchema.virtual('company', {
  ref: 'Company',
  localField: 'companyId',
  foreignField: '_id',
  justOne: true,
});

ConversationSchema.virtual('participants', {
  ref: 'Participant',
  localField: '_id',
  foreignField: 'conversationId',
  justOne: false,
});

ConversationSchema.pre('save', async function (next) {
  const conversation = this;
  conversation.nameNoAccent = normalize(this.name);
  // REQ-Y-04: ensure hostId is always inside hostIds.
  if (conversation.hostId) {
    if (!Array.isArray(conversation.hostIds)) conversation.hostIds = [];
    const has = conversation.hostIds.some(
      (id) => id && id.toString() === conversation.hostId.toString()
    );
    if (!has) conversation.hostIds.unshift(conversation.hostId);
  }
  next();
});

ConversationSchema.pre(
  [
    'update',
    'updateOne',
    'updateMany',
    'findOneAndUpdate',
    'findByIdAndUpdate',
  ],
  function (next) {
    const update = this.getUpdate();
    if (update.name) {
      update.nameNoAccent = normalize(update.name);
    }
    next();
  }
);

ConversationSchema.methods.toJSON = function () {
  const conversation = this.toObject({ virtual: true });
  return conversation;
};

const ConversationPopulate = [
  { path: 'author', select: 'username name age email phone userType' },
  { path: 'hosts', select: 'username name age email phone userType' },
  { path: 'company' },
  {
    path: 'participants',
    populate: {
      path: 'user',
      select: 'username name age email phone userType',
    },
  },
];

const Conversation = mongoose.model('Conversation', ConversationSchema);

module.exports = { Conversation, ConversationPopulate };
