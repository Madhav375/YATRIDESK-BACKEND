
const express = require('express');
const controller = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const validateId = require('../middleware/validateId');

const router = express.Router();

router.param('id', validateId);
router.use(protect);

router.get('/', controller.list);

router.post('/', authorize('traveller'), controller.create);

router.get('/:id', controller.getOne);

// Create Razorpay Test Mode order.
router.post('/:id/pay', authorize('traveller'), controller.pay);

// Verify Razorpay payment signature.
router.post(
  '/:id/verify-payment',
  authorize('traveller'),
  controller.verifyPayment
);

router.patch('/:id/cancel', authorize('traveller'), controller.cancel);

router.patch(
  '/:id/status',
  authorize('provider', 'admin'),
  controller.updateStatus
);

module.exports = router;
