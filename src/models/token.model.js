const mongoose = require('mongoose');

const TokenSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, index: true },
    token: { type: String, required: true, index: true },
  },
  {
    timestamps: true,
    expireAfterSeconds: 604800, // 7 days
  }
);

const Token = mongoose.model('Token', TokenSchema);

module.exports = Token;
