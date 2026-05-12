const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const {
  addConversation,
  addConversationValidation,
} = require('../controllers/conversation/create');
const {
  updateConversationValidation,
  updateConversation,
} = require('../controllers/conversation/update');
const { deleteConversation } = require('../controllers/conversation/delete');
const { getConversationById } = require('../controllers/conversation/getById');
const {
  getConversation,
  getConversationValidation,
} = require('../controllers/conversation/list');
const { objectIdValidation } = require('../validations');
const router = express.Router();

router
  .route('/')
  .post(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      validateRequest(addConversationValidation),
    ],
    addConversation
  );

router
  .route('/:_id')
  .put(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
      validateRequest(updateConversationValidation),
    ],
    updateConversation
  );

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    deleteConversation
  );

router
  .route('/')
  .get(
    [
      authRoleMiddleware.verifyToken,
      // authRoleMiddleware.verifyAdminPermission,
      validateQuery(getConversationValidation),
    ],
    getConversation
  );

router.route('/:_id').get(
  [
    authRoleMiddleware.verifyToken,
    // authRoleMiddleware.verifySuperAdminPermission,
    objectIdValidation(),
  ],
  getConversationById
);

module.exports = router;
