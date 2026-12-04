const mongoose = require('mongoose');

const CATEGORIES = ['Beach', 'Mountain', 'Heritage', 'Wildlife', 'City', 'Spiritual'];

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, unique: true },
    location: { type: String, required: [true, 'State or country is required'], trim: true },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Choose a valid category' },
    },
    bestSeason: { type: String, required: [true, 'Best time to visit is required'], trim: true },
    description: {
      type: String,
      required: [true, 'Description is required'],
      minlength: [30, 'Description must be at least 30 characters'],
    },
    images: [{ type: String, trim: true }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

destinationSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model('Destination', destinationSchema);
