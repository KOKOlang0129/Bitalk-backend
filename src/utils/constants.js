require('dotenv').config();

const STATUS = {
  FAILED: 'FAILED',
  OK: 'OK',
};

const MESSAGE = {
  SUCCESS: 'SUCCESS',
  NO_INPUT: 'No Input',
  INVALID_INPUT: 'Invalid Input',
  INVALID_AUTHENTICATION: 'Invalid Authentication',
  INPUT_ALREADY_EXIST: 'Input already exist',
};

const ERROR_MESSAGE = {
  CAN_NOT_UPDATE: 'Cannot update. Maybe data was not found!',
  CAN_NOT_CREATE: 'Cannot create.',
  CAN_NOT_DELETE: 'Cannot delete. Maybe data was not found!',
  DATA_EXISTS: 'Data is exists!',
  DATA_NOT_EXISTS: 'Data not exists!',
  NO_TOKEN_PROVIDED: 'NO TOKEN PROVIDED!',
  UNAUTHORIZED: 'UNAUTHORIZED!',
  PERMISSION_UNAUTHORIZED: 'PERMISSION_UNAUTHORIZED',
  PERMISSION: 'permission denied!',
  FORBIDDEN: 'FORBIDDEN!',
  USER_NOT_FOUND: 'USER NOT FOUND!',
  INVALID_PASSWORD: 'INVALID PASSWORD!',
  USERNAME_ALREADY_EXISTS: 'Username already exists',
  PHONE_ALREADY_EXISTS: 'Phone number already exists',
  EMAIL_ALREADY_EXISTS: 'Email already exists',
  CODE_ALREADY_EXISTS: 'Code already exists',
  IDENTIFICATIONNUMBER_ALREADY_EXISTS: 'Identification number already exists',
  USERID_ALREADY_EXISTS: 'User ID already exists',
  SETTING_ALREADY_EXISTS: 'Setting already exists',
};

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB
const TIMEZONE = 'Asia/Ho_Chi_Minh';
const DATE_FORMAT = 'DD/MM/YYYY';
const TIME_FORMAT = 'HH:mm';
const TIME_FORMAT_FULL = 'HH:mm:ss';
const DATE_TIME_FORMAT = 'DD/MM/YYYY HH:mm';
const MONTH_FORMAT = 'MM/YYYY';
const UPLOAD_BASE_FOLDER = 'uploads';
const UPLOAD_FOLDERS = {
  AUDIO_INPUT: 'audio-in',
  AUDIO_OUTPUT: 'audio-out',
  EXCEL: 'excel',
};

module.exports = {
  STATUS: STATUS,
  MESSAGE: MESSAGE,
  ERROR_MESSAGE: ERROR_MESSAGE,
  TIMEZONE,
  DATE_FORMAT,
  DATE_TIME_FORMAT,
  MONTH_FORMAT,
  TIME_FORMAT,
  TIME_FORMAT_FULL,
  UPLOAD_BASE_FOLDER,
  UPLOAD_FOLDERS,
  MAX_FILE_SIZE,
};
