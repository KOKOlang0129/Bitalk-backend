require('dotenv').config();
const mongoose = require('mongoose');
const { normalize } = require('../utils/utils');

const CompanySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      required: true,
      comment: 'Tên công ty',
    },
    nameNoAccent: {
      type: String,
      trim: true,
      index: true,
      comment: 'Sử dụng cho tìm kiếm theo tên',
    },
    companyOwnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      comment: '_id user',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

CompanySchema.virtual('user', {
  ref: 'User',
  localField: 'companyOwnerId',
  foreignField: '_id',
  justOne: true,
});

CompanySchema.pre('save', async function (next) {
  const company = this;
  company.nameNoAccent = normalize(this.name);
  next();
});

CompanySchema.pre(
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

CompanySchema.methods.toJSON = function () {
  const company = this.toObject({ virtual: true });
  return company;
};

const CompanyPopulate = [
  { path: 'user', select: 'username name age email phone userType' },
];

const Company = mongoose.model('Company', CompanySchema);

module.exports = { Company, CompanyPopulate };
