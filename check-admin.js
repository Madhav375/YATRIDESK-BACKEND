require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function check() {
  await mongoose.connect(process.env.MONGO_URI);

  const user = await User.findOne({
    email: 'admin@yatridesk.local'
  }).select('+passwordHash');

  if (!user) {
    console.log('Admin not found');
  } else {
    console.log('Admin found:', user.email);
    console.log('Password matches:', await user.checkPassword('Admin@123'));
  }

  await mongoose.disconnect();
}

check().catch(console.error);