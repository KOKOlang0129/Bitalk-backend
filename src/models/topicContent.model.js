require('dotenv').config();
const mongoose = require('mongoose');

const TopicContentSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      trim: true,
      index: true,
      required: true,
      comment: 'nội dung',
    },
    topicIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic',
        index: true,
        comment: '_id topic',
      },
    ],
    deviceId: {
      type: String,
      required: true,
      index: true,
      comment: 'Mã deviceId',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

TopicContentSchema.virtual('topics', {
  ref: 'Topic',
  localField: 'topicIds',
  foreignField: '_id',
  justOne: false,
});

TopicContentSchema.methods.toJSON = function () {
  const topicContent = this.toObject({ virtual: true });
  return topicContent;
};

const TopicContentPopulate = [{ path: 'topics', select: 'title' }];

const TopicContent = mongoose.model('TopicContent', TopicContentSchema);

module.exports = { TopicContent, TopicContentPopulate };
