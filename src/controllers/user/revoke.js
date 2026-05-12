// REQ-Y-02 C: manual revocation endpoint for admin-initiated guest deactivation.
// Sets isExpired=true on the target user. The login flow (login.js) checks
// this flag and rejects authentication.

const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');

const { User, UserTypeEnum } = db.user;

const revokeValidation = Joi.object({
  userId: Joi.string().hex().length(24).required().messages({
    'any.required': 'userId is required',
  }),
});

const revokeUser = async (req, res) => {
  try {
    const { userId } = req.body;
    const actor = req.user;

    const target = await User.findById(userId);
    if (!target) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    // REQ-Y-02 C: only higher-rank users can revoke lower-rank accounts.
    if (Number(actor.userType) <= Number(target.userType)) {
      return res.status(StatusCodes.FORBIDDEN).send({
        status: StatusCodes.FORBIDDEN,
        message: 'このユーザーを無効化する権限がありません',
      });
    }

    target.isExpired = true;
    await target.save();

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: { userId: target._id, isExpired: true },
    });
  } catch (error) {
    console.error('[revokeUser] error:', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = { revokeValidation, revokeUser };
