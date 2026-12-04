const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick } = require('../utils/helpers');

const signToken = (user) =>
  jwt.sign({ id: String(user._id), version: user.tokenVersion }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function checkNewPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) {
    throw new ApiError(400, 'Password must contain letters and numbers');
  }
}

const normaliseEmail = (email) =>
  String(email || '')
    .trim()
    .toLowerCase();

exports.register = asyncHandler(async (req, res) => {
  const data = pick(req.body, ['name', 'phone', 'companyName']);
  const email = normaliseEmail(req.body.email);
  const role = req.body.role || 'traveller';

  // Admin accounts are never created from the public form.
  if (!['traveller', 'provider'].includes(role)) {
    throw new ApiError(400, 'Choose either traveller or provider');
  }
  if (role === 'provider' && !data.companyName) {
    throw new ApiError(400, 'Company name is required for providers');
  }
  checkNewPassword(req.body.password);

  if (await User.findOne({ email })) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = new User({ ...data, email, role });
  await user.setPassword(req.body.password);
  await user.save();

  res.status(201).json({ token: signToken(user), user: user.toSafeObject() });
});

exports.login = asyncHandler(async (req, res) => {
  const email = normaliseEmail(req.body.email);
  const { password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.checkPassword(String(password)))) {
    throw new ApiError(401, 'Incorrect email or password');
  }
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');

  res.json({ token: signToken(user), user: user.toSafeObject() });
});

exports.me = (req, res) => res.json({ user: req.user.toSafeObject() });

exports.updateProfile = asyncHandler(async (req, res) => {
  Object.assign(
    req.user,
    pick(req.body, ['name', 'phone', 'city', 'preferences', 'companyName', 'savedTravellers'])
  );
  await req.user.save();
  res.json({ user: req.user.toSafeObject() });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!(await user.checkPassword(String(currentPassword || '')))) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  checkNewPassword(newPassword);

  await user.setPassword(newPassword);
  user.tokenVersion += 1;
  await user.save();

  res.json({ message: 'Password changed', token: signToken(user) });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: normaliseEmail(req.body.email) });
  const response = { message: 'If that email is registered, a reset link has been created.' };

  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = hashToken(token);
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    if (env.showResetLink) {
      response.resetLink = `${env.clientUrl}/reset-password/${token}`;
      console.log(`Password reset link for ${user.email}: ${response.resetLink}`);
    }
  }

  res.json(response);
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetTokenHash: hashToken(String(req.params.token)),
    resetTokenExpires: { $gt: new Date() },
  });
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');

  checkNewPassword(req.body.password);
  await user.setPassword(req.body.password);
  user.tokenVersion += 1;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();

  res.json({ message: 'Password updated. You can log in now.' });
});
