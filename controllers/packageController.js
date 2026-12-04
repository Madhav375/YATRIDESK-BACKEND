const Package = require('../models/Package');
const Destination = require('../models/Destination');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { seatsLeft } = require('../utils/availability');
const {
  pick,
  searchRegex,
  getPagination,
  pageInfo,
  parseDate,
  startOfToday,
  toList,
  isOwner,
  findOr404,
} = require('../utils/helpers');

const FIELDS = [
  'destinationId',
  'title',
  'type',
  'description',
  'price',
  'durationDays',
  'capacity',
  'availableFrom',
  'availableTo',
  'status',
];

const SORTS = {
  newest: { createdAt: -1 },
  priceLow: { price: 1 },
  priceHigh: { price: -1 },
};

function readBody(body) {
  const data = pick(body, FIELDS);
  ['inclusions', 'images'].forEach((key) => {
    const list = toList(body[key]);
    if (list) data[key] = list;
  });
  return data;
}

async function validate(travelPackage) {
  await travelPackage.validate();
  if (travelPackage.availableTo < travelPackage.availableFrom) {
    throw new ApiError(400, 'Available-to date must be after the available-from date');
  }
  if (!(await Destination.findById(travelPackage.destinationId))) {
    throw new ApiError(400, 'Selected destination does not exist');
  }
}

const canManage = (travelPackage, user) =>
  Boolean(user) && (user.role === 'admin' || isOwner(travelPackage.providerId, user));

exports.list = asyncHandler(async (req, res) => {
  const { search, type, destination, minPrice, maxPrice, sort } = req.query;
  const filter = { status: 'published' };

  if (search) filter.title = searchRegex(search);
  if (type) filter.type = String(type);
  if (/^[a-f\d]{24}$/i.test(destination || '')) filter.destinationId = destination;
  if (Number(minPrice) || Number(maxPrice)) {
    filter.price = {};
    if (Number(minPrice)) filter.price.$gte = Number(minPrice);
    if (Number(maxPrice)) filter.price.$lte = Number(maxPrice);
  }

  const paging = getPagination(req.query);
  const [items, total] = await Promise.all([
    Package.find(filter)
      .populate('destinationId', 'name location')
      .sort(SORTS[sort] || SORTS.newest)
      .skip(paging.skip)
      .limit(paging.limit),
    Package.countDocuments(filter),
  ]);

  res.json({ items, ...pageInfo(total, paging) });
});

// Packages for the management screens: providers see their own, admins see all.
exports.listManaged = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { providerId: req.user._id };
  const items = await Package.find(filter)
    .populate('destinationId', 'name')
    .populate('providerId', 'name companyName')
    .sort({ createdAt: -1 });
  res.json({ items });
});

exports.getOne = asyncHandler(async (req, res) => {
  const travelPackage = await findOr404(
    Package.findById(req.params.id)
      .populate('destinationId', 'name location')
      .populate('providerId', 'name companyName'),
    'Package'
  );
  if (travelPackage.status !== 'published' && !canManage(travelPackage, req.user)) {
    throw new ApiError(404, 'Package not found');
  }

  const reviews = await Review.find({ packageId: travelPackage._id })
    .populate('userId', 'name')
    .sort({ createdAt: -1 });
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  res.json({ package: travelPackage, reviews, rating: Number(average.toFixed(1)) });
});

exports.availability = asyncHandler(async (req, res) => {
  const travelPackage = await findOr404(Package.findById(req.params.id), 'Package');
  const date = parseDate(req.query.date, 'Travel date');
  const inWindow =
    date >= startOfToday() &&
    date >= travelPackage.availableFrom &&
    date <= travelPackage.availableTo;

  res.json({
    available: inWindow && travelPackage.status === 'published',
    seatsLeft: inWindow ? await seatsLeft(travelPackage, date) : 0,
  });
});

exports.create = asyncHandler(async (req, res) => {
  const travelPackage = new Package({ ...readBody(req.body), providerId: req.user._id });
  await validate(travelPackage);
  await travelPackage.save();
  res.status(201).json({ package: travelPackage });
});

exports.update = asyncHandler(async (req, res) => {
  const travelPackage = await findOr404(Package.findById(req.params.id), 'Package');
  if (!canManage(travelPackage, req.user)) {
    throw new ApiError(403, 'You can only edit your own packages');
  }
  Object.assign(travelPackage, readBody(req.body));
  await validate(travelPackage);
  await travelPackage.save();
  res.json({ package: travelPackage });
});

exports.remove = asyncHandler(async (req, res) => {
  const travelPackage = await findOr404(Package.findById(req.params.id), 'Package');
  if (!canManage(travelPackage, req.user)) {
    throw new ApiError(403, 'You can only delete your own packages');
  }
  if (await Booking.countDocuments({ packageId: travelPackage._id })) {
    throw new ApiError(409, 'This package has bookings. Change its status to draft instead.');
  }
  await travelPackage.deleteOne();
  res.json({ message: 'Package deleted' });
});
