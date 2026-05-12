const express = require('express');
const authRoleMiddleware = require('../middleware/authRole.middleware');
const {
  validateQuery,
} = require('../middleware/validateRequest.middleware');
const { deleteDevice } = require('../controllers/device/delete');
const { getDeviceById } = require('../controllers/device/getById');
const { getDevice, getDeviceValidation } = require('../controllers/device/list');
const { objectIdValidation } = require('../validations');
const router = express.Router();

router
  .route('/:_id')
  .delete(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    deleteDevice
  );

router
  .route('/')
  .get(
    [authRoleMiddleware.verifyToken, validateQuery(getDeviceValidation)],
    getDevice
  );

router
  .route('/:_id')
  .get(
    [
      authRoleMiddleware.verifyToken,
      authRoleMiddleware.verifyAdminPermission,
      objectIdValidation(),
    ],
    getDeviceById
  );

module.exports = router;
