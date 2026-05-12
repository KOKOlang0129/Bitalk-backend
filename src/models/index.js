const mongoose = require('mongoose');
mongoose.Promise = global.Promise;

const db = {};

db.mongoose = mongoose;
db.user = require('./user.model');
db.token = require('./token.model');
db.company = require('./company.model');
db.userCompanyLink = require('./userCompanyLink.model');
db.conversation = require('./conversation.model');
db.participant = require('./participant.model');
db.message = require('./message.model');
db.language = require('./language.model');
db.notification = require('./notification.model');
db.userLanguageSetting = require('./userLanguageSetting.model');
db.topic = require('./topic.model');
db.topicContent = require('./topicContent.model');
db.device = require('./device.model');
db.tenantLanguageConfig = require('./tenantLanguageConfig.model');

module.exports = db;
