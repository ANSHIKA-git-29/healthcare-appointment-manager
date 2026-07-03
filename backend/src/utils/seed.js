require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { ROLES } = require('../config/constants');
const logger = require('./logger');

const run = async () => {
  await connectDB();

  const email = process.env.ADMIN_EMAIL || 'admin@clinic.com';
  const existing = await User.findOne({ email });
  if (existing) {
    logger.info(`Admin already exists (${email}). Skipping seed.`);
  } else {
    await User.create({
      name: process.env.ADMIN_NAME || 'Clinic Admin',
      email,
      password: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
      role: ROLES.ADMIN,
    });
    logger.info(`Admin created: ${email} / (see ADMIN_PASSWORD in .env)`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  logger.error('Seed failed:', err);
  process.exit(1);
});
