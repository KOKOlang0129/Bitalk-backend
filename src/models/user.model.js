const mongoose = require('mongoose');
const { normalize } = require('../utils/utils');

// ユーザー種別
const UserTypeEnum = Object.freeze(
  {
    USER: 0, // User
    GUIDER: 1, // Guider
    ADMIN: 2, // Admin
    SUPER_ADMIN: 3, // Super Admin
  },
  { _id: false }
);

// 性別種別
// eslint-disable-next-line
const GenderEnum = Object.freeze(
  {
    MALE: 0, // nam
    FEMALE: 1, // 女性
    OTHER: 2, // その他
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      trim: true,
      unique: true,
      required: true,
      comment: 'Tên đăng nhập',
    },
    // REQ-Y-01: password is optional for ID-only guest mode (tourists, disaster relief).
    password: { type: String, trim: true, comment: 'パスワード（IDのみモードでは未設定）' },
    // REQ-Y-01: authentication mode for accounts. Defaults preserve legacy behavior.
    //   'id_password' : username + password (default)
    //   'id_only'     : username only (guest convenience mode)
    authMode: {
      type: String,
      enum: ['id_password', 'id_only'],
      default: 'id_password',
      comment: '認証方式（REQ-Y-01）',
    },
    // REQ-Y-02: time-limited usage — all three methods coexist per design.
    validUntil: { type: Date, comment: '有効期限（REQ-Y-02 A方式）' },
    oneTimeQR: {
      token: { type: String },
      expiresInHours: { type: Number, default: 24 },
      firstLoginAt: { type: Date },
      consumed: { type: Boolean, default: false },
    },
    isExpired: { type: Boolean, default: false, comment: '手動失効フラグ（REQ-Y-02 C方式）' },
    name: {
      type: String,
      trim: true,
      required: true,
      comment: 'Tên',
    },
    nameNoAccent: { type: String, index: true, trim: true }, // For search utf8
    // REQ-Y-03: age / email / phone are optional for guest users.
    // Sparse unique indexes allow multiple null values to coexist.
    age: { type: Number, comment: 'Tuổi' },
    email: { type: String, trim: true, unique: true, sparse: true },
    phone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
      comment: 'Số điện thoại',
    },
    userType: {
      type: Number,
      enum: Object.values(UserTypeEnum),
      default: UserTypeEnum.USER,
      comment: 'Loại người dùng',
      index: true,
    },
    userLanguageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Language',
      index: true,
      comment: '_id ngôn ngữ',
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      comment: '_id user',
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

UserSchema.virtual('userCompanyLink', {
  ref: 'UserCompanyLink',
  localField: '_id',
  foreignField: 'userId',
  justOne: true,
});

UserSchema.virtual('language', {
  ref: 'Language',
  localField: 'userLanguageId',
  foreignField: '_id',
  justOne: true,
});

UserSchema.pre('save', async function (next) {
  const employee = this;
  employee.nameNoAccent = normalize(this.name);
  employee.creatorId = normalize(this._id);
  next();
});

UserSchema.pre(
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

UserSchema.methods.toJSON = function () {
  const user = this.toObject({ virtual: true });
  delete user.password;
  return user;
};

const UserPopulate = [
  {
    path: 'userCompanyLink',
    populate: {
      path: 'company',
    },
  },
  {
    path: 'language',
  },
];

const User = mongoose.model('User', UserSchema);

module.exports = { User, UserTypeEnum, UserPopulate };
