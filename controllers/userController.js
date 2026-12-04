const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { searchRegex, getPagination, pageInfo, findOr404 } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const regex = searchRegex(req.query.search);
    filter.$or = [{ name: regex }, { email: regex }];
  }
  if (req.query.role) filter.role = String(req.query.role);

  const paging = getPagination(req.query, 10);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
    User.countDocuments(filter),
  ]);
  res.json({ items, ...pageInfo(total, paging) });
});

exports.update = asyncHandler(async (req, res) => {
  const user = await findOr404(User.findById(req.params.id), 'User');
  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot change your own role or status');
  }
  const { role, isActive } = req.body;
  if (role !== undefined) user.role = role;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  await user.save();
  res.json({ user: user.toSafeObject() });
});
