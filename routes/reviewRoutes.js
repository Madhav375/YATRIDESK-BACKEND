const express = require('express');
const controller = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');
const validateId = require('../middleware/validateId');

const router = express.Router();
router.param('id', validateId);
router.use(protect);

router.get('/', authorize('traveller', 'admin'), controller.list);
router.post('/', authorize('traveller'), controller.create);
router.put('/:id', authorize('traveller'), controller.update);
router.delete('/:id', authorize('traveller', 'admin'), controller.remove);

module.exports = router;
