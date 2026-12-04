const Trip = require('../models/Trip');
const ItineraryItem = require('../models/ItineraryItem');
const Destination = require('../models/Destination');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, parseDate, startOfToday, findOr404 } = require('../utils/helpers');

const TRIP_FIELDS = ['title', 'destinationId', 'startDate', 'endDate', 'travellers', 'notes'];
const ITEM_FIELDS = ['dayNumber', 'title', 'location', 'time', 'notes'];
const DAY = 24 * 60 * 60 * 1000;

const countDays = (trip) => Math.round((trip.endDate - trip.startDate) / DAY) + 1;

// A trip is only ever visible to the traveller who created it.
const findOwnTrip = (req) =>
  findOr404(Trip.findOne({ _id: req.params.id, userId: req.user._id }), 'Trip');

async function validateTrip(trip, { isNew }) {
  await trip.validate();
  parseDate(trip.startDate, 'Start date');
  if (trip.endDate < trip.startDate) {
    throw new ApiError(400, 'End date cannot be before the start date');
  }
  if (isNew && trip.startDate < startOfToday()) {
    throw new ApiError(400, 'Start date cannot be in the past');
  }
  if (countDays(trip) > 60) throw new ApiError(400, 'A trip can be at most 60 days long');
  if (!(await Destination.findById(trip.destinationId))) {
    throw new ApiError(400, 'Selected destination does not exist');
  }
}

const listItems = (tripId) => ItineraryItem.find({ tripId }).sort({ dayNumber: 1, order: 1 });

exports.list = asyncHandler(async (req, res) => {
  const items = await Trip.find({ userId: req.user._id })
    .populate('destinationId', 'name images')
    .sort({ startDate: 1 });
  res.json({ items });
});

exports.getOne = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  await trip.populate('destinationId', 'name location images');
  const [itinerary, bookings] = await Promise.all([
    listItems(trip._id),
    Booking.find({ tripId: trip._id }),
  ]);
  res.json({ trip, itinerary, bookings });
});

exports.create = asyncHandler(async (req, res) => {
  const trip = new Trip({ ...pick(req.body, TRIP_FIELDS), userId: req.user._id });
  await validateTrip(trip, { isNew: true });
  await trip.save();
  res.status(201).json({ trip });
});

exports.update = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  Object.assign(trip, pick(req.body, TRIP_FIELDS));
  await validateTrip(trip, { isNew: false });

  const lastItem = await ItineraryItem.findOne({ tripId: trip._id }).sort({ dayNumber: -1 });
  if (lastItem && lastItem.dayNumber > countDays(trip)) {
    throw new ApiError(
      400,
      `Move or delete activities after day ${countDays(trip)} before shortening the trip`
    );
  }

  await trip.save();
  res.json({ trip });
});

exports.remove = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  await ItineraryItem.deleteMany({ tripId: trip._id });
  await Booking.updateMany({ tripId: trip._id }, { $unset: { tripId: 1 } });
  await trip.deleteOne();
  res.json({ message: 'Trip deleted' });
});

function checkDay(dayNumber, trip) {
  const day = Number(dayNumber);
  if (!Number.isInteger(day) || day < 1 || day > countDays(trip)) {
    throw new ApiError(400, `Day must be between 1 and ${countDays(trip)}`);
  }
}

async function nextOrder(tripId, dayNumber) {
  const last = await ItineraryItem.findOne({ tripId, dayNumber }).sort({ order: -1 });
  return last ? last.order + 1 : 1;
}

const findItem = (req, trip) =>
  findOr404(ItineraryItem.findOne({ _id: req.params.itemId, tripId: trip._id }), 'Activity');

exports.addItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const data = pick(req.body, ITEM_FIELDS);
  checkDay(data.dayNumber, trip);
  await ItineraryItem.create({
    ...data,
    tripId: trip._id,
    order: await nextOrder(trip._id, Number(data.dayNumber)),
  });
  res.status(201).json({ itinerary: await listItems(trip._id) });
});

exports.updateItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const item = await findItem(req, trip);
  const data = pick(req.body, ITEM_FIELDS);

  if (data.dayNumber !== undefined) {
    checkDay(data.dayNumber, trip);
    if (Number(data.dayNumber) !== item.dayNumber) {
      item.order = await nextOrder(trip._id, Number(data.dayNumber));
    }
  }
  Object.assign(item, data);
  await item.save();
  res.json({ itinerary: await listItems(trip._id) });
});

// Swaps an activity with its neighbour on the same day.
exports.moveItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const item = await findItem(req, trip);
  const { direction } = req.body;
  if (!['up', 'down'].includes(direction)) throw new ApiError(400, 'Direction must be up or down');

  const sameDay = await ItineraryItem.find({ tripId: trip._id, dayNumber: item.dayNumber }).sort({
    order: 1,
  });
  const index = sameDay.findIndex((entry) => String(entry._id) === String(item._id));
  const other = sameDay[direction === 'up' ? index - 1 : index + 1];

  if (other) {
    const current = sameDay[index];
    [current.order, other.order] = [other.order, current.order];
    await Promise.all([current.save(), other.save()]);
  }
  res.json({ itinerary: await listItems(trip._id) });
});

exports.removeItem = asyncHandler(async (req, res) => {
  const trip = await findOwnTrip(req);
  const item = await findItem(req, trip);
  await item.deleteOne();
  res.json({ itinerary: await listItems(trip._id) });
});
