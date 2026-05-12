const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const { addTopic, addTopicValidation } = require('../controllers/topic/create');
const {
  updateTopicValidation,
  updateTopic,
} = require('../controllers/topic/update');
const { deleteTopic } = require('../controllers/topic/delete');
const { getTopicById } = require('../controllers/topic/getById');
const { getTopic, getTopicValidation } = require('../controllers/topic/list');
const { objectIdValidation } = require('../validations');
const { validateUploadFileSize } = require('../middleware/upload.middleware');
const { uploadFiles } = require('../utils/multerFile');
const { ImportExcelAction } = require('../controllers/topic/import');
const { getTopicLevels } = require('../controllers/topic/levels');
const router = express.Router();

router
  .route('/levels')
  .get(
    [authRoleMiddleware.verifyToken, validateQuery(getTopicValidation)],
    getTopicLevels
  );


router
  .route('/import')
  .post(
    [
      authRoleMiddleware.verifyToken,
      // authRoleMiddleware.verifySuperAdminPermission,
      authRoleMiddleware.verifyAdminPermission,
    ],
    uploadFiles.single('file'),
    validateUploadFileSize,
    ImportExcelAction
  );

router
  .route('/')
  .post(
    [
      authRoleMiddleware.verifyToken,
      // authRoleMiddleware.verifySuperAdminPermission,
      authRoleMiddleware.verifyAdminPermission,
      validateRequest(addTopicValidation),
    ],
    addTopic
  );

router
  .route('/:_id')
  .put(
    [
      authRoleMiddleware.verifyToken,
      // authRoleMiddleware.verifySuperAdminPermission,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
      validateRequest(updateTopicValidation),
    ],
    updateTopic
  );

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      // authRoleMiddleware.verifySuperAdminPermission,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    deleteTopic
  );

router
  .route('/')
  .get(
    [authRoleMiddleware.verifyToken, validateQuery(getTopicValidation)],
    getTopic
  );

router
  .route('/:_id')
  .get(
    [
      authRoleMiddleware.verifyToken,
      // authRoleMiddleware.verifySuperAdminPermission,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    getTopicById
  );

module.exports = router;
