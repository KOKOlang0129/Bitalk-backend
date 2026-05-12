const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateRequest,
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const {
  addParticipant,
  addParticipantValidation,
} = require('../controllers/participant/create');
// const {
//   updateParticipantValidation,
//   updateParticipant,
// } = require('../controllers/participant/update');
const { deleteParticipant } = require('../controllers/participant/delete');
const {
  getParticipantByUserId,
} = require('../controllers/participant/getByUserId');
const {
  getParticipant,
  getParticipantValidation,
} = require('../controllers/participant/list');
const { objectIdValidation } = require('../validations');
const {
  getMyConversationListValidation,
  getMyConversationList,
} = require('../controllers/participant/myConversationList');
const {
  getMyInfoInGroupValidation,
  getMyInfoInGroup,
} = require('../controllers/participant/getMyInfoInGroup');
const router = express.Router();

router
  .route('/user/getMyInfoInGroup')
  .get(
    [authRoleMiddleware.verifyToken, validateQuery(getMyInfoInGroupValidation)],
    getMyInfoInGroup
  );

router
  .route('/user/:_id')
  .get(
    [authRoleMiddleware.verifyToken, objectIdValidation()],
    getParticipantByUserId
  );

router
  .route('/myConversationList')
  .get(
    [
      authRoleMiddleware.verifyToken,
      validateQuery(getMyConversationListValidation),
    ],
    getMyConversationList
  );

router
  .route('/')
  .post(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      validateRequest(addParticipantValidation),
    ],
    addParticipant
  );

// router
//   .route('/:_id')
//   .put(
//     [
//       authRoleMiddleware.verifyToken,
//       authRoleMiddleware.verifySuperAdminPermission,
//       objectIdValidation(),
//       validateRequest(updateParticipantValidation),
//     ],
//     updateParticipant
//   );

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifySuperAdminPermission,
      objectIdValidation(),
    ],
    deleteParticipant
  );

router.route('/').get(
  [
    authRoleMiddleware.verifyToken,
    // authRoleMiddleware.verifySuperAdminPermission,
    validateQuery(getParticipantValidation),
  ],
  getParticipant
);

// router
//   .route('/:_id')
//   .get(
//     [
//       authRoleMiddleware.verifyToken,
//       authRoleMiddleware.verifySuperAdminPermission,
//       objectIdValidation(),
//     ],
//     getParticipantByUserId
//   );

module.exports = router;
