require('dotenv').config();
const mongoose = require('mongoose');

const UserCompanyLinkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      comment: '_id user',
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
      comment: '_id company',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

UserCompanyLinkSchema.index({ userId: 1, companyId: 1 }, { unique: true });

UserCompanyLinkSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

UserCompanyLinkSchema.virtual('company', {
  ref: 'Company',
  localField: 'companyId',
  foreignField: '_id',
  justOne: true,
});

UserCompanyLinkSchema.methods.toJSON = function () {
  const userCompanyLink = this.toObject({ virtual: true });
  return userCompanyLink;
};

const UserCompanyLinkPopulate = [
  { path: 'user', select: 'username name age email phone userType' },
  { path: 'company' },
];

const UserCompanyLink = mongoose.model(
  'UserCompanyLink',
  UserCompanyLinkSchema
);

module.exports = { UserCompanyLink, UserCompanyLinkPopulate };
