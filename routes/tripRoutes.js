const express = require('express');
const controller = require('../controllers/tripController');
const { protect, authorize } = require('../middleware/auth');
const validateId = require('../middleware/validateId');

const router = express.Router();
router.param('id', validateId);
router.param('itemId', validateId);
router.use(protect, authorize('traveller'));

router.get('/', controller.list);
router.post('/', controller.create);
router.get('/:id', controller.getOne);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

router.post('/:id/items', controller.addItem);
router.put('/:id/items/:itemId', controller.updateItem);
router.patch('/:id/items/:itemId/move', controller.moveItem);
router.delete('/:id/items/:itemId', controller.removeItem);

module.exports = router;
