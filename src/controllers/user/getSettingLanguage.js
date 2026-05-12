require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { UserLanguageSetting, UserLanguageSettingPopulate } =
  db.userLanguageSetting;

const getSettingLanguageValidation = Joi.object({
  receiverId: Joi.string().hex().length(24).optional(),
  conversationId: Joi.string().hex().length(24).optional(),
}).xor('receiverId', 'conversationId'); // どちらか一方のみ指定可;

const getSettingLanguage = async (req, res) => {
  try {
    const { receiverId, conversationId } = req.query;
    const senderId = req.user;
    const conditions = { senderId };

    if (receiverId) conditions.receiverId = receiverId;
    if (conversationId) conditions.conversationId = conversationId;

    const data = await UserLanguageSetting.findOne(conditions)
      .populate(UserLanguageSettingPopulate)
      .lean();

    res.send({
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
  getSettingLanguageValidation,
  getSettingLanguage,
};
