const express = require('express');
const controller = require('../controllers/packageController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const validateId = require('../middleware/validateId');

const router = express.Router();
router.param('id', validateId);

const manager = [protect, authorize('admin', 'provider')];

router.get('/', controller.list);
router.get('/manage', manager, controller.listManaged);
router.get('/:id', optionalAuth, controller.getOne);
router.get('/:id/availability', controller.availability);
router.post('/', protect, authorize('provider', 'admin'), controller.create);
router.put('/:id', manager, controller.update);
router.delete('/:id', manager, controller.remove);

module.exports = router;
