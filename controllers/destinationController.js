const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Trip = require('../models/Trip');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  pick,
  searchRegex,
  getPagination,
  pageInfo,
  toList,
  isOwner,
  findOr404,
} = require('../utils/helpers');

const FIELDS = ['name', 'location', 'category', 'bestSeason', 'description'];

function readBody(body) {
  const data = pick(body, FIELDS);
  const images = toList(body.images);
  if (images) data.images = images;
  return data;
}

function ensureCanManage(destination, user) {
  if (user.role !== 'admin' && !isOwner(destination.createdBy, user)) {
    throw new ApiError(403, 'You can only manage destinations you added');
  }
}

exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const regex = searchRegex(req.query.search);
    filter.$or = [{ name: regex }, { location: regex }];
  }
  if (req.query.category) filter.category = String(req.query.category);
  if (req.query.season) filter.bestSeason = searchRegex(String(req.query.season));

  const paging = getPagination(req.query);
  const [items, total] = await Promise.all([
    Destination.find(filter).sort({ name: 1 }).skip(paging.skip).limit(paging.limit),
    Destination.countDocuments(filter),
  ]);

  res.json({ items, categories: Destination.CATEGORIES, ...pageInfo(total, paging) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const destination = await findOr404(Destination.findById(req.params.id), 'Destination');
  const packages = await Package.find({ destinationId: destination._id, status: 'published' }).sort(
    {
      price: 1,
    }
  );
  res.json({ destination, packages });
});

exports.create = asyncHandler(async (req, res) => {
  const destination = await Destination.create({ ...readBody(req.body), createdBy: req.user._id });
  res.status(201).json({ destination });
});

exports.update = asyncHandler(async (req, res) => {
  const destination = await findOr404(Destination.findById(req.params.id), 'Destination');
  ensureCanManage(destination, req.user);
  Object.assign(destination, readBody(req.body));
  await destination.save();
  res.json({ destination });
});

exports.remove = asyncHandler(async (req, res) => {
  const destination = await findOr404(Destination.findById(req.params.id), 'Destination');
  ensureCanManage(destination, req.user);

  const [packages, trips] = await Promise.all([
    Package.countDocuments({ destinationId: destination._id }),
    Trip.countDocuments({ destinationId: destination._id }),
  ]);
  if (packages || trips) {
    throw new ApiError(409, 'This destination is used by packages or trips and cannot be deleted');
  }

  await destination.deleteOne();
  await User.updateMany({}, { $pull: { savedDestinations: destination._id } });
  res.json({ message: 'Destination deleted' });
});

exports.listSaved = asyncHandler(async (req, res) => {
  const items = await Destination.find({ _id: { $in: req.user.savedDestinations } });
  res.json({ items });
});

exports.toggleSaved = asyncHandler(async (req, res) => {
  const destination = await findOr404(Destination.findById(req.params.id), 'Destination');
  const id = String(destination._id);
  const alreadySaved = req.user.savedDestinations.some((item) => String(item) === id);

  if (alreadySaved) req.user.savedDestinations.pull(destination._id);
  else req.user.savedDestinations.push(destination._id);
  await req.user.save();

  res.json({ saved: !alreadySaved, user: req.user.toSafeObject() });
});
