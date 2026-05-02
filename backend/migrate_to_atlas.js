require('dns').setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Load models
const User = require('./models/User');
const FoodListing = require('./models/FoodListing');

async function migrate() {
  const ATLAS_URI = process.env.MONGODB_URI;
  const dbPath = path.join(__dirname, '.mongo_data');

  if (!fs.existsSync(dbPath)) {
    console.error('Local data directory .mongo_data not found!');
    return;
  }

  console.log('Starting local database from .mongo_data...');
  const mongod = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger' }
  });
  const localUri = mongod.getUri();
  
  console.log('Connecting to local source DB...');
  const sourceConn = await mongoose.createConnection(localUri).asPromise();
  const SourceUser = sourceConn.model('User', User.schema);
  const SourceFoodListing = sourceConn.model('FoodListing', FoodListing.schema);

  console.log('Connecting to Atlas destination DB...');
  const destConn = await mongoose.createConnection(ATLAS_URI, { dbName: 'food_distribution' }).asPromise();
  const DestUser = destConn.model('User', User.schema);
  const DestFoodListing = destConn.model('FoodListing', FoodListing.schema);

  try {
    // 1. Transfer Users
    const users = await SourceUser.find({});
    console.log(`Found ${users.length} users in local DB.`);
    if (users.length > 0) {
      console.log('Transferring users...');
      await DestUser.deleteMany({}); // Clear existing to avoid duplicates if re-running
      await DestUser.insertMany(users);
      console.log('Users transferred successfully.');
    }

    // 2. Transfer Food Listings
    const listings = await SourceFoodListing.find({});
    console.log(`Found ${listings.length} food listings in local DB.`);
    if (listings.length > 0) {
      console.log('Transferring food listings...');
      
      // Normalize foodType to match enum: 'Veg', 'Non-Veg', 'Veg & Non-Veg'
      const normalizedListings = listings.map(listing => {
        const doc = listing.toObject();
        if (doc.foodType) {
          const ft = doc.foodType.toLowerCase().trim();
          if (ft === 'veg' || ft === 'v' || ft === 'vegg') {
            doc.foodType = 'Veg';
          } else if (ft === 'non-veg' || ft === 'non -veg' || ft === 'nonveg') {
            doc.foodType = 'Non-Veg';
          } else if (ft === 'both' || ft === 'veg and non-veg' || ft === 'veg & non-veg' || ft.includes('both') || (ft.includes('veg') && ft.includes('non'))) {
            doc.foodType = 'Veg & Non-Veg';
          } else {
            doc.foodType = 'Veg'; // Default fallback
          }
        }
        return doc;
      });

      await DestFoodListing.deleteMany({});
      await DestFoodListing.insertMany(normalizedListings);
      console.log('Food listings transferred successfully.');
    }

    console.log('Data migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await sourceConn.close();
    await destConn.close();
    await mongod.stop();
    process.exit(0);
  }
}

migrate();
