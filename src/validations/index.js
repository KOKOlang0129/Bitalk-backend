const Joi = require('joi');

Joi.monthYearSchema = () => {
  return Joi.string()
    .pattern(/^(0[1-9]|1[0-2])\/\d{4}$/, 'month-year')
    .messages({
      'string.pattern.base':
        'Tháng phải có định dạng MM/YYYY và hợp lệ (01-12 cho tháng, và năm có 4 chữ số).',
    });
};

const objectIdValidation =
  (fieldName = '_id') =>
  (req, res, next) => {
    const schema = Joi.object({
      [fieldName]: Joi.string().hex().length(24).required(),
    });

    const { error } = schema.validate(req.params);
    if (error) {
      return res.status(400).send({
        status: 400,
        message: `Invalid ${fieldName} format`,
      });
    }

    next();
  };

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const recordExistsValidation = async (Model, _id, helpers) => {
  try {
    if (!_id) return;
    const document = await Model.findById(_id);
    if (!document) {
      const message = `${Model.modelName} với _id đã cho không tồn tại`;
      throw new Error(message);
    }
    return _id;
  } catch (error) {
    return helpers.error('any.custom', { message: error.message });
  }
};

// message
const messageGroupValidationSchema = Joi.object({
  senderId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'senderId phải là một 24 ký tự hex string',
      'any.required': 'senderId là bắt buộc',
    }),
  conversationId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'conversationId phải là một 24 ký tự hex string',
      'any.required': 'conversationId là bắt buộc',
    }),
  content: Joi.string().min(1).required().messages({
    'string.empty': 'Content không được để trống',
    'any.required': 'Content là bắt buộc',
  }),
  timestamp: Joi.date().optional(),
  mainLanguageCode: Joi.string().optional(),
  mainLanguageContent: Joi.string().optional(),
  guestLanguageCode: Joi.string().optional(),
  guestLanguageContent: Joi.string().optional(),
});

const messageAudioGroupValidationSchema = Joi.object({
  senderId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'senderId phải là một 24 ký tự hex string',
      'any.required': 'senderId là bắt buộc',
    }),
  conversationId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'conversationId phải là một 24 ký tự hex string',
      'any.required': 'conversationId là bắt buộc',
    }),
  audioBuffer: Joi.binary().required().messages({
    'any.required': 'audioBuffer (âm thanh) là bắt buộc',
  }),
  timestamp: Joi.date().optional(),
  mainLanguageCode: Joi.string().optional(),
  mainLanguageContent: Joi.string().optional(),
  guestLanguageCode: Joi.string().optional(),
  guestLanguageContent: Joi.string().optional(),
});

const messagePrivateValidationSchema = Joi.object({
  senderId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'senderId phải là một 24 ký tự hex string',
      'any.required': 'senderId là bắt buộc',
    }),
  receiverId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'receiverId phải là một 24 ký tự hex string',
      'any.required': 'receiverId là bắt buộc',
    }),
  content: Joi.string().min(1).required().messages({
    'string.empty': 'Content không được để trống',
    'any.required': 'Content là bắt buộc',
  }),
  timestamp: Joi.date().optional(),
  mainLanguageCode: Joi.string().optional(),
  mainLanguageContent: Joi.string().optional(),
  guestLanguageCode: Joi.string().optional(),
  guestLanguageContent: Joi.string().optional(),
});

const messageAudioPrivateValidationSchema = Joi.object({
  senderId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'senderId phải là một 24 ký tự hex string',
      'any.required': 'senderId là bắt buộc',
    }),
  receiverId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'receiverId phải là một 24 ký tự hex string',
      'any.required': 'receiverId là bắt buộc',
    }),
  audioBuffer: Joi.binary().required().messages({
    'any.required': 'audioBuffer (âm thanh) là bắt buộc',
  }),
  timestamp: Joi.date().optional(),
  mainLanguageCode: Joi.string().optional(),
  mainLanguageContent: Joi.string().optional(),
  guestLanguageCode: Joi.string().optional(),
  guestLanguageContent: Joi.string().optional(),
});

// join
const joinConversationValidationSchema = Joi.object({
  userId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'userId phải là một 24 ký tự hex string',
      'any.required': 'userId là bắt buộc',
    }),
  conversationId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'conversationId phải là một 24 ký tự hex string',
      'any.required': 'conversationId là bắt buộc',
    }),
});

const userobjectIdValidationSchema = Joi.object({
  userId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'userId phải là một 24 ký tự hex string',
      'any.required': 'userId là bắt buộc',
    }),
});

module.exports = {
  objectIdValidation,
  timeRegex,
  recordExistsValidation,
  messageGroupValidationSchema,
  joinConversationValidationSchema,
  userobjectIdValidationSchema,
  messagePrivateValidationSchema,
  messageAudioPrivateValidationSchema,
  messageAudioGroupValidationSchema,
};
