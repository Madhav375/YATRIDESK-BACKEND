
const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const Trip = require('../models/Trip');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { seatsLeft, tripEndDate } = require('../utils/availability');
const {
  getPagination,
  pageInfo,
  parseDate,
  startOfToday,
  isOwner,
  findOr404,
} = require('../utils/helpers');

// Initialize Razorpay only when a payment is requested.
function getRazorpay() {
  if (
    !env.razorpayKeyId ||
    !env.razorpayKeySecret ||
    !env.razorpayKeyId.startsWith('rzp_test_')
  ) {
    throw new ApiError(503, 'Razorpay Test Mode is not configured correctly');
  }

  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
}

// Which status changes a provider or admin may make.
const NEXT_STATUS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
};

const makeRef = (prefix) =>
  `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

const refundIfPaid = (booking) => {
  if (booking.paymentStatus === 'paid') {
    booking.paymentStatus = 'refunded';
  }
};

function scopeFor(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'provider') return { providerId: user._id };
  return { userId: user._id };
}

// Loads a booking only if it belongs to the person asking.
const findVisibleBooking = (req) =>
  findOr404(
    Booking.findOne({ _id: req.params.id, ...scopeFor(req.user) }),
    'Booking'
  );

exports.create = asyncHandler(async (req, res) => {
  const { packageId, tripId, travellers, contactPhone, requests } = req.body;

  if (!/^[a-f\d]{24}$/i.test(packageId || '')) {
    throw new ApiError(400, 'Select a package');
  }

  const travelPackage = await findOr404(
    Package.findById(packageId),
    'Package'
  );

  if (travelPackage.status !== 'published') {
    throw new ApiError(400, 'This package is not open for booking');
  }

  const startDate = parseDate(req.body.startDate, 'Travel date');

  if (startDate < startOfToday()) {
    throw new ApiError(400, 'Travel date cannot be in the past');
  }

  if (
    startDate < travelPackage.availableFrom ||
    startDate > travelPackage.availableTo
  ) {
    throw new ApiError(400, 'The package is not available on this date');
  }

  if (!Array.isArray(travellers) || travellers.length === 0) {
    throw new ApiError(400, 'Add at least one traveller');
  }

  if (!/^[+\d][\d\s-]{7,15}$/.test(String(contactPhone || '').trim())) {
    throw new ApiError(400, 'Enter a valid contact phone number');
  }

  const duplicate = await Booking.findOne({
    userId: req.user._id,
    packageId: travelPackage._id,
    startDate,
    status: { $in: ['pending', 'confirmed'] },
  });

  if (duplicate) {
    throw new ApiError(
      409,
      `You already booked this date (${duplicate.bookingRef})`
    );
  }

  const remaining = await seatsLeft(travelPackage, startDate);

  if (travellers.length > remaining) {
    throw new ApiError(409, `Only ${remaining} seat(s) left on this date`);
  }

  if (
    tripId &&
    !(await Trip.findOne({
      _id: String(tripId),
      userId: req.user._id,
    }))
  ) {
    throw new ApiError(400, 'Selected trip was not found');
  }

  const booking = await Booking.create({
    bookingRef: makeRef('TRV'),
    userId: req.user._id,
    packageId: travelPackage._id,
    providerId: travelPackage.providerId,
    tripId: tripId || undefined,
    packageTitle: travelPackage.title,
    unitPrice: travelPackage.price,
    startDate,
    endDate: tripEndDate(startDate, travelPackage.durationDays),
    travellers: travellers.map((person) => ({
      name: person?.name,
      age: person?.age,
    })),
    contactPhone,
    requests,
    // Total is calculated on the server.
    total: travelPackage.price * travellers.length,
  });

  res.status(201).json({ booking });
});

exports.list = asyncHandler(async (req, res) => {
  const filter = scopeFor(req.user);

  if (req.query.status) {
    filter.status = String(req.query.status);
  }

  const paging = getPagination(req.query, 8);

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(paging.skip)
      .limit(paging.limit),
    Booking.countDocuments(filter),
  ]);

  res.json({ items, ...pageInfo(total, paging) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const booking = await findVisibleBooking(req);
  const review = await Review.findOne({ bookingId: booking._id });

  await booking.populate('userId', 'name email');
  await booking.populate('providerId', 'name companyName email phone');

  res.json({ booking, review });
});

// Create a Razorpay Test Mode order.
exports.pay = asyncHandler(async (req, res) => {
  const booking = await findOr404(
    Booking.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }),
    'Booking'
  );

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw new ApiError(400, `A ${booking.status} booking cannot be paid`);
  }

  if (booking.paymentStatus === 'paid') {
    throw new ApiError(409, 'This booking is already paid');
  }

  if (!Number.isFinite(booking.total) || booking.total <= 0) {
    throw new ApiError(400, 'Invalid booking amount');
  }

  const razorpay = getRazorpay();

  const amountInPaise = Math.round(booking.total * 100);

  if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
    throw new ApiError(400, 'Invalid payment amount');
  }

  const order = await razorpay.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: `booking_${booking._id}`,
    notes: {
      bookingRef: booking.bookingRef,
    },
  });

  booking.razorpayOrderId = order.id;
  booking.paymentStatus = 'unpaid';
  await booking.save();

  res.json({
    keyId: env.razorpayKeyId,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    booking,
  });
});

// Verify the Razorpay payment signature before marking a booking paid.
exports.verifyPayment = asyncHandler(async (req, res) => {
  const booking = await findOr404(
    Booking.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }),
    'Booking'
  );

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw new ApiError(400, `A ${booking.status} booking cannot be paid`);
  }

  if (booking.paymentStatus === 'paid') {
    throw new ApiError(409, 'This booking is already paid');
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    req.body;

  if (
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature
  ) {
    throw new ApiError(400, 'Payment verification details are incomplete');
  }

  if (
    !booking.razorpayOrderId ||
    booking.razorpayOrderId !== razorpay_order_id
  ) {
    throw new ApiError(400, 'Payment order does not match this booking');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const receivedBuffer = Buffer.from(razorpay_signature, 'hex');

  if (
    expectedBuffer.length !== receivedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    throw new ApiError(400, 'Payment signature verification failed');
  }

  booking.paymentStatus = 'paid';
  booking.paymentRef = razorpay_payment_id;
  await booking.save();

  res.json({
    booking,
    message: 'Razorpay Test Mode payment verified successfully',
  });
});

exports.cancel = asyncHandler(async (req, res) => {
  const booking = await findVisibleBooking(req);

  if (!isOwner(booking.userId, req.user)) {
    throw new ApiError(403, 'Only the traveller can cancel from here');
  }

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw new ApiError(400, `A ${booking.status} booking cannot be cancelled`);
  }

  if (booking.startDate <= startOfToday()) {
    throw new ApiError(
      400,
      'Bookings can only be cancelled before the travel date'
    );
  }

  booking.status = 'cancelled';
  refundIfPaid(booking);
  await booking.save();

  res.json({ booking });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const booking = await findVisibleBooking(req);
  const { status } = req.body;

  if (!NEXT_STATUS[booking.status].includes(status)) {
    throw new ApiError(
      400,
      `Cannot change a ${booking.status} booking to ${status}`
    );
  }

  if (status === 'confirmed' && booking.paymentStatus !== 'paid') {
    throw new ApiError(
      400,
      'The traveller has not completed payment yet'
    );
  }

  if (status === 'completed' && booking.endDate > startOfToday()) {
    throw new ApiError(
      400,
      'The booking can be completed once the travel dates are over'
    );
  }

  booking.status = status;

  if (['rejected', 'cancelled'].includes(status)) {
    refundIfPaid(booking);
  }

  await booking.save();
  res.json({ booking });
});
