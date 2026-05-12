const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const { addUserValidation, addUser } = require('../controllers/user/create');
const {
  updateUser,
  updateUserValidation,
} = require('../controllers/user/update');
const { deleteUser } = require('../controllers/user/delete');
const { getUserById } = require('../controllers/user/getById');
const { getUserValidation, getUser } = require('../controllers/user/list');
const {
  loginAdmin,
  loginValidationAdmin,
} = require('../controllers/user/login');
const { logout } = require('../controllers/user/logout');
const { refreshToken } = require('../controllers/user/refreshToken');
const { revokeUser, revokeValidation } = require('../controllers/user/revoke');
const { objectIdValidation } = require('../validations');
// const {
//   resetPassword,
//   resetPasswordValidation,
// } = require('../controllers/user/forgotPassword/resetPassword');
const { getMe } = require('../controllers/user/getMe');
const {
  updateMe,
  updateMeValidation,
} = require('../controllers/user/updateMe');
const {
  searchUser,
  searchUserValidation,
} = require('../controllers/user/search');
const { getUserInfoById } = require('../controllers/user/getInfoById');
const {
  searchUserNoGroupValidation,
  searchUserNoGroup,
} = require('../controllers/user/searchNoGroup');
const {
  searchUserNoOrInGroupValidation,
  searchUserNoOrInGroup,
} = require('../controllers/user/searchNoOrInGroup');
const {
  settingLanguageValidation,
  settingLanguage,
} = require('../controllers/user/settingLanguage');
const {
  getSettingLanguageValidation,
  getSettingLanguage,
} = require('../controllers/user/getSettingLanguage');
const router = express.Router();

router
  .route('/setting/language')
  .post(
    [
      authRoleMiddleware.verifyToken,
      validateRequest(settingLanguageValidation),
    ],
    settingLanguage
  );

router
  .route('/setting/language')
  .get(
    [
      authRoleMiddleware.verifyToken,
      validateQuery(getSettingLanguageValidation),
    ],
    getSettingLanguage
  );

router
  .route('/getInfor/:_id')
  .get([authRoleMiddleware.verifyToken], getUserInfoById);

router
  .route('/search/noOrInGroup')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      validateQuery(searchUserNoOrInGroupValidation),
    ],
    searchUserNoOrInGroup
  );

router
  .route('/search/noGroup')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      validateQuery(searchUserNoGroupValidation),
    ],
    searchUserNoGroup
  );

router
  .route('/search')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      validateQuery(searchUserValidation),
    ],
    searchUser
  );

router.route('/getMe').get([authRoleMiddleware.verifyToken], getMe);

router
  .route('/updateMe')
  .put(
    [authRoleMiddleware.verifyToken, validateRequest(updateMeValidation)],
    updateMe
  );

// router
//   .route('/resetPassword')
//   .post(
//     [authRoleMiddleware.verifyToken, validateRequest(resetPasswordValidation)],
//     resetPassword
//   );

router
  .route('/login')
  .post([validateRequest(loginValidationAdmin)], loginAdmin);

router.route('/logout').post(logout);

router.route('/refreshToken').post(refreshToken);

// REQ-Y-02 C: manual revoke endpoint (admin presses button → user.isExpired = true)
router
  .route('/revoke')
  .post(
    [authRoleMiddleware.verifyToken],
    validateRequest(revokeValidation),
    revokeUser
  );

router
  .route('/')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      validateQuery(getUserValidation),
    ],
    getUser
  );

router
  .route('/')
  .post(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      validateRequest(addUserValidation),
    ],
    addUser
  );

router
  .route('/:_id')
  .put(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
      validateRequest(updateUserValidation),
    ],
    updateUser
  );

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    deleteUser
  );

router
  .route('/:_id')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    getUserById
  );

module.exports = router;
