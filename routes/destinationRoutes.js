const express = require('express');
const controller = require('../controllers/destinationController');
const { protect, authorize } = require('../middleware/auth');
const validateId = require('../middleware/validateId');

const router = express.Router();
router.param('id', validateId);

const manager = [protect, authorize('admin', 'provider')];
const traveller = [protect, authorize('traveller')];

router.get('/', controller.list);
router.get('/saved', traveller, controller.listSaved);
router.get('/:id', controller.getOne);
router.post('/', manager, controller.create);
router.post('/:id/save', traveller, controller.toggleSaved);
router.put('/:id', manager, controller.update);
router.delete('/:id', manager, controller.remove);

module.exports = router;
