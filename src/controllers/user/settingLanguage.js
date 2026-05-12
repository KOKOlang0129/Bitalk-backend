require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { UserLanguageSetting } = db.userLanguageSetting;
const { User } = db.user;
const { Conversation } = db.conversation;
const { recordExistsValidation } = require('../../validations');
const { Language } = db.language;

const settingLanguageValidation = Joi.object({
  receiverId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(User, value, helpers);
    }),

  conversationId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(Conversation, value, helpers);
    }),

  mainLanguageId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(Language, value, helpers);
    }),

  guestLanguageId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(Language, value, helpers);
    }),
}).xor('receiverId', 'conversationId'); // どちらか一方のみ指定可

const settingLanguage = async (req, res) => {
  try {
    const senderId = req.user;
    const updateData = req.body;
    const { receiverId, conversationId } = updateData;

    const filter = {
      senderId,
    };

    if (receiverId) filter.receiverId = receiverId;
    if (conversationId) filter.conversationId = conversationId;

    const data = await UserLanguageSetting.findOneAndUpdate(
      filter,
      updateData,
      {
        upsert: true,
        new: true,
      }
    );

    if (!data) {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      });
    }

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data,
    });
  } catch (error) {
    console.error(error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = {
  settingLanguageValidation,
  settingLanguage,
};
