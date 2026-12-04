
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String,
      required: true,
      unique: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
    },

    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
    },

    // Copied at booking time so later package edits do not change old bookings.
    packageTitle: {
      type: String,
      required: true,
    },

    unitPrice: {
      type: Number,
      required: true,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    travellers: [
      {
        name: {
          type: String,
          required: [true, 'Traveller name is required'],
          trim: true,
        },
        age: {
          type: Number,
          required: [true, 'Traveller age is required'],
          min: 0,
          max: 120,
        },
      },
    ],

    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },

    requests: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },

    total: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'],
      default: 'pending',
    },

    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'failed', 'refunded'],
      default: 'unpaid',
    },

    paymentRef: {
      type: String,
      default: '',
    },

    // Razorpay Test Mode order reference.
    razorpayOrderId: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
