const Booking = require('../models/Booking');

const DAY = 24 * 60 * 60 * 1000;

const tripEndDate = (startDate, durationDays) =>
  new Date(startDate.getTime() + (durationDays - 1) * DAY);

// Seats left on a departure date. Pending and confirmed bookings hold seats.
async function seatsLeft(travelPackage, startDate) {
  const bookings = await Booking.find({
    packageId: travelPackage._id,
    startDate,
    status: { $in: ['pending', 'confirmed'] },
  });
  const taken = bookings.reduce((sum, booking) => sum + booking.travellers.length, 0);
  return Math.max(travelPackage.capacity - taken, 0);
}

module.exports = { tripEndDate, seatsLeft };
