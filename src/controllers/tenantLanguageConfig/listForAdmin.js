require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { TenantLanguageConfig, TenantLanguageConfigPopulate } =
  db.tenantLanguageConfig;
const { UserCompanyLink } = db.userCompanyLink;

const getTenantLanguageConfigForAdmin = async (req, res) => {
  try {
    const user = req.user;
    // const { _id } = req.params;
    const link = await UserCompanyLink.findOne({ userId: user?._id });
    const data = await TenantLanguageConfig.findOne({
      companyId: link.companyId,
    })
      .populate(TenantLanguageConfigPopulate)
      .lean();

    // const data = await TenantLanguageConfig.aggregate([
    //   {
    //     $match: { companyId: link.companyId },
    //   },
    //   {
    //     $project: {
    //       companyId: 1,
    //       languages: {
    //         $sortArray: {
    //           input: '$languages',
    //           sortBy: { displayOrder: 1 },
    //         },
    //       },
    //     },
    //   },
    //   // join 可能なように language をフラット化
    //   { $unwind: '$languages' },
    //   {
    //     $lookup: {
    //       from: 'languages', // コレクション名 (小文字で正しく指定)
    //       localField: 'languages.languageId',
    //       foreignField: '_id',
    //       as: 'languages.languageInfo',
    //     },
    //   },
    //   {
    //     $unwind: '$languages.languageInfo',
    //   },
    //   // 配列に再集約
    //   {
    //     $group: {
    //       _id: '$_id',
    //       companyId: { $first: '$companyId' },
    //       languages: {
    //         $push: {
    //           languageId: '$languages.languageId',
    //           displayOrder: '$languages.displayOrder',
    //           languageInfo: '$languages.languageInfo',
    //         },
    //       },
    //     },
    //   },
    // ]);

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
  getTenantLanguageConfigForAdmin,
};
