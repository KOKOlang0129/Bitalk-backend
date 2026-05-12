const mongoose = require('mongoose');

const TenantLanguageConfigSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      unique: true,
      index: true,
    },
    languages: [
      {
        languageId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Language',
          required: true,
        },
        displayOrder: {
          type: Number,
          default: 0,
        },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

TenantLanguageConfigSchema.virtual('company', {
  ref: 'Company',
  localField: 'companyId',
  foreignField: '_id',
  justOne: true,
});

TenantLanguageConfigSchema.virtual('languages.language', {
  ref: 'Language',
  localField: 'languages.languageId',
  foreignField: '_id',
  justOne: true,
});

const TenantLanguageConfigPopulate = [
  { path: 'languages.language', select: 'name code note' },
  { path: 'company', select: 'name' },
];

const TenantLanguageConfig = mongoose.model(
  'TenantLanguageConfig',
  TenantLanguageConfigSchema
);

module.exports = { TenantLanguageConfig, TenantLanguageConfigPopulate };
