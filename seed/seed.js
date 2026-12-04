const mongoose = require('mongoose');
const env = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Trip = require('../models/Trip');
const ItineraryItem = require('../models/ItineraryItem');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { tripEndDate } = require('../utils/availability');
const { startOfToday } = require('../utils/helpers');
const data = require('./data');

const DAY = 24 * 60 * 60 * 1000;
const daysFromToday = (days) => new Date(startOfToday().getTime() + days * DAY);

async function createUser(details, password) {
  const user = new User(details);
  await user.setPassword(password);
  return user.save();
}

async function seed() {
  if (env.nodeEnv === 'production') {
    throw new Error('Seeding is disabled in production because it erases data');
  }
  await connectDB();

  const models = [User, Destination, Package, Trip, ItineraryItem, Booking, Review];
  await Promise.all(models.map((Model) => Model.deleteMany({})));
  await Promise.all(models.map((Model) => Model.syncIndexes()));

  const admin = await createUser(
    { name: 'Site Admin', email: 'admin@yatradesk.local', role: 'admin' },
    'Admin@123'
  );
  const provider = await createUser(
    {
      name: 'Rohan Mehta',
      email: 'provider@yatradesk.local',
      role: 'provider',
      companyName: 'Blue Route Holidays',
      phone: '9000000002',
    },
    'Provider@123'
  );
  const traveller = await createUser(
    {
      name: 'Aisha Verma',
      email: 'traveller@yatradesk.local',
      role: 'traveller',
      city: 'Delhi',
      phone: '9000000003',
      preferences: 'Quiet places, vegetarian food',
      savedTravellers: [{ name: 'Aisha Verma', age: 24, relation: 'Self' }],
    },
    'Traveller@123'
  );

  const destinations = await Destination.create(
    data.destinations.map(({ image, ...item }) => ({
      ...item,
      images: [image],
      createdBy: admin._id,
    }))
  );
  const byName = new Map(destinations.map((item) => [item.name, item]));

  const packages = await Package.create(
    data.packages.map(([place, title, type, price, durationDays, capacity, inclusions]) => ({
      providerId: provider._id,
      destinationId: byName.get(place)._id,
      title,
      type,
      price,
      durationDays,
      capacity,
      inclusions,
      description: `${title} arranged by Blue Route Holidays in ${place}, with local support throughout.`,
      images: byName.get(place).images,
      availableFrom: daysFromToday(-60),
      availableTo: daysFromToday(365),
    }))
  );

  const trip = await Trip.create({
    userId: traveller._id,
    destinationId: byName.get('Jaipur')._id,
    title: 'Winter break in Jaipur',
    startDate: daysFromToday(20),
    endDate: daysFromToday(22),
    travellers: 2,
    notes: 'Keep one evening free for shopping.',
  });
  await ItineraryItem.create([
    {
      tripId: trip._id,
      dayNumber: 1,
      order: 1,
      time: '10:00',
      title: 'Amber Fort',
      location: 'Amer',
    },
    {
      tripId: trip._id,
      dayNumber: 1,
      order: 2,
      time: '17:00',
      title: 'Johari Bazaar',
      location: 'Old city',
    },
    {
      tripId: trip._id,
      dayNumber: 2,
      order: 1,
      time: '09:00',
      title: 'Hawa Mahal and City Palace',
    },
  ]);

  const makeBooking = (ref, travelPackage, offset, status) => {
    const startDate = daysFromToday(offset);
    return {
      bookingRef: ref,
      userId: traveller._id,
      providerId: provider._id,
      packageId: travelPackage._id,
      packageTitle: travelPackage.title,
      unitPrice: travelPackage.price,
      startDate,
      endDate: tripEndDate(startDate, travelPackage.durationDays),
      travellers: [{ name: 'Aisha Verma', age: 24 }],
      contactPhone: '9000000003',
      total: travelPackage.price,
      status,
      paymentStatus: 'paid',
      paymentRef: `TESTPAY-${ref.slice(4)}`,
    };
  };

  const [completed] = await Booking.create([
    makeBooking('TRV-LOCAL0001', packages[0], -30, 'completed'),
    makeBooking('TRV-LOCAL0002', packages[3], -15, 'completed'),
    makeBooking('TRV-LOCAL0003', packages[2], 20, 'pending'),
  ]);

  await Review.create({
    userId: traveller._id,
    packageId: completed.packageId,
    bookingId: completed._id,
    rating: 5,
    comment: 'Smooth transfers and the stay was a short walk from the beach.',
  });

  console.log('Initial records added.');
  console.log('Admin      admin@yatradesk.local      Admin@123');
  console.log('Provider   provider@yatradesk.local   Provider@123');
  console.log('Traveller  traveller@yatradesk.local  Traveller@123');
}

seed()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
