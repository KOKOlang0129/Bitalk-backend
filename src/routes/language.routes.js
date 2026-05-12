const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const {
  addLanguage,
  addLanguageValidation,
} = require('../controllers/language/create');
const {
  updateLanguageValidation,
  updateLanguage,
} = require('../controllers/language/update');
const { deleteLanguage } = require('../controllers/language/delete');
const { getLanguageById } = require('../controllers/language/getById');
const {
  getLanguage,
  getLanguageValidation,
} = require('../controllers/language/list');
const { objectIdValidation } = require('../validations');
const router = express.Router();

router
  .route('/')
  .post(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      validateRequest(addLanguageValidation),
    ],
    addLanguage
  );

router
  .route('/:_id')
  .put(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      objectIdValidation(),
      validateRequest(updateLanguageValidation),
    ],
    updateLanguage
  );

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      objectIdValidation(),
    ],
    deleteLanguage
  );

router
  .route('/')
  .get(
    [
      authRoleMiddleware.verifyToken,
      validateQuery(getLanguageValidation),
    ],
    getLanguage
  );

router
  .route('/:_id')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      objectIdValidation(),
    ],
    getLanguageById
  );

module.exports = router;
