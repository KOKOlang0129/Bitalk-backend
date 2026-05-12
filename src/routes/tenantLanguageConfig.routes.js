const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  // validateQuery,
} = require('../middleware/validateRequest.middleware');
const {
  updateTenantLanguageConfigValidation,
  updateTenantLanguageConfig,
} = require('../controllers/tenantLanguageConfig/update');
const {
  deleteTenantLanguageConfig,
} = require('../controllers/tenantLanguageConfig/delete');
const {
  getTenantLanguageConfigForUser,
} = require('../controllers/tenantLanguageConfig/listForUser');
const { objectIdValidation } = require('../validations');
const {
  getTenantLanguageConfigForAdmin,
} = require('../controllers/tenantLanguageConfig/listForAdmin');
const router = express.Router();

router
  .route('/')
  .post(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      validateRequest(updateTenantLanguageConfigValidation),
    ],
    updateTenantLanguageConfig
  );

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    deleteTenantLanguageConfig
  );

router
  .route('/user')
  .get([authRoleMiddleware.verifyToken], getTenantLanguageConfigForUser);

router
  .route('/admin')
  .get([authRoleMiddleware.verifyToken], getTenantLanguageConfigForAdmin);

module.exports = router;
