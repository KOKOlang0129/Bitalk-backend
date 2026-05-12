const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const {
  addCompany,
  addCompanyValidation,
} = require('../controllers/company/create');
const {
  updateCompanyValidation,
  updateCompany,
} = require('../controllers/company/update');
const { deleteCompany } = require('../controllers/company/delete');
const { getCompanyById } = require('../controllers/company/getById');
const {
  getCompany,
  getCompanyValidation,
} = require('../controllers/company/list');
const {
  getUserListByCompany,
  getUserListByCompanyValidation,
} = require('../controllers/company/listUser');
const { objectIdValidation } = require('../validations');
const {
  getUserNoGroupListByCompany,
  getUserNoGroupListByCompanyValidation,
} = require('../controllers/company/listUserNoGroup');
const {
  getUserInOrNoGroupListByCompanyValidation,
  getUserInOrNoGroupListByCompany,
} = require('../controllers/company/listUserInOrNoGroup');
const router = express.Router();

router
  .route('/userList/noOrInGroup')
  .get(
    [
      authRoleMiddleware.verifyToken,
      validateQuery(getUserInOrNoGroupListByCompanyValidation),
    ],
    getUserInOrNoGroupListByCompany
  );

router
  .route('/userList/noGroup')
  .get(
    [
      authRoleMiddleware.verifyToken,
      validateQuery(getUserNoGroupListByCompanyValidation),
    ],
    getUserNoGroupListByCompany
  );

router
  .route('/userList')
  .get(
    [
      authRoleMiddleware.verifyToken,
      validateQuery(getUserListByCompanyValidation),
    ],
    getUserListByCompany
  );

router
  .route('/')
  .post(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      validateRequest(addCompanyValidation),
    ],
    addCompany
  );

router
  .route('/:_id')
  .put(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      objectIdValidation(),
      validateRequest(updateCompanyValidation),
    ],
    updateCompany
  );

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      objectIdValidation(),
    ],
    deleteCompany
  );

router
  .route('/')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      validateQuery(getCompanyValidation),
    ],
    getCompany
  );

router
  .route('/:_id')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      objectIdValidation(),
    ],
    getCompanyById
  );

module.exports = router;
