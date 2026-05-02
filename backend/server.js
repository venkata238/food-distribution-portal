require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const FoodListing = require('./models/FoodListing');

const app = express();

const server = http.createServer(app);

// Socket.io setup tracking registered users active socket connections
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log(`[Socket] New connection: ${socket.id}`);

  socket.on('joinRoom', (userId) => {
    if (userId) {
      socket.join(userId);
      console.log(`[Socket] User ${userId} joined room: ${userId}`);
    }
  });
  
  socket.on('newDonation', (data) => {
    console.log(`[Socket] newDonation triggered:`, data);
    io.emit('notifyVolunteers', {
      message: `New delivery request available: ${data.foodType}`,
      listing: data
    });
  });

  socket.on('acceptDelivery', (data) => {
    console.log(`[Socket] acceptDelivery triggered:`, data);
    
    const { listingId, donorId, volunteerId, volunteerName, donorLocation } = data;

    // STEP 1: Send Donor location to Volunteer
    if (volunteerId) {
      console.log(`[Socket] sendDonorLocation to Volunteer: ${volunteerId}`);
      io.to(volunteerId).emit('receiveDonorLocation', {
        lat: donorLocation?.lat,
        lng: donorLocation?.lng,
        address: donorLocation?.address,
        foodType: data.foodType
      });
    }

    // STEP 2: Notify Donor that a volunteer is coming
    if (donorId) {
      io.to(donorId).emit('notifyDonor', {
        message: `A volunteer (${volunteerName}) has accepted your request.`,
        listingId: listingId,
        volunteerName: volunteerName
      });
    }
  });


  socket.on('sendLocation', async (data) => {
    if (data.donorId) {
      console.log(`[Socket] Forwarding location to Donor Room: ${data.donorId}`);
      io.to(data.donorId).emit('updateLocation', data);
    }
    // Also send to admin
    io.emit('admin_live_location', data);


    // Persist to database for session recovery
    try {
      if (data.listingId) {
        await FoodListing.findByIdAndUpdate(data.listingId, {
          volunteerLocation: {
            lat: data.lat,
            lng: data.lng,
            lastUpdated: new Date()
          }
        });
      }
    } catch (err) {
      console.error('[DB] Failed to persist location:', err);
    }
  });


  socket.on('disconnect', (reason) => {
    console.log(`[Socket] Disconnected: ${socket.id} (${reason})`);
  });
});



// Expose io instance to API router
app.set('io', io);
app.set('connectedUsers', connectedUsers);

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api', require('./routes/api'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'NourishShare API is running', env: process.env.NODE_ENV });
});

// Serve static files from the React app build directory in production
const frontendBuildPath = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendBuildPath)) {
  app.use(express.static(frontendBuildPath));
  
  // Catch-all handler: send back React's index.html file for client-side routing
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      return res.sendFile(path.join(frontendBuildPath, 'index.html'));
    }
    next();
  });
} else {
  app.get('/', (req, res) => {
    res.send('API is running. Frontend build not found. Please run "npm run build" in the frontend directory.');
  });
}

// Database & Server Initialization
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function startServer() {
  const PORT = process.env.PORT || 5000;
  const MONGODB_URI = process.env.MONGODB_URI;

  try {
    if (MONGODB_URI && !MONGODB_URI.includes('your_mongodb_atlas_connection_string_here')) {
      console.log('Connecting to MongoDB Atlas...');
      await mongoose.connect(MONGODB_URI);
      console.log('Connected to MongoDB Atlas.');
    } else {
      // Attempt connecting to local MongoDB first, fast timeout
      console.log('Attempting connection to local MongoDB...');
      await mongoose.connect('mongodb://127.0.0.1:27017/food_distribution', { serverSelectionTimeoutMS: 2000 });
      console.log('Connected to local MongoDB instance.');
    }
  } catch (err) {
    console.error('Initial MongoDB connection failed:', err.message);
    console.log('Launching built-in persistent MongoDB server instead...');
    const dbPath = path.join(__dirname, '.mongo_data');
    if (!fs.existsSync(dbPath)) fs.mkdirSync(dbPath);
    
    const mongod = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger' }
    });
    const uri = mongod.getUri();
    await mongoose.connect(uri);
    console.log('Connected to Built-in MongoDB Instance.');
  }
  
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

startServer();
