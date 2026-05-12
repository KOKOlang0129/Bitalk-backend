require('dotenv').config();
const mongoose = require('mongoose');

const ParticipantSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
      comment: 'id cuộc hội thoại',
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    joinedAt: { type: Date, default: Date.now },
    canChat: { type: Boolean, default: false },
    leftAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

ParticipantSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

ParticipantSchema.virtual('conversation', {
  ref: 'Conversation',
  localField: 'conversationId',
  foreignField: '_id',
  justOne: true,
});

ParticipantSchema.methods.toJSON = function () {
  const participant = this.toObject({ virtual: true });
  return participant;
};

const ParticipantPopulate = [
  { path: 'user', select: 'username name age email phone userType' },
  { path: 'conversation' },
];

const Participant = mongoose.model('Participant', ParticipantSchema);

module.exports = { Participant, ParticipantPopulate };
