const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'Destination is required'],
    },
    title: { type: String, required: [true, 'Title is required'], trim: true },
    type: { type: String, enum: ['Tour', 'Hotel', 'Activity'], default: 'Tour' },
    description: {
      type: String,
      required: [true, 'Description is required'],
      minlength: [20, 'Description must be at least 20 characters'],
    },
    inclusions: [{ type: String, trim: true }],
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be above 0'],
    },
    durationDays: { type: Number, required: [true, 'Duration is required'], min: 1, max: 60 },
    capacity: { type: Number, required: [true, 'Capacity is required'], min: 1, max: 1000 },
    availableFrom: { type: Date, required: [true, 'Available-from date is required'] },
    availableTo: { type: Date, required: [true, 'Available-to date is required'] },
    images: [{ type: String, trim: true }],
    status: { type: String, enum: ['published', 'draft'], default: 'published' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Package', packageSchema);
