require('dotenv').config();
const mongoose = require('mongoose');

const TopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      index: true,
      required: true,
      comment: 'Tiêu đề topic',
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      index: true,
      comment: '_id topic cha nếu có',
    },
    level: {
      type: Number,
      index: true,
      comment: 'Level topic VD: 1, 2, 3',
    },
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

TopicSchema.virtual('parent', {
  ref: 'Topic',
  localField: 'parentId',
  foreignField: '_id',
  justOne: true,
});

// TopicSchema.virtual('content', {
//   ref: 'TopicContent',
//   localField: '_id',
//   foreignField: 'topicIds',
//   justOne: false,
// });

TopicSchema.methods.toJSON = function () {
  const topic = this.toObject({ virtual: true });
  return topic;
};

const TopicPopulate = [{ path: 'parent' }];

const Topic = mongoose.model('Topic', TopicSchema);

module.exports = { Topic, TopicPopulate };
