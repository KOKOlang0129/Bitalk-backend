const UserRouter = require('./user.routes');
const CompanyRouter = require('./company.routes');
const ConversationRouter = require('./conversation.routes');
const MessageRouter = require('./message.routes');
const ParticipantRouter = require('./participant.routes');
const LanguageRouter = require('./language.routes');
const TopicRouter = require('./topic.routes');
const TopicContentRouter = require('./topicContent.routes');
const DeviceRouter = require('./device.routes');
const TenantLanguageConfigRouter = require('./tenantLanguageConfig.routes');

const routes = (app) => {
  app.use('/user', UserRouter);
  app.use('/company', CompanyRouter);
  app.use('/conversation', ConversationRouter);
  app.use('/message', MessageRouter);
  app.use('/participant', ParticipantRouter);
  app.use('/language', LanguageRouter);
  app.use('/topic', TopicRouter);
  app.use('/topicContent', TopicContentRouter);
  app.use('/device', DeviceRouter);
  app.use('/tenantLanguageConfig', TenantLanguageConfigRouter);
};
module.exports = routes;
