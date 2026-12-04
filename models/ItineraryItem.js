const mongoose = require('mongoose');

const itineraryItemSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
    dayNumber: { type: Number, required: [true, 'Day is required'], min: 1 },
    order: { type: Number, default: 0 },
    title: { type: String, required: [true, 'Activity title is required'], trim: true },
    location: { type: String, trim: true, default: '' },
    time: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ItineraryItem', itineraryItemSchema);
