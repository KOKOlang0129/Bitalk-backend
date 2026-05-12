const mongoose = require('mongoose');

const DeviceTypeEnum = ['Mobile', 'Desktop', 'Tablet', 'Other'];

const UserObjectSchema = new mongoose.Schema({
  username: { type: String, index: true, trim: true },
  nameNoAccent: { type: String, index: true, trim: true },
  name: { type: String, index: true, trim: true },
  email: { type: String, index: true, trim: true },
  phone: { type: String, index: true, trim: true },
});

const DeviceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      required: true,
      comment: '_id user chủ của thiết bị này',
    },
    userObject: {
      type: UserObjectSchema,
      comment: 'For search user',
    },
    deviceId: {
      type: String,
      required: true,
      index: true,
      comment: 'Mã thiết bị được lưu trên localStorage',
    },
    deviceType: {
      type: String,
      enum: DeviceTypeEnum,
      default: 'Other',
      comment: 'Loại thiết bị',
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
      comment: 'Thời điểm cuối cùng thiết bị này login',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      comment: 'Thông tin thêm về thiết bị: UserAgent, OS, Browser version...',
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

DeviceSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

const DevicePopulate = [{ path: 'user', select: 'username name userType' }];

const Device = mongoose.model('Device', DeviceSchema);

module.exports = { Device, DevicePopulate, DeviceTypeEnum };
