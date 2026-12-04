const User = require('../models/User');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Booking = require('../models/Booking');
const Trip = require('../models/Trip');
const Review = require('../models/Review');
const asyncHandler = require('../utils/asyncHandler');
const { startOfToday } = require('../utils/helpers');

const countBy = (items, key) =>
  items.reduce((result, item) => ({ ...result, [item[key]]: (result[item[key]] || 0) + 1 }), {});

const revenue = (bookings) =>
  bookings
    .filter((booking) => booking.paymentStatus === 'paid')
    .reduce((sum, booking) => sum + booking.total, 0);

async function travellerStats(user) {
  const [trips, bookings, reviews] = await Promise.all([
    Trip.countDocuments({ userId: user._id }),
    Booking.find({ userId: user._id }).sort({ startDate: 1 }),
    Review.countDocuments({ userId: user._id }),
  ]);
  const upcoming = bookings.filter(
    (booking) =>
      booking.startDate >= startOfToday() && ['pending', 'confirmed'].includes(booking.status)
  );
  return {
    cards: {
      'Planned trips': trips,
      'Upcoming bookings': upcoming.length,
      'Saved destinations': user.savedDestinations.length,
      'Reviews written': reviews,
    },
    upcoming: upcoming.slice(0, 5),
  };
}

async function providerStats(user) {
  const [packages, bookings] = await Promise.all([
    Package.countDocuments({ providerId: user._id }),
    Booking.find({ providerId: user._id }).sort({ createdAt: -1 }),
  ]);
  const byStatus = countBy(bookings, 'status');
  return {
    cards: {
      'My packages': packages,
      'Total bookings': bookings.length,
      'Awaiting decision': byStatus.pending || 0,
      'Paid revenue': revenue(bookings),
    },
    byStatus,
    recent: bookings.slice(0, 5),
  };
}

async function adminStats() {
  const [users, destinations, packages, bookings] = await Promise.all([
    User.find(),
    Destination.countDocuments(),
    Package.countDocuments(),
    Booking.find().sort({ createdAt: -1 }),
  ]);
  const byPackage = countBy(bookings, 'packageTitle');
  return {
    cards: {
      Users: users.length,
      Destinations: destinations,
      Packages: packages,
      'Paid revenue': revenue(bookings),
    },
    byStatus: countBy(bookings, 'status'),
    byRole: countBy(users, 'role'),
    topPackages: Object.entries(byPackage)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([title, count]) => ({ title, count })),
    recent: bookings.slice(0, 5),
  };
}

const BUILDERS = { traveller: travellerStats, provider: providerStats, admin: adminStats };

exports.summary = asyncHandler(async (req, res) => {
  res.json(await BUILDERS[req.user.role](req.user));
});
