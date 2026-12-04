const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const savedTravellerSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Traveller name is required'], trim: true },
  age: { type: Number, required: [true, 'Traveller age is required'], min: 0, max: 120 },
  relation: { type: String, trim: true, default: '' },
});

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['traveller', 'provider', 'admin'], default: 'traveller' },
    phone: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    preferences: { type: String, trim: true, default: '', maxlength: 500 },
    companyName: { type: String, trim: true, default: '' },
    savedTravellers: [savedTravellerSchema],
    savedDestinations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Destination' }],
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 10);
};

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  const user = this.toObject();
  delete user.passwordHash;
  delete user.resetTokenHash;
  delete user.resetTokenExpires;
  delete user.tokenVersion;
  return user;
};

module.exports = mongoose.model('User', userSchema);
