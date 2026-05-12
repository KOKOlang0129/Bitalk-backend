require('dotenv').config();
const Joi = require('joi');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Language, LanguagePopulate } = db.language;
const { pick, normalize } = require('../../utils/utils');

const getLanguageValidation = Joi.object({
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).optional(),
  // for sort
  sort: Joi.number().integer().optional(),
  name: Joi.number().valid(-1, 0, 1).optional(),
  // for search
  search: Joi.string().optional().allow(''),
});

const PRIORITY_LANGUAGES = [
  'Japanese',
  'English',
  'Korean',
  'Chinese (Simplified)',
  'Chinese (Traditional)',
  'Chinese (Mandarin)',
  'French',
  'German',
  'Italian',
  'Spanish',
  'Russian',
  'Thai',
];

const getLanguage = async (req, res) => {
  try {
    const { search } = req.query;
    const options = pick(req.query, ['limit', 'page', 'sort', 'name']);
    const page =
      options.page && parseInt(options.page, 10) > 0
        ? parseInt(options.page, 10)
        : 1;
    const limit =
      options.limit && parseInt(options.limit, 10) > 0
        ? parseInt(options.limit, 10)
        : 10;
    // const sortById =
    //   options.sort &&
    //   (parseInt(options.sort, 10) === 1 || parseInt(options.sort, 10) === -1)
    //     ? parseInt(options.sort, 10)
    //     : -1;
    const skip = (page - 1) * limit;

    const conditions = {};

    if (search) {
      conditions.$or = [
        {
          name: {
            $regex: normalize(search?.trim()),
            $options: 'i',
          },
        },
      ];
    }

    // Mapping of sort options to database fields
    const fieldMappings = {
      name: 'name',
    };

    const sort = {};

    Object.entries(fieldMappings).forEach(([optionKey, dbField]) => {
      if (
        options[optionKey] !== undefined &&
        options[optionKey] !== null &&
        Number(options[optionKey]) !== 0
      ) {
        sort[dbField] = Number(options[optionKey]);
      }
    });

    if (Object.keys(sort).length === 0) {
      sort['name'] = 1;
    }

    const [total, items] = await Promise.all([
      Language.countDocuments(conditions),
      Language.find(conditions)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .populate(LanguagePopulate)
        .lean(),
    ]);

    const sortedItems = [
      // ...items.filter((item) => PRIORITY_LANGUAGES.includes(item.name)),
      ...PRIORITY_LANGUAGES.map((priorityLang) =>
        items.find((item) => item.name === priorityLang)
      ).filter(Boolean),
      ...items.filter((item) => !PRIORITY_LANGUAGES.includes(item.name)),
    ];

    const hasNextPage = page * limit < total;

    res.send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: {
        items: sortedItems,
        pagination: {
          page,
          limit,
          hasNextPage,
          total,
        },
      },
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
  getLanguageValidation,
  getLanguage,
};
