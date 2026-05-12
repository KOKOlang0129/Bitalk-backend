require('dotenv').config();
const express = require('express');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = express();
// Use HTTPS for socket if cert files exist (paired with src/index.js setup).
const certPath = path.resolve(__dirname, '../certs/server.crt');
const keyPath = path.resolve(__dirname, '../certs/server.key');
const server = (fs.existsSync(certPath) && fs.existsSync(keyPath))
  ? https.createServer({ cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath) }, app)
  : http.createServer(app);

// Defensive: swallow client TCP errors (ECONNRESET/EPIPE) so a misbehaving
// client cannot crash the entire socket server. Without this, Node 24
// re-throws unhandled 'error' events on raw sockets to the top level.
server.on('clientError', (err, socket) => {
  if (socket && !socket.destroyed) socket.destroy();
});
server.on('connection', (socket) => {
  socket.on('error', () => {});
});
process.on('uncaughtException', (err) => {
  if (err && (err.code === 'ECONNRESET' || err.code === 'EPIPE')) {
    console.warn('[socket-server] swallowed', err.code);
    return;
  }
  console.error('[socket-server] uncaughtException', err);
});
const io = socketIo(server, {
  cors: {
    origin: [
      process.env.URL_CHAT || 'http://localhost:3003',
      'http://localhost:3003',
      'http://localhost:3000',
      'http://103.179.45.21:3003',
      'http://103.179.45.21:3000',
      'https://localhost:3003',
      'https://localhost:3000',
      'https://103.179.45.21:3003',
      'https://103.179.45.21:3000',
    ],
    credentials: true,
  },
});

const dbConfig = require('../src/config/db.config');
const db = require('../src/models');
const {
  messageGroupValidationSchema,
  joinConversationValidationSchema,
  messagePrivateValidationSchema,
  messageAudioPrivateValidationSchema,
  messageAudioGroupValidationSchema,
} = require('../src/validations');
const { snowflake } = require('../src/services/snowflake.service');
const {
  translateText,
  translateToMultiple,
} = require('../src/services/translate.service.gemini');
const {
  googelClouldTranscribeAudio,
} = require('../src/services/googleCloudSpeechToText.service');
// const { User } = db.user;
const { Message, MessageTypeEnum } = db.message;
// eslint-disable-next-line
const { Conversation } = db.conversation;
// eslint-disable-next-line
const { Participant } = db.participant;
const { Notification } = db.notification;

const CONNECTION_STRING = `${dbConfig.URI}`;
const clientOptions = {
  dbName: dbConfig.DB_NAME,
  maxPoolSize: 50,
};

// 静的ファイル配信用のミドルウェア
app.use(express.static('public'));

// userId と socketId の対応情報を保持
const userSocketMap = new Map();

// Middleware new
io.use((socket, next) => {
  const token = socket.handshake.headers.authorization;
  if (!token) {
    const err = new Error('Authentication error');
    return next(err);
  }
  jwt.verify(token, process.env.JWT_ACCESS_SECRET, (err, user) => {
    if (err) {
      const err = new Error('Authentication error');
      return next(err);
    }
    socket.user = user;
    userSocketMap.set(user._id, socket.id);
    console.log(`Socket ${socket.id} has been authenticated with userId: ${user._id}`);
    next();
  });
});

// クライアントからの接続イベントを購読
io.on('connection', (socket) => {
  console.log('新規ユーザー接続:', socket.id);

  // ユーザーが入力中のイベントを購読
  socket.on('typing', ({ conversationId, receiverId }) => {
    const userId = socket.user._id;

    if (conversationId) {
      // conversationId がある場合 → グループ内で入力中
      socket.to(conversationId).emit('userTyping', {
        userId,
        conversationId,
      });
    } else if (receiverId) {
      // receiverId がある場合 → 個別チャットで入力中
      const receiverSocketId = userSocketMap.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('userTyping', {
          userId,
          receiverId
        });
      }
    }
  });

  // ユーザーが入力を停止したイベントを購読
  socket.on('stopTyping', ({ conversationId, receiverId }) => {
    const userId = socket.user._id;

    if (conversationId) {
      socket.to(conversationId).emit('userStopTyping', {
        userId,
        conversationId,
      });
    } else if (receiverId) {
      const receiverSocketId = userSocketMap.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('userStopTyping', {
          userId,
          receiverId
        });
      }
    }
  });

  // // ユーザーログイン時に通知を送信
  // socket.on('InitNotificationPrivate', async () => {
  //   const receiverId = socket?.user?._id;

  //   if (!receiverId || !userSocketMap.has(receiverId)) return;

  //   const receiverSocketId = userSocketMap.get(receiverId);

  //   try {
  //     const notifications = await Notification.find({
  //       receiverId,
  //       has_new_message: true,
  //     });

  //     if (!notifications.length) return;

  //     const groupNotifications = [];
  //     const privateNotifications = [];

  //     for (const notify of notifications) {
  //       const payload = {
  //         lastMessageAt: notify.last_message_at,
  //         has_new_message: notify.has_new_message,
  //       };

  //       if (notify.conversationId) {
  //         groupNotifications.push({
  //           conversationId: notify.conversationId,
  //           ...payload,
  //         });
  //       } else if (notify.senderId) {
  //         privateNotifications.push({
  //           senderId: notify.senderId,
  //           ...payload,
  //         });
  //       }
  //     }

  //     if (groupNotifications.length > 0) {
  //       io.to(receiverSocketId).emit(
  //         'receiveGroupNotification',
  //         groupNotifications
  //       );
  //     }

  //     if (privateNotifications.length > 0) {
  //       io.to(receiverSocketId).emit(
  //         'receivePrivateNotification',
  //         privateNotifications
  //       );
  //     }
  //   } catch (err) {
  //     console.error('初期通知送信エラー:', err);
  //   }
  // });

  // 会話参加イベントを購読
  socket.on('joinConversation', async (data) => {
    const userId = socket.user._id;
    if (userId) data.userId = userId;
    // Validate
    const { error, value } = joinConversationValidationSchema.validate(data);
    if (error) {
      console.error('バリデーションエラー:', error.details);
      // クライアントへエラー応答を返す
      return socket.emit('errorMessage', { message: error.details[0].message });
    }

    const { conversationId } = value; // request body

    const participant = await Participant.findOne({ conversationId, userId });

    if (!participant || !participant.canChat) {
      return socket.emit('errorMessage', {
        message: 'You do not have permission to access this conversation',
      });
    }

    socket.join(conversationId);
    console.log(`User ${userId} joined room ${conversationId}`);
  });

  // クライアントからのグループメッセージ送信イベントを購読
  socket.on('sendGroupMessage', async (data) => {
    const senderId = socket.user._id;
    if (senderId) data.senderId = senderId;

    // Validate
    const { error, value } = messageGroupValidationSchema.validate(data);
    if (error) {
      console.error('バリデーションエラー:', error.details);
      // クライアントへエラー応答を返す
      return socket.emit('errorMessage', { message: error.details[0].message });
    }

    const { conversationId, content, mainLanguageCode, guestLanguageCode } =
      value; // request body

    const participant = await Participant.findOne({
      conversationId,
      userId: senderId,
    });

    if (!participant || !participant.canChat) {
      return socket.emit('errorMessage', {
        message: 'You do not have permission to access this conversation',
      });
    }

    const options = {
      id: snowflake.generate(), // メッセージ用の一意な ID を生成
      senderId,
      content,
      messageType: MessageTypeEnum.GROUP,
      conversationId,
    };

    // Latency fix (optimistic delivery, group): emit immediately, translate
    // in background, push update event when translation lands.
    if (mainLanguageCode) options.mainLanguageCode = mainLanguageCode;
    if (guestLanguageCode) options.guestLanguageCode = guestLanguageCode;

    const newMessage = new Message(options);
    const message = await newMessage.save();
    if (!message) return;

    const lastMessageAt = new Date();
    const messageObj = message.toObject ? message.toObject() : { ...message };
    messageObj.translationPending = !!(mainLanguageCode || guestLanguageCode);
    io.to(conversationId).emit('receiveGroupMessage', { message: messageObj });

    // Background translation for the group message.
    if (mainLanguageCode || guestLanguageCode) {
      const targets = [];
      if (mainLanguageCode) targets.push(mainLanguageCode);
      if (guestLanguageCode && mainLanguageCode && guestLanguageCode !== mainLanguageCode) {
        targets.push(guestLanguageCode);
      }
      translateToMultiple(content, mainLanguageCode, targets)
        .then(async (translations) => {
          const update = {};
          if (mainLanguageCode && translations[mainLanguageCode]) {
            update.mainLanguageContent = translations[mainLanguageCode];
          }
          if (guestLanguageCode && translations[guestLanguageCode]) {
            update.guestLanguageContent = translations[guestLanguageCode];
          }
          if (Object.keys(update).length) {
            await Message.updateOne({ _id: message._id }, { $set: update });
            // Include codes so each client can pick the right translation
            // for their main language.
            io.to(conversationId).emit('messageTranslated', {
              messageId: message._id,
              mainLanguageCode,
              guestLanguageCode,
              ...update,
            });
          }
        })
        .catch((e) => console.error('[group translate background]', e?.message || e));
    }

    if (message) {
      // Continue with original notification flow below.

      // グループ全員へ通知を送信
      const groupMembers = await Participant.distinct('userId', {
        conversationId,
        userId: { $ne: senderId }, // 通知の宛先から送信者を除外
      });

      if (groupMembers?.length > 0) {
        // bulk operations のリストを作成
        const bulkOperations = groupMembers.map((memberId) => ({
          updateOne: {
            filter: { receiverId: memberId, conversationId },
            update: {
              $set: { has_new_message: true, last_message_at: lastMessageAt },
            },
            upsert: true, // 該当レコードがなければ新規作成
          },
        }));

        // bulkWrite でグループ内の全ユーザーを一括更新
        const notificationResult = await Notification.bulkWrite(bulkOperations);

        // socket.io 経由で通知を送信
        if (notificationResult) {
          // io.to(conversationId).emit('receiveGroupNotification', {
          //   conversationId,
          //   lastMessageAt,
          //   has_new_message: true,
          // });

          const participants = await Participant.find({
            conversationId,
            userId: { $ne: senderId },
          });

          if (participants.length > 0) {
            participants.forEach((user) => {
              const receiverSocketId = userSocketMap.get(
                user.userId.toString()
              );
              if (receiverSocketId) {
                io.to(receiverSocketId).emit('receiveGroupNotification', {
                  conversationId,
                  lastMessageAt,
                  has_new_message: true,
                });
              }
            });
          }
        }
      }
    }
  });

  // 音声でグループへメッセージを送信
  socket.on('sendGroupMessageAudio', async (data) => {
    try {
      const senderId = socket.user._id;
      if (senderId) data.senderId = senderId;

      // Validate
      const { error, value } = messageAudioGroupValidationSchema.validate(data);
      if (error) {
        console.error('バリデーションエラー:', error.details);
        // クライアントへエラー応答を返す
        return socket.emit('errorMessage', {
          message: error.details[0].message,
        });
      }

      const {
        conversationId,
        audioBuffer,
        mainLanguageCode,
        guestLanguageCode,
      } = value; // request body

      const participant = await Participant.findOne({
        conversationId,
        userId: senderId,
      });

      if (!participant || !participant.canChat) {
        return socket.emit('errorMessage', {
          message: 'You do not have permission to access this conversation',
        });
      }

      // const transcript = await transcribeAudio(audioBuffer, mainLanguageCode);
      const transcript = await googelClouldTranscribeAudio(
        audioBuffer,
        mainLanguageCode
      );

      if (!transcript) {
        // クライアントへエラー応答を返す
        return socket.emit('errorMessage', { message: 'Audio processing error' });
      }

      // 結果をクライアントへ返却
      if (transcript) {
        const options = {
          id: snowflake.generate(), // メッセージ用の一意な ID を生成
          senderId,
          content: transcript,
          messageType: MessageTypeEnum.GROUP,
          conversationId,
        };

        if (mainLanguageCode) {
          options.mainLanguageCode = mainLanguageCode;
          const textTranslated = await translateText(
            options.content,
            mainLanguageCode
            // mainLanguageCode
          );
          if (textTranslated) options.mainLanguageContent = textTranslated;
        }

        if (guestLanguageCode) {
          options.guestLanguageCode = guestLanguageCode;
          if (mainLanguageCode) {
            const textTranslated = await translateText(
              options.content,
              guestLanguageCode,
              mainLanguageCode
            );
            options.guestLanguageContent = textTranslated;
          }
        }

        const newMessage = new Message(options);

        const message = await newMessage.save();

        if (message) {
          const lastMessageAt = new Date();
          // 会話参加者全員へメッセージを送信
          io.to(conversationId).emit('receiveGroupMessage', {
            message,
          });

          // グループ全員へ通知を送信
          const groupMembers = await Participant.distinct('userId', {
            conversationId,
            userId: { $ne: senderId }, // 通知の宛先から送信者を除外
          });

          if (groupMembers?.length > 0) {
            // bulk operations のリストを作成
            const bulkOperations = groupMembers.map((memberId) => ({
              updateOne: {
                filter: { receiverId: memberId, conversationId },
                update: {
                  $set: {
                    has_new_message: true,
                    last_message_at: lastMessageAt,
                  },
                },
                upsert: true, // 該当レコードがなければ新規作成
              },
            }));

            // bulkWrite でグループ内の全ユーザーを一括更新
            const notificationResult = await Notification.bulkWrite(
              bulkOperations
            );

            // socket.io 経由で通知を送信
            if (notificationResult) {
              // io.to(conversationId).emit('receiveGroupNotification', {
              //   conversationId,
              //   lastMessageAt,
              //   has_new_message: true,
              // });

              const participants = await Participant.find({
                conversationId,
                userId: { $ne: senderId },
              });

              if (participants.length > 0) {
                participants.forEach((user) => {
                  const receiverSocketId = userSocketMap.get(
                    user.userId.toString()
                  );
                  if (receiverSocketId) {
                    io.to(receiverSocketId).emit('receiveGroupNotification', {
                      conversationId,
                      lastMessageAt,
                      has_new_message: true,
                    });
                  }
                });
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('❌ 音声処理エラー:', error);
      socket.emit('errorMessage', { message: 'Audio processing error' });
    }
  });

  // クライアントからの個別メッセージ送信イベントを購読
  socket.on('sendPrivateMessage', async (data) => {
    const senderId = socket.user._id;
    if (senderId) data.senderId = senderId;

    // Validate
    const { error, value } = messagePrivateValidationSchema.validate(data);
    if (error) {
      console.error('バリデーションエラー:', error.details);
      // クライアントへエラー応答を返す
      return socket.emit('errorMessage', { message: error.details[0].message });
    }

    const { receiverId, content, mainLanguageCode, guestLanguageCode } = value; // request body

    const options = {
      id: snowflake.generate(), // メッセージ ID。DB に保存する場合に使用
      senderId,
      receiverId,
      content,
    };

    // Latency fix (optimistic delivery): save the message FIRST without
    // translation, emit it immediately to both sides so the chat feels
    // instant, then run translation and push an update event when done.
    if (mainLanguageCode) options.mainLanguageCode = mainLanguageCode;
    if (guestLanguageCode) options.guestLanguageCode = guestLanguageCode;

    const newMessage = new Message(options);
    const message = await newMessage.save();
    if (!message) return;

    const lastMessageAt = new Date();
    const receiverSocketId = userSocketMap.get(receiverId);
    const senderSocketId = userSocketMap.get(senderId);

    // 1. Immediate emit with original content + translationPending flag.
    const messageObj = message.toObject ? message.toObject() : { ...message };
    messageObj.translationPending = !!(mainLanguageCode || guestLanguageCode);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('receivePrivateMessage', { message: messageObj });
    }
    if (senderSocketId) {
      io.to(senderSocketId).emit('receivePrivateMessage', { message: messageObj });
    }

    // 2. Notification (synchronous, fast).
    const notification = await Notification.findOneAndUpdate(
      { receiverId, senderId },
      { $set: { has_new_message: true, last_message_at: lastMessageAt } },
      { upsert: true, new: true }
    );
    if (notification && receiverSocketId) {
      io.to(receiverSocketId).emit('receivePrivateNotification', {
        senderId,
        lastMessageAt,
        has_new_message: true,
      });
    }

    // 3. Translate in background and push update.
    if (mainLanguageCode || guestLanguageCode) {
      const targets = [];
      if (mainLanguageCode) targets.push(mainLanguageCode);
      if (guestLanguageCode && mainLanguageCode && guestLanguageCode !== mainLanguageCode) {
        targets.push(guestLanguageCode);
      }
      try {
        const translations = await translateToMultiple(content, mainLanguageCode, targets);
        const update = {};
        if (mainLanguageCode && translations[mainLanguageCode]) {
          update.mainLanguageContent = translations[mainLanguageCode];
        }
        if (guestLanguageCode && translations[guestLanguageCode]) {
          update.guestLanguageContent = translations[guestLanguageCode];
        }
        if (Object.keys(update).length) {
          await Message.updateOne({ _id: message._id }, { $set: update });
          const payload = {
            messageId: message._id,
            mainLanguageCode,
            guestLanguageCode,
            ...update,
          };
          if (receiverSocketId) {
            io.to(receiverSocketId).emit('messageTranslated', payload);
          }
          if (senderSocketId) {
            io.to(senderSocketId).emit('messageTranslated', payload);
          }
        }
      } catch (e) {
        console.error('[translate background] failed:', e?.message || e);
      }
    }
  });

  // 音声で個別メッセージを送信
  socket.on('sendPrivateMessageAudio', async (data) => {
    try {
      const senderId = socket.user._id;
      if (senderId) data.senderId = senderId;

      // Validate
      const { error, value } =
        messageAudioPrivateValidationSchema.validate(data);
      if (error) {
        console.error('バリデーションエラー:', error.details);
        // クライアントへエラー応答を返す
        return socket.emit('errorMessage', {
          message: error.details[0].message,
        });
      }

      const { receiverId, audioBuffer, mainLanguageCode, guestLanguageCode } =
        value; // request body

      // const transcript = await transcribeAudio(audioBuffer, mainLanguageCode);
      const transcript = await googelClouldTranscribeAudio(
        audioBuffer,
        mainLanguageCode
      );

      if (!transcript) {
        // クライアントへエラー応答を返す
        return socket.emit('errorMessage', { message: 'Audio processing error' });
      }

      const options = {
        id: snowflake.generate(), // メッセージ ID。DB に保存する場合に使用
        senderId,
        receiverId,
        content: transcript,
      };

      if (mainLanguageCode) {
        options.mainLanguageCode = mainLanguageCode;
        const textTranslated = await translateText(
          options.content,
          mainLanguageCode
          // mainLanguageCode
        );
        if (textTranslated) options.mainLanguageContent = textTranslated;
      }

      if (guestLanguageCode) {
        options.guestLanguageCode = guestLanguageCode;
        if (mainLanguageCode) {
          const textTranslated = await translateText(
            options.content,
            guestLanguageCode,
            mainLanguageCode
          );
          options.guestLanguageContent = textTranslated;
        }
      }

      // 結果をクライアントへ返却
      if (transcript) {
        const newMessage = new Message(options);

        const message = await newMessage.save();

        if (message) {
          const lastMessageAt = new Date();
          // 受信者へメッセージを直接送信
          const receiverSocketId = userSocketMap.get(receiverId);
          if (receiverSocketId) {
            io.to(receiverSocketId).emit('receivePrivateMessage', {
              message,
            });
          }

          // 同時に送信者へもメッセージを返してUIを更新
          const senderSocketId = userSocketMap.get(senderId);
          if (senderSocketId) {
            io.to(senderSocketId).emit('receivePrivateMessage', {
              message,
            });
          }

          // 受信者へ通知を送信
          const notification = await Notification.findOneAndUpdate(
            { receiverId, senderId },
            { $set: { has_new_message: true, last_message_at: lastMessageAt } },
            { upsert: true, new: true }
          );
          if (notification && receiverSocketId) {
            io.to(receiverSocketId).emit('receivePrivateNotification', {
              senderId,
              lastMessageAt,
              has_new_message: true,
            });
          }
        }
      }
    } catch (error) {
      console.error('❌ 音声処理エラー:', error);
      socket.emit('errorMessage', { message: 'Audio processing error' });
    }
  });

  // メッセージを既読としてマーク
  socket.on('markAsRead', async (data) => {
    const receiverId = socket.user._id;
    const { senderId, conversationId } = data;

    const userSocketId = userSocketMap.get(receiverId);
    const filter = conversationId
      ? { receiverId, conversationId }
      : { receiverId, senderId };

    try {
      // メッセージの isRead ステータスを更新
      const message = await Notification.findOneAndUpdate(filter, {
        has_new_message: false,
      });
      if (senderId && message) {
        // 送信者へ既読通知イベントを発行
        io.to(userSocketId).emit('messageRead', { senderId });
      } else {
        // 送信者へ既読通知イベントを発行
        io.to(userSocketId).emit('messageRead', { conversationId });
      }
    } catch (error) {
      console.error('メッセージ既読状態の更新エラー:', error);
      socket.emit('errorMessage', {
        message: 'Error updating message read status',
      });
    }
  });

  // ユーザー切断時の処理
  socket.on('disconnect', () => {
    // socketId に対応する userId を検索
    for (let [userId, socketId] of userSocketMap) {
      if (socketId === socket.id) {
        userSocketMap.delete(userId);
        console.log(`User ${userId} disconnected.`);
        break;
      }
    }
  });
});

// サーバーを起動
const SOCKET_PORT = process.env.SOCKET_PORT || 3002;

// MongoDB に接続
mongoose
  .connect(CONNECTION_STRING, clientOptions)
  .then(() => {
    console.log('MongoDBへの接続に成功しました');

    server.listen(SOCKET_PORT, '0.0.0.0', 511, () => {
      console.log(`Server listening on port ${SOCKET_PORT} (0.0.0.0, backlog=511)`);
    });
  })
  .catch((err) => console.error('MongoDB接続失敗:', err));
