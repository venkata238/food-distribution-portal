import React, { useState, useEffect } from 'react';
import './Home.css'; // Reuse styles for consistency

const Food = () => {
  const [foodListings, setFoodListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFoodListings();
  }, []);

  const fetchFoodListings = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/donor/listings');
      const data = await res.json();
      // Filter out completed ones, or just show everything to browse
      setFoodListings(data);
    } catch (err) {
      console.error('Failed to fetch food listings', err);
    } finally {
      setLoading(false);
    }
  };

  const requestPickup = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/food/${id}/request_delivery`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        alert('Pickup requested! Live notification sent to admins and volunteers.');
      } else {
        alert('Request failed. Please try again.');
      }
    } catch (err) {
      alert('Network error while requesting pickup.');
    }
  };

  return (
    <div className="home-page">
      <section className="hero flex justify-center items-center">
        <div className="container text-center animate-fade-in">
          <h1 className="hero-title">
            Find <span className="text-secondary">Available Food</span>
          </h1>
          <p className="hero-subtitle">
            Browse current food listings from donors in your area. Request a pickup to be delivered.
          </p>
        </div>
      </section>

      <section className="features-section container" style={{ paddingTop: '2rem' }}>
        {loading ? (
           <p className="text-center font-bold text-lg">Loading listings from database...</p>
        ) : foodListings.length === 0 ? (
           <p className="text-center text-light">No food listings currently available. Check back soon!</p>
        ) : (
           <div className="food-listings" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
             {foodListings.map((listing) => (
               <div key={listing._id} className="feature-card glass-card" style={{ display: 'flex', flexDirection: 'col', justifyContent: 'space-between' }}>
                 <div>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="feature-title m-0 p-0 text-xl font-bold">{listing.foodType}</h3>
                    </div>
                    <div className="listing-details mb-4">
                        <p className="mb-2"><strong>📍 Location:</strong> {listing.location?.address || 'Not specified'}</p>
                        <p className="mb-2"><strong>📝 Details:</strong> {listing.description}</p>
                        <p className="mb-2"><strong>🕒 Expires:</strong> {new Date(listing.expiryTime).toLocaleString()}</p>
                        <p className="mb-2">
                           <span style={{ fontSize: '0.85rem' }} className={`badge ${listing.status === 'Pending' ? 'badge-warning' : (listing.status === 'In Transit' ? 'badge-primary' : 'bg-gray-400 text-white rounded px-2')}`}>
                             Status: {listing.status}
                           </span>
                        </p>
                    </div>
                 </div>
                 {listing.status === 'Pending' && (
                    <button 
                        onClick={() => requestPickup(listing._id)} 
                        className="btn btn-secondary full-width mt-auto"
                    >
                      Request Delivery
                    </button>
                 )}
               </div>
             ))}
           </div>
        )}
      </section>
    </div>
  );
};

export default Food;