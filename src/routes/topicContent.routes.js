const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const {
  addTopicContent,
  addTopicContentValidation,
} = require('../controllers/topicContent/create');
const {
  updateTopicContentValidation,
  updateTopicContent,
} = require('../controllers/topicContent/update');
const { deleteTopicContent } = require('../controllers/topicContent/delete');
const { getTopicContentById } = require('../controllers/topicContent/getById');
const {
  getTopicContent,
  getTopicContentValidation,
} = require('../controllers/topicContent/list');
const { objectIdValidation } = require('../validations');
const router = express.Router();

router.route('/').post(
  [
    authRoleMiddleware.verifyToken,
    // authRoleMiddleware.verifySuperAdminPermission,
    authRoleMiddleware.verifyAdminPermission,
    validateRequest(addTopicContentValidation),
  ],
  addTopicContent
);

router.route('/:_id').put(
  [
    authRoleMiddleware.verifyToken,
    // authRoleMiddleware.verifySuperAdminPermission,
    authRoleMiddleware.verifyAdminPermission,
    objectIdValidation(),
    validateRequest(updateTopicContentValidation),
  ],
  updateTopicContent
);

router.route('/:_id').delete(
  [
    authRoleMiddleware.verifyToken,
    // authRoleMiddleware.verifySuperAdminPermission,
    authRoleMiddleware.verifyAdminPermission,
    objectIdValidation(),
  ],
  deleteTopicContent
);

router
  .route('/')
  .get(
    [authRoleMiddleware.verifyToken, validateQuery(getTopicContentValidation)],
    getTopicContent
  );

router.route('/:_id').get(
  [
    authRoleMiddleware.verifyToken,
    // authRoleMiddleware.verifySuperAdminPermission,
    authRoleMiddleware.verifyAdminPermission,
    objectIdValidation(),
  ],
  getTopicContentById
);

module.exports = router;
