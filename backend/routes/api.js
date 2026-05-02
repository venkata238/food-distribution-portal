const express = require('express');
const router = express.Router();
const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const multer = require('multer');
const axios = require('axios');
const path = require('path');
const fs = require('fs');

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Error: File upload only supports images (jpg, png)"));
  }
});

// Bootstrapping the admin user
const ensureAdminExists = async () => {
  try {
    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      await User.create({
        name: 'Admin User',
        email: 'admin@demo.com',
        password: 'admin123',
        role: 'admin',
        isApproved: true,
        location: { address: 'Admin Office' }
      });
      console.log('Admin user initialized.')
    }
  } catch (err) {
    console.error('Error bootstrapping admin user', err)
  }
}

// Call on startup
ensureAdminExists();

router.get('/users', async (req, res) => {
  const users = await User.find();
  res.json(users);
});

// Admin Stats
router.get('/admin/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalListings = await FoodListing.countDocuments();
    const activeListings = await FoodListing.countDocuments({ status: { $in: ['Pending', 'Accepted', 'In Transit'] } });
    const completedDeliveries = await FoodListing.countDocuments({ status: { $in: ['Completed', 'Delivered'] } });

    const pendingVolunteersCount = await User.countDocuments({ role: 'volunteer', isApproved: false });
    
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5);
    const recentListings = await FoodListing.find().sort({ createdAt: -1 }).limit(5);
    
    res.json({
      stats: { totalUsers, totalListings, activeListings, completedDeliveries, pendingVolunteersCount },
      recentUsers,
      recentListings
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin - Get pending volunteers
router.get('/admin/pending-volunteers', async (req, res) => {
  try {
    const pending = await User.find({ role: 'volunteer', isApproved: false });
    res.json(pending);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin - Approve volunteer
router.post('/admin/approve-volunteer/:id', async (req, res) => {
  try {
    const volunteerId = req.params.id;
    const volunteer = await User.findById(volunteerId);
    
    if (!volunteer || volunteer.role !== 'volunteer') {
      return res.status(404).json({ success: false, message: 'Volunteer request not found' });
    }
    
    volunteer.isApproved = true;
    await volunteer.save();
    res.json({ success: true, message: 'Volunteer approved successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin - Reject volunteer
router.post('/admin/reject-volunteer/:id', async (req, res) => {
  try {
    const volunteerId = req.params.id;
    const result = await User.deleteOne({ _id: volunteerId, role: 'volunteer', isApproved: false });
    
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Volunteer request not found' });
    }
    res.json({ success: true, message: 'Volunteer request rejected' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Donor Dashboard Listings
router.get('/donor/listings', async (req, res) => {
  try {
    const listings = await FoodListing.find().sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/food/add', async (req, res) => {
  try {
    const { foodType, description, address, hoursValid, donorId, pickupTime } = req.body;
    const expiry = hoursValid ? new Date(Date.now() + 1000 * 60 * 60 * parseInt(hoursValid)) : new Date(Date.now() + 1000 * 60 * 60 * 4);
    
    // Use provided donorId or fallback to first donor for prototype compatibility
    let finalDonorId = donorId;
    let donorName = 'Anonymous Donor';

    if (donorId) {
      const donor = await User.findById(donorId);
      if (donor) donorName = donor.name;
    } else {
      const fallbackDonor = await User.findOne({ role: 'donor' });
      if (fallbackDonor) {
        finalDonorId = fallbackDonor._id;
        donorName = fallbackDonor.name;
      }
    }

    if (!finalDonorId) {
      return res.status(400).json({ success: false, message: 'No donor account available' });
    }

    let finalLat = req.body.lat;
    let finalLng = req.body.lng;

    // Fallback 1: if lat/lng missing but address looks like "lat, lng"
    if ((!finalLat || !finalLng) && address && address.includes(',')) {
      const parts = address.split(',');
      if (parts.length === 2) {
        const lat = parseFloat(parts[0].trim());
        const lng = parseFloat(parts[1].trim());
        if (!isNaN(lat) && !isNaN(lng)) {
          finalLat = lat;
          finalLng = lng;
        }
      }
    }

    // Fallback 2: use donor's profile location if still missing
    if ((!finalLat || !finalLng) && donorId) {
      const donor = await User.findById(donorId);
      if (donor && donor.location && donor.location.lat) {
        finalLat = donor.location.lat;
        finalLng = donor.location.lng;
      }
    }

    // Fallback 3: Geocoding API (Nominatim) for text addresses
    if ((!finalLat || !finalLng) && address && address.length > 3) {
      try {
        console.log(`[API] Attempting geocoding for: ${address}`);
        const response = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`, {
          headers: { 'User-Agent': 'FoodRescueApp/1.0' }
        });
        if (response.data && response.data.length > 0) {
          finalLat = parseFloat(response.data[0].lat);
          finalLng = parseFloat(response.data[0].lon);
          console.log(`[API] Geocoding success: ${finalLat}, ${finalLng}`);
        }
      } catch (error) {
        console.error('[API] Geocoding error:', error.message);
      }
    }

    const newListing = new FoodListing({
      donorId: finalDonorId,
      foodType,
      description,
      quantity: 'See Description', // Placeholder for backward compatibility
      expiryTime: expiry,
      pickupTime: pickupTime || 'As soon as possible',
      location: { 
        address,
        lat: finalLat,
        lng: finalLng
      },
      status: 'Pending'
    });

    await newListing.save();
    
    let listingResponse = newListing.toJSON();
    listingResponse.donorId = { _id: finalDonorId, name: donorName };
    
    res.json(listingResponse);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


// Request Delivery (Find Food Feature)
router.post('/food/:id/request_delivery', async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id).populate('donorId', 'name');
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    
    // Broadcast notification to available volunteers and admins
    const io = req.app.get('io');
    if (io) {
      io.emit('notifyVolunteers', {
        message: `Delivery Requested! Someone needs ${listing.foodType} dropped off!`,
        listing: listing
      });
    }

    
    res.json({ success: true, message: 'Pickup requested successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Volunteer Dashboard Tasks
router.get('/volunteer/tasks', async (req, res) => {
  try {
    // Fetch Pending tasks for the list, and Accepted tasks so volunteers can recover their active missions
    const tasks = await FoodListing.find({ 
      status: { $in: ['Pending', 'Accepted'] } 
    }).populate('donorId', 'name email').populate('volunteerId', 'name').sort({ createdAt: -1 });

    // Transform tasks to match prototype output
    const transformedTasks = tasks.map(t => {
      let task = t.toJSON();
      if (task.donorId && task.donorId.name) {
        // Prototype expects donorId to be an object with name
      }
      return task;
    });
    res.json(transformedTasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Volunteer Accepts Task
router.post('/food/:id/accept', async (req, res) => {
  try {
    const { volunteerId } = req.body;
    const listing = await FoodListing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    let finalVolunteer;
    if (volunteerId) {
      finalVolunteer = await User.findById(volunteerId);
    } else {
      finalVolunteer = await User.findOne({ role: 'volunteer', isApproved: true });
    }
    
    if (!finalVolunteer) {
      return res.status(400).json({ error: 'No approved volunteer account available' });
    }
    
    listing.status = 'Accepted';
    listing.volunteerId = finalVolunteer._id;
    await listing.save();
    
    res.json(listing);

  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});


// Volunteer Uploads Photo
router.post('/food/:id/upload-photo', upload.single('photo'), async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id).populate('volunteerId', 'name');
    if (!listing) return res.status(404).json({ error: 'Listing not found' });

    const imageUrl = `/uploads/${req.file.filename}`;
    listing.imageUrl = imageUrl;
    listing.status = 'Delivered';
    await listing.save();

    // Notify Donor in real-time
    const io = req.app.get('io');
    if (io && listing.donorId) {
      io.to(listing.donorId.toString()).emit('deliveryCompleted', {
        message: `Delivery confirmed! ${listing.volunteerId?.name || 'A volunteer'} has uploaded a photo.`,
        listingId: listing._id,
        imageUrl: imageUrl,
        timestamp: listing.createdAt
      });
    }

    res.json({ success: true, imageUrl, listing });
  } catch (err) {
    console.error('[API] Upload Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Fetch images for donor
router.get('/donor/:id/images', async (req, res) => {
  try {
    const listings = await FoodListing.find({ 
      donorId: req.params.id, 
      imageUrl: { $exists: true, $ne: null } 
    }).populate('volunteerId', 'name').sort({ createdAt: -1 });
    
    res.json(listings);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});


// Login endpoint
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account does not exist. Please register.' });
    }
    
    if (user.role === 'volunteer' && !user.isApproved) {
      return res.status(401).json({ success: false, message: 'Your volunteer account is pending admin approval.' });
    }
    
    if (user.password !== password) {
      return res.status(401).json({ success: false, message: 'Password is incorrect' });
    }
    
    res.json({ 
      success: true, 
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      } 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Register endpoint
router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, address } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }
    
    const isVolunteer = role === 'volunteer';
    
    const newUser = new User({
      name,
      email,
      password,
      role: role || 'donor',
      isApproved: !isVolunteer, // volunteers are NOT approved initially. donors are.
      location: { address: address || 'Not Provided' }
    });
    
    await newUser.save();
    
    if (isVolunteer) {
      return res.json({ success: true, message: 'Registration request sent to admin for approval.' });
    } else {
      return res.json({ success: true, user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }});
    }
  } catch (err) {
    console.log(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
