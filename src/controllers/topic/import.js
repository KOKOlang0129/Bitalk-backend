require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const path = require('path');
const fs = require('fs');
const Joi = require('joi');
const XLSX = require('xlsx');
const db = require('../../models');
const { TopicContent } = db.topicContent;
const { Topic } = db.topic;
const { Device } = db.device;
const { UPLOAD_FOLDERS, UPLOAD_BASE_FOLDER } = require('../../utils/constants');

const uploadFolderValidation = Joi.object({
  uploadFolder: Joi.string()
    .valid(UPLOAD_FOLDERS.EXCEL)
    .default(UPLOAD_FOLDERS.EXCEL)
    .optional(),
  name: Joi.string().optional(),
  pathOrigin: Joi.string().optional(),
  deviceId: Joi.string().trim().min(1).required().messages({
    'string.base': 'Device ID must be a string',
    'string.empty': 'Device ID cannot be empty',
    'string.min': 'Device ID cannot be empty',
    'any.required': 'Device ID is required',
  }),
});

const ImportExcelAction = async (req, res) => {
  try {
    const { error } = uploadFolderValidation.validate(req.body);
    if (error) {
      const errors = error.details.map((err) => ({
        message: err.message,
        path: err.path,
      }));

      return res.status(StatusCodes.BAD_REQUEST).json({
        status: StatusCodes.BAD_REQUEST,
        message: ReasonPhrases.BAD_REQUEST,
        errors,
      });
    }

    if (!req.file) {
      return res.status(StatusCodes.BAD_REQUEST).send({
        status: StatusCodes.BAD_REQUEST,
        message: 'File is required',
      });
    }

    const deviceId = req.body.deviceId;
    const deviceExist = await Device.findOne({ deviceId });
    if (!deviceExist) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        status: StatusCodes.BAD_REQUEST,
        message: 'Device ID does not exist in the system.',
      });
    }

    const tempFilePath = req.file.path;

    const uploadFolder = `${UPLOAD_BASE_FOLDER}/${
      req.body.uploadFolder || UPLOAD_FOLDERS.EXCEL
    }`;

    fs.mkdirSync(uploadFolder, { recursive: true });

    const tempFileName = req.body.name
      ? req.body.name.includes(path.extname(req.file.originalname))
        ? req.body.name
        : `${req.body.name}${path.extname(req.file.originalname)}`
      : req.file.originalname;

    const documentFileName =
      Date.now() + '-' + tempFileName.replace(/\s+/g, '_');
    const documentFilePath = path.join(uploadFolder, documentFileName);

    fs.renameSync(tempFilePath, documentFilePath);

    // 元ファイルが存在する場合は削除
    if (req.body.pathOrigin) {
      if (fs.existsSync(req.body.pathOrigin)) {
        fs.unlinkSync(req.body.pathOrigin);
      }
    }

    // === Excel ファイルからのデータインポート処理 ===
    const workbook = XLSX.readFile(documentFilePath);
    const sheetName = workbook.SheetNames[0];
    const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
      header: 1,
    });

    // データがない場合のチェック
    if (!data || data.length < 2) {
      // データが不正な場合は即座にファイルを削除
      fs.unlinkSync(documentFilePath);
      return res.status(StatusCodes.BAD_REQUEST).json({
        status: StatusCodes.BAD_REQUEST,
        message: 'The file does not contain valid data.',
      });
    }

    // Delete all topic and content
    await Promise.all([
      Topic.deleteMany({ deviceId }),
      TopicContent.deleteMany({ deviceId }),
    ]);

    // 2 行目以降のデータ行を順に処理
    for (let i = 1; i < data.length; i++) {
      const row = data[i];

      // `TopicContent` テーブルに保存するための topicIds 配列
      const topicIds = [];

      // topic 列を処理
      let parentId = null;

      for (let j = 0; j < row.length - 1; j++) {
        const topicTitle = row[j]?.trim();
        if (!topicTitle) continue;

        // level 順に topic を検索または作成
        let topic = await Topic.findOneAndUpdate(
          { deviceId, title: topicTitle, parentId: parentId },
          { deviceId, title: topicTitle, parentId: parentId, level: j + 1 },
          { upsert: true, new: true }
        );

        // topicId を一覧に追加
        topicIds.push(topic._id);

        // 次の階層用に parentId を更新
        parentId = topic._id;
      }

      // `TopicContent` コレクションに本文データを追加
      const contentMessage = row[row.length - 1]?.trim();
      if (!contentMessage) continue;

      await TopicContent.create({
        deviceId,
        content: contentMessage,
        topicIds: topicIds,
      });
    }

    // インポート成功後にファイルを削除
    fs.unlinkSync(documentFilePath);

    return res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: 'Data imported successfully!',
      data: {
        items: data,
      },
    });
  } catch (error) {
    console.error(error);

    // 不要ファイルが残らないようエラー時にもファイルを削除
    if (req.file && req.file.path) {
      fs.unlinkSync(req.file.path);
    }

    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = {
  ImportExcelAction,
  uploadFolderValidation,
};
