const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['donor', 'volunteer', 'admin', 'ngo'],
    required: true,
    default: 'donor'
  },
  isApproved: { type: Boolean, default: true },
  location: {
    lat: { type: Number },
    lng: { type: Number },
    address: { type: String }
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
