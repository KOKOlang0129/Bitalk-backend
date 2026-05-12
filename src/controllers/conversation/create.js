require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { recordExistsValidation } = require('../../validations');
const db = require('../../models');
const { snowflake } = require('../../services/snowflake.service');
const { Conversation } = db.conversation;
const { Participant } = db.participant;
const { User } = db.user;
const { Company } = db.company;

const addConversationValidation = Joi.object({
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

  // REQ-Y-04: optional list of additional guides for the conversation.
  hostIds: Joi.array().items(Joi.string().hex().length(24)).optional(),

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

const addConversation = async (req, res) => {
  try {
    const input = req.body;
    const user = req.user;

    const existCompanyOwner = await Company.findOne({
      companyOwnerId: user._id,
    });

    if (!existCompanyOwner) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'You must be the owner of a company to perform this action',
      });
    }

    const hostId = input?.hostId ? input.hostId : user._id;
    
    // REQ-Y-04: multi-group membership is allowed (a Guide can co-host
    // multiple conversations, a Guest can be in several tours). The
    // previous "one user, one conversation" guard contradicted that.
    // Removed.

    // REQ-Y-04: build hostIds = [primary host, ...extra guides].
    const extraHostIds = Array.isArray(input.hostIds)
      ? input.hostIds.filter((id) => id && id.toString() !== hostId.toString())
      : [];
    const hostIds = [hostId, ...extraHostIds];

    const data = await Conversation.create({
      id: snowflake.generate(),
      name: input.name,
      hostId,
      hostIds,
      companyId: existCompanyOwner._id,
    });

    if (!data) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: ReasonPhrases.INTERNAL_SERVER_ERROR,
      });
    }

    const conversationId = data._id;
    const participants = input.userList || [];
    // REQ-Y-04: every host (primary + extras) becomes a canChat participant.
    for (const id of hostIds) {
      participants.push({ userId: id.toString(), canChat: true });
    }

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
  addConversationValidation,
  addConversation,
};
