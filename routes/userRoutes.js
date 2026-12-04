const express = require('express');
const controller = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const validateId = require('../middleware/validateId');

const router = express.Router();
router.param('id', validateId);
router.use(protect, authorize('admin'));

router.get('/', controller.list);
router.patch('/:id', controller.update);

module.exports = router;
