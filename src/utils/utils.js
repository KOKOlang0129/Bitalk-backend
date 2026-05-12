require('dotenv').config();
const _ = require('lodash');

const delay = function (timeout) {
  return new Promise((resolve) => {
    setTimeout(resolve, timeout);
  });
};

const toNonAccentVietnamese = function (str) {
  str = str.replace(/A|Á|À|Ã|Ạ|Â|Ấ|Ầ|Ẫ|Ậ|Ă|Ắ|Ằ|Ẵ|Ặ/g, 'A');
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, 'a');
  str = str.replace(/E|É|È|Ẽ|Ẹ|Ê|Ế|Ề|Ễ|Ệ/, 'E');
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, 'e');
  str = str.replace(/I|Í|Ì|Ĩ|Ị/g, 'I');
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, 'i');
  str = str.replace(/O|Ó|Ò|Õ|Ọ|Ô|Ố|Ồ|Ỗ|Ộ|Ơ|Ớ|Ờ|Ỡ|Ợ/g, 'O');
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, 'o');
  str = str.replace(/U|Ú|Ù|Ũ|Ụ|Ư|Ứ|Ừ|Ữ|Ự/g, 'U');
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, 'u');
  str = str.replace(/Y|Ý|Ỳ|Ỹ|Ỵ/g, 'Y');
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, 'y');
  str = str.replace(/Đ/g, 'D');
  str = str.replace(/đ/g, 'd');
  // Some system encode vietnamese combining accent as individual utf-8 characters
  str = str.replace(/\u0300|\u0301|\u0303|\u0309|\u0323/g, ''); // ベトナム語のトーン記号 (huyền/sắc/hỏi/ngã/nặng) を除去
  str = str.replace(/\u02C6|\u0306|\u031B/g, ''); // Â, Ê, Ă, Ơ, Ư のダイアクリティカルマークを除去
  return str;
};

const normalize = function (string) {
  let str = String(string).toLowerCase();
  return toNonAccentVietnamese(str);
};

const getFilterOptions = function (
  query,
  filterFields = [],
  searchFields = []
) {
  const result = {};
  filterFields.forEach((field) => {
    if (query && Object.prototype.hasOwnProperty.call(query, field)) {
      result[field] =
        typeof query[field] === 'string' ? query[field].trim() : query[field];
    }
  });
  searchFields.forEach((field) => {
    if (
      query &&
      Object.prototype.hasOwnProperty.call(query, field) &&
      !!query[field].trim()
    ) {
      result[field] = query[field].trim() ? normalize(query[field].trim()) : '';
    }
  });

  return result;
};

const pick = (object, keys) => {
  return keys.reduce((obj, key) => {
    if (object && Object.prototype.hasOwnProperty.call(object, key)) {
      obj[key] = object[key];
    }
    return obj;
  }, {});
};

const isDataUpdate = (updateData, currentDoc) => {
  const currentValues = _.pick(currentDoc.toObject(), Object.keys(updateData));
  if (!_.isEqual(currentValues, updateData)) {
    return true;
  }
  return false;
};

const formatDateToVNTime = (date = new Date()) => {
  const options = {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  };

  return new Intl.DateTimeFormat('en-GB', options).format(date);
};


module.exports = {
  pick,
  getFilterOptions,
  toNonAccentVietnamese,
  delay,
  normalize,
  isDataUpdate,
  formatDateToVNTime,
};
