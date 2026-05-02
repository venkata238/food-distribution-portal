const mongoose = require('mongoose');

const FoodListingSchema = new mongoose.Schema({
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  foodType: { 
    type: String, 
    required: true,
    enum: ['Veg', 'Non-Veg', 'Veg & Non-Veg']
  },
  description: { type: String },
  quantity: { type: String, default: 'Not specified' },
  pickupTime: { type: String }, // New field for scheduled pickup
  expiryTime: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['Pending', 'Accepted', 'In Transit', 'Delivered', 'Completed'],
    default: 'Pending'
  },

  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  location: {
    lat: { type: Number },
    lng: { type: Number },
    address: { type: String, required: true }
  },
  volunteerLocation: {
    lat: { type: Number },
    lng: { type: Number },
    lastUpdated: { type: Date }
  },
  proofImage: { type: String }, // Base64 string fallback
  imageUrl: { type: String },   // Multer file path/URL
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});


module.exports = mongoose.model('FoodListing', FoodListingSchema);

