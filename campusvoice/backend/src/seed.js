require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { seedDatabase } = require('./utils/seedData');

async function run() {
  try {
    await connectDB();
    const summary = await seedDatabase({ reset: true });
    console.log('Seed completed successfully:', summary);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

run();
