require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { recordExistsValidation } = require('../../validations');
const db = require('../../models');
const { Conversation } = db.conversation;
const { User } = db.user;
const { Company } = db.company;
const { Participant } = db.participant;

const updateConversationValidation = Joi.object({
  name: Joi.string().trim().min(1).required().messages({
    'string.base': 'Conversation name must be a string',
    'string.empty': 'Conversation name cannot be empty',
    'string.min': 'Conversation name cannot be empty',
    'any.required': 'Conversation name is required',
  }),

  hostId: Joi.string()
    .hex()
    .length(24)
    .optional()
    .external(async (value, helpers) => {
      return await recordExistsValidation(User, value, helpers);
    }),

  // companyId: Joi.string()
  //   .hex()
  //   .length(24)
  //   .optional()
  //   .external(async (value, helpers) => {
  //     return await recordExistsValidation(Company, value, helpers);
  //   }),

  userList: Joi.array()
    .items(
      Joi.object({
        userId: Joi.string()
          .hex()
          .length(24)
          .optional()
          .external(async (value, helpers) => {
            return await recordExistsValidation(User, value, helpers);
          }),
        canChat: Joi.boolean().optional(),
      })
    )
    .min(0),
});

const updateConversation = async (req, res) => {
  try {
    const { _id } = req.params;
    const updateData = req.body;
    const user = req.user;

    const conversation = await Conversation.findOne({ _id });
    if (!conversation) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }
    const existCompanyOwner = await Company.findOne({
      companyOwnerId: user._id,
      _id: conversation.companyId,
    });

    if (!existCompanyOwner) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'You must be the owner of a company to perform this action',
      });
    }

    const filter = {
      $or: [],
      conversationId: { $ne: _id },
    };

    if (updateData?.hostId || updateData?.userList?.length > 0) {
      if (updateData?.hostId) filter.$or.push({ userId: updateData?.hostId });
      if (updateData?.userList)
        filter.$or.push({ userId: { $in: updateData.userList.map(u => u.userId) } });
      const isParticipantExists = await Participant.findOne(filter);
      if (isParticipantExists) {
        return res.status(StatusCodes.CONFLICT).send({
          status: StatusCodes.CONFLICT,
          message: 'One or more users already joined a conversation',
        });
      }
    }

    const data = await Conversation.findOneAndUpdate({ _id }, updateData, {
      new: true,
    });

    if (!data) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      });
    }

    const conversationId = data._id;
    const hostId = data.hostId.toString();
    // Delete all participants of the conversation.
    const deleteParticipant = await Participant.deleteMany({
      conversationId,
    });
    if (deleteParticipant) {
      // Add the host as a participant.
      const participants = updateData.userList || [];
      participants.push({ userId: hostId, canChat: true });
  
      const uniqueParticipants = Array.from(
        new Map(participants.map(p => [p.userId, p])).values()
      );
  
      const participantPromises = uniqueParticipants.map(async ({ userId, canChat }) => {
        const exists = await Participant.exists({ conversationId, userId });
        if (!exists) {
          return Participant.create({ conversationId, userId, canChat });
        }
      });
  
      await Promise.all(participantPromises);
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
  updateConversationValidation,
  updateConversation,
};
