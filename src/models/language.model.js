require('dotenv').config();
const mongoose = require('mongoose');
// eslint-disable-next-line
const { normalize } = require('../utils/utils');

const LanguageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      index: true,
      required: true,
      comment: 'Tên ngôn ngữ',
    },
    code: {
      type: String,
      trim: true,
      unique: true,
      required: true,
      comment: 'Mã ngôn ngữ',
    },
    note: {
      type: String,
      trim: true,
      comment: 'Ghi chú',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

LanguageSchema.methods.toJSON = function () {
  const language = this.toObject({ virtual: true });
  return language;
};

const LanguagePopulate = [];

const Language = mongoose.model('Language', LanguageSchema);

module.exports = { Language, LanguagePopulate };
