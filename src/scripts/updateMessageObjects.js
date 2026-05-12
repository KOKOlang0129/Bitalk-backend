require('dotenv').config();
const mongoose = require('mongoose');
const dbConfig = require('../config/db.config');
const { Message } = require('../models/message.model');
const { User } = require('../models/user.model');
const { Conversation } = require('../models/conversation.model');

const CONNECTION_STRING = `${dbConfig.URI}`;
const clientOptions = {
  dbName: dbConfig.DB_NAME,
  maxPoolSize: 50,
};

const run = async () => {
  try {
    await mongoose.connect(CONNECTION_STRING, clientOptions);
    console.log('✅ Connected to database');

    const messages = await Message.find({});
    console.log(`📦 Found ${messages.length} messages`);

    for (const message of messages) {
      const update = {};

      if (message.senderId) {
        const sender = await User.findById(message.senderId);
        if (sender) {
          update.senderObject = {
            username: sender.username,
            name: sender.name,
            userType: sender.userType,
          };
        }
      }

      if (message.receiverId) {
        const receiver = await User.findById(message.receiverId);
        if (receiver) {
          update.receiverObject = {
            username: receiver.username,
            name: receiver.name,
            userType: receiver.userType,
          };
        }
      }

      if (message.conversationId) {
        const conversation = await Conversation.findById(message.conversationId);
        if (conversation) {
          update.conversationObject = {
            name: conversation.name,
            hostId: conversation.hostId,
            companyId: conversation.companyId,
          };
        }
      }

      if (Object.keys(update).length > 0) {
        await Message.updateOne({ _id: message._id }, { $set: update });
        console.log(`✅ Updated message: ${message._id}`);
      }
    }

    console.log('🎉 Done updating all messages');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
};

run();
