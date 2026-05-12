const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const {
  getMessagePrivate,
  getMessagePrivateValidation,
} = require('../controllers/message/listMessagePrivate');
const {
  getMessageGroup,
  getMessageGroupValidation,
} = require('../controllers/message/listMessageGroup');
const {
  getUnreadMessagesCountByReceiver,
} = require('../controllers/message/listMeasagePriavteUnreadCount');
const {
  getUnreadMessagesCountByConversation,
} = require('../controllers/message/listMeasageGroupUnreadCount');
const {
  getNotifications,
  getNotificationsValidation,
} = require('../controllers/notification/list');
const {
  translateListValidation,
  translateList,
} = require('../controllers/message/translateList');
const {
  translateValidation,
  translateContent,
} = require('../controllers/message/translate');
const {
  synthesizeValidation,
  synthesizeContent,
} = require('../controllers/message/synthesize');
const {
  deletePrivateMessage,
} = require('../controllers/message/deletePrivate');
const { objectIdValidation } = require('../validations');
const { deleteGroupMessage } = require('../controllers/message/deleteGroup');
const router = express.Router();

router
  .route('/delete/private/:_id')
  .delete(
    [authRoleMiddleware.verifyToken, objectIdValidation()],
    deletePrivateMessage
  );

router
  .route('/delete/group/:_id')
  .delete(
    [authRoleMiddleware.verifyToken, objectIdValidation()],
    deleteGroupMessage
  );

router
  .route('/translate')
  .post(
    [authRoleMiddleware.verifyToken],
    validateRequest(translateValidation),
    translateContent
  );

router
  .route('/translate/list')
  .post(
    [authRoleMiddleware.verifyToken],
    validateRequest(translateListValidation),
    translateList
  );

// REQ-T-01 / REQ-Z-01: Google Cloud TTS proxy (replaces browser-side AWS Polly)
router
  .route('/synthesize')
  .post(
    [authRoleMiddleware.verifyToken],
    validateRequest(synthesizeValidation),
    synthesizeContent
  );

router
  .route('/notifications')
  .get(
    [authRoleMiddleware.verifyToken],
    validateQuery(getNotificationsValidation),
    getNotifications
  );

router
  .route('/count/group')
  .get([authRoleMiddleware.verifyToken], getUnreadMessagesCountByConversation);

router
  .route('/count/private')
  .get([authRoleMiddleware.verifyToken], getUnreadMessagesCountByReceiver);

router
  .route('/private')
  .get(
    [
      authRoleMiddleware.verifyToken,
      validateQuery(getMessagePrivateValidation),
    ],
    getMessagePrivate
  );

router
  .route('/group')
  .get(
    [authRoleMiddleware.verifyToken, validateQuery(getMessageGroupValidation)],
    getMessageGroup
  );

module.exports = router;
