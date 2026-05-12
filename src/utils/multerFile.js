const multer = require('multer');
const fs = require('fs');
const {
  UPLOAD_BASE_FOLDER,
  MAX_FILE_SIZE,
  UPLOAD_FOLDERS,
} = require('./constants');

const fileStorage = multer.diskStorage({
  // destination(req, file, cb) {
  //   // 処理待ちのファイルを tmp フォルダに一時保存
  //   cb(null, `${UPLOAD_BASE_FOLDER}/tmp`);
  // },
  destination(req, file, cb) {
    // Ensure BOTH the final excel folder AND the tmp staging folder exist.
    // Previously only the excel folder was created, causing multer to fail
    // with ENOENT when writing to uploads/tmp/.
    const finalPath = `${UPLOAD_BASE_FOLDER}/${UPLOAD_FOLDERS.EXCEL}`;
    const tmpPath = `${UPLOAD_BASE_FOLDER}/tmp`;
    fs.mkdirSync(finalPath, { recursive: true });
    fs.mkdirSync(tmpPath, { recursive: true });
    cb(null, tmpPath);
  },
  filename(req, file, cb) {
    cb(
      null,
      `${file.originalname.replace(
        /\s+/g,
        '-'
      )}-${Date.now()}.${file.originalname.split('.').pop()}`
    );
  },
});

const fileFilter = (req, file, cb) => {
  const allowedFileTypes = [
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
  ];

  if (!allowedFileTypes.includes(file.mimetype)) {
    return cb(new Error('Document format not accepted!'));
  }
  cb(null, true);
};

const uploadFiles = multer({
  storage: fileStorage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: fileFilter,
});

module.exports.uploadFiles = uploadFiles;
