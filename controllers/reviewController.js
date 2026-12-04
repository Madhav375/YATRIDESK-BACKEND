const Review = require('../models/Review');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, isOwner, findOr404 } = require('../utils/helpers');

exports.create = asyncHandler(async (req, res) => {
  const bookingId = String(req.body.bookingId || '');
  if (!/^[a-f\d]{24}$/i.test(bookingId)) throw new ApiError(400, 'Booking is required');

  const booking = await findOr404(
    Booking.findOne({ _id: bookingId, userId: req.user._id }),
    'Booking'
  );
  if (booking.status !== 'completed') {
    throw new ApiError(400, 'You can review a trip only after it is completed');
  }
  if (await Review.findOne({ bookingId: booking._id })) {
    throw new ApiError(409, 'You have already reviewed this booking');
  }

  const review = await Review.create({
    ...pick(req.body, ['rating', 'comment']),
    userId: req.user._id,
    bookingId: booking._id,
    packageId: booking.packageId,
  });
  res.status(201).json({ review });
});

exports.list = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { userId: req.user._id };
  const items = await Review.find(filter)
    .populate('userId', 'name')
    .populate('packageId', 'title')
    .sort({ createdAt: -1 });
  res.json({ items });
});

exports.update = asyncHandler(async (req, res) => {
  const review = await findOr404(Review.findById(req.params.id), 'Review');
  if (!isOwner(review.userId, req.user)) {
    throw new ApiError(403, 'You can only edit your own review');
  }
  Object.assign(review, pick(req.body, ['rating', 'comment']));
  await review.save();
  res.json({ review });
});

exports.remove = asyncHandler(async (req, res) => {
  const review = await findOr404(Review.findById(req.params.id), 'Review');
  if (req.user.role !== 'admin' && !isOwner(review.userId, req.user)) {
    throw new ApiError(403, 'You can only delete your own review');
  }
  await review.deleteOne();
  res.json({ message: 'Review deleted' });
});
