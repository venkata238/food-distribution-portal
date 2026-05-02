const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const path = require('path');
const fs = require('fs');

async function check() {
  const dbPath = path.join(__dirname, '.mongo_data');
  const mongod = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger' }
  });
  const localUri = mongod.getUri();
  const sourceConn = await mongoose.createConnection(localUri).asPromise();
  const SourceFoodListing = sourceConn.model('FoodListing', new mongoose.Schema({ foodType: String }));

  const types = await SourceFoodListing.distinct('foodType');
  console.log('Unique food types:', types);

  await sourceConn.close();
  await mongod.stop();
  process.exit(0);
}

check();
