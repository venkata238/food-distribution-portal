import React, { useState, useEffect } from 'react';
import './Donate.css';
import { useSocket } from '../context/SocketContext';


const Donate = () => {
  const { socket } = useSocket();
  const [formData, setFormData] = useState({
    foodType: '',
    description: '',
    location: '',
    lat: null,
    lng: null,
    pickupTime: '',
    hoursValid: '4',
    contactInfo: ''
  });
  const [lastSubmission, setLastSubmission] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      console.log('[UI] Submitting donation form...');
      const response = await fetch('http://localhost:5000/api/food/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          foodType: formData.foodType,
          description: formData.description,
          address: formData.location,
          lat: formData.lat,
          lng: formData.lng,
          hoursValid: formData.hoursValid,
          pickupTime: formData.pickupTime,
          donorId: user?.id || user?._id
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('[Socket] Emitting newDonation triggered');
        if (socket) {
          socket.emit('newDonation', data);
        }
        
        alert('Thank you! Your donation request has been submitted. Volunteers will be notified.');
        setLastSubmission({ ...formData });
        setFormData({
          foodType: '',
          description: '',
          location: '',
          lat: null,
          lng: null,
          pickupTime: '',
          hoursValid: '4',
          contactInfo: ''
        });
      } else {
        throw new Error('Failed to submit donation');
      }
    } catch (error) {
      console.error('[UI] Error submitting donation:', error);
      alert('Failed to submit donation. Please try again.');
    }
  };


  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setFormData({
            ...formData,
            location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            lat: latitude,
            lng: longitude
          });
        },
        () => {
          alert('Unable to retrieve your location');
        }
      );
    } else {
      alert('Geolocation is not supported by this browser');
    }
  };

  return (
    <div className="home-page">
      <section className="hero flex justify-center items-center">
        <div className="container text-center animate-fade-in">
          <h1 className="hero-title">
            Donate <span className="text-secondary">Food</span>
          </h1>
          <p className="hero-subtitle">
            Share your surplus food with those who need it. Every donation makes a difference.
          </p>
        </div>
      </section>

      <section className="features-section container">
        <div className="text-center section-header">
          <h2 className="section-title">Food Donation Form</h2>
          <p className="section-subtitle">
            Fill out the details below. New requests appear instantly on the volunteer dashboard.
          </p>
        </div>

        <div className="donation-form glass-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="foodType">Type of Food</label>
              <select
                id="foodType"
                name="foodType"
                value={formData.foodType}
                onChange={handleChange}
                required
                className="input-field"
              >
                <option value="">Select Type</option>
                <option value="Veg">Veg</option>
                <option value="Non-Veg">Non-Veg</option>
                <option value="Veg & Non-Veg">Veg & Non-Veg</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the items (e.g. 5kg rice, 20 sandwiches)"
                required
                className="input-field"
                style={{ minHeight: '100px', resize: 'vertical' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="location">Pickup Location</label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Address for pickup"
                  required
                  style={{ flex: 1 }}
                />
                <button type="button" onClick={getCurrentLocation} className="btn btn-secondary">
                  Use GPS
                </button>
              </div>
            </div>

            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="form-group">
                <label htmlFor="pickupTime">Preferred Pickup Time</label>
                <input
                  type="datetime-local"
                  id="pickupTime"
                  name="pickupTime"
                  value={formData.pickupTime}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="hoursValid">Valid For (Hours)</label>
                <select
                  id="hoursValid"
                  name="hoursValid"
                  value={formData.hoursValid}
                  onChange={handleChange}
                  required
                >
                  <option value="2">2 Hours</option>
                  <option value="4">4 Hours</option>
                  <option value="8">8 Hours</option>
                  <option value="24">24 Hours</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="contactInfo">Contact Information</label>
              <input
                type="text"
                id="contactInfo"
                name="contactInfo"
                value={formData.contactInfo}
                onChange={handleChange}
                placeholder="Phone number"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
              Submit Donation
            </button>
          </form>
        </div>

        {lastSubmission && (
          <div className="glass-card mt-8 animate-fade-in" style={{ borderLeft: '5px solid var(--primary-green)' }}>
            <h3 className="text-primary mb-4">Submission Success!</h3>
            <div className="flex flex-col gap-2">
              <p><strong>Type:</strong> {lastSubmission.foodType}</p>
              <p><strong>Description:</strong> {lastSubmission.description}</p>
              <p><strong>Location:</strong> {lastSubmission.location}</p>
              <p className="text-tiny text-light italic mt-2">The above data has been shared with available volunteers.</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default Donate;