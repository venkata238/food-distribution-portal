import React, { useState, useEffect } from 'react';
import { PlusCircle, Search, Clock, CheckCircle, X, MapPin, History } from 'lucide-react';
import { io } from 'socket.io-client';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import './Dashboards.css';

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const RecenterMap = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, 15);
  }, [position, map]);
  return null;
};

import { useSocket } from '../context/SocketContext';

const DonorDashboard = () => {
  const [activeListings, setActiveListings] = useState([]);
  const [completedListings, setCompletedListings] = useState([]);
  const [deliveryImages, setDeliveryImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [volunteerLocations, setVolunteerLocations] = useState({});
  const { socket, user } = useSocket();
  
  const fetchListings = () => {
    setLoading(true);
    const userId = user?.id || user?._id;
    if (!userId) return;

    Promise.all([
      fetch('http://localhost:5000/api/donor/listings').then(res => res.json()),
      fetch(`http://localhost:5000/api/donor/${userId}/images`).then(res => res.json())
    ])
      .then(([listingsData, imagesData]) => {
        if (!listingsData.error) {
          const active = listingsData.filter(item => item.status !== 'Completed' && item.status !== 'Delivered');
          setActiveListings(active);
          setCompletedListings(listingsData.filter(item => item.status === 'Completed' || item.status === 'Delivered'));
          
          const initialLocations = {};
          active.forEach(l => {
            if (l.volunteerLocation && l.volunteerLocation.lat) {
              initialLocations[l._id] = { lat: l.volunteerLocation.lat, lng: l.volunteerLocation.lng, name: 'Assigned Volunteer' };
            }
          });
          setVolunteerLocations(initialLocations);
        }
        if (!imagesData.error) {
          setDeliveryImages(imagesData);
        }
        setLoading(false);
      })
      .catch(console.error);
  };


  useEffect(() => {
    if (user) {
      fetchListings();
    }
  }, [user]);

  useEffect(() => {
    const handleNotifyDonor = (e) => {
      console.log('[DonorDashboard] notifyDonor received:', e.detail);
      setNotification({ type: 'success', message: e.detail.message });
      fetchListings();
    };

    const handleUpdateLocation = (e) => {
      const data = e.detail;
      setVolunteerLocations(prev => ({
        ...prev,
        [data.listingId]: { lat: data.lat, lng: data.lng, name: data.volunteerName }
      }));
    };

    const handleDeliveryCompleted = (e) => {
      console.log('[DonorDashboard] deliveryCompleted received:', e.detail);
      setNotification({ type: 'completed', message: e.detail.message });
      setVolunteerLocations(prev => {
        const updated = { ...prev };
        delete updated[e.detail.listingId];
        return updated;
      });
      fetchListings();
    };

    window.addEventListener('notifyDonor', handleNotifyDonor);
    window.addEventListener('updateLocation', handleUpdateLocation);
    window.addEventListener('deliveryCompleted', handleDeliveryCompleted);


    return () => {
      window.removeEventListener('notifyDonor', handleNotifyDonor);
      window.removeEventListener('updateLocation', handleUpdateLocation);
      window.removeEventListener('deliveryCompleted', handleDeliveryCompleted);
    };
  }, []);


  return (
    <div className="dashboard-container container">
      <header className="dashboard-header flex justify-between items-center mb-6">
        <div>
          <h2>Donor Dashboard</h2>
          <p className="text-light">Track your contributions and live rescues.</p>
        </div>
        <button onClick={() => window.location.href='/donate'} className="btn btn-primary">
          <PlusCircle size={20} /> Donate Food
        </button>
      </header>
      
      {notification && (
        <div className={`notification-banner ${notification.type === 'completed' ? 'bg-success' : 'bg-primary'} animate-fade-in mb-6`}>
          <div className="flex items-center gap-3">
            <CheckCircle size={20} />
            <p className="m-0 font-medium">{notification.message}</p>
          </div>
          <button className="close-btn" onClick={() => setNotification(null)}><X size={18} /></button>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="dashboard-main flex flex-col gap-6">
          <div className="glass-card">
            <h3 className="mb-4 flex items-center gap-2"><MapPin size={22} className="text-primary" /> Live Rescue Map</h3>
            <div className="map-container" style={{ height: '400px', borderRadius: '15px', overflow: 'hidden', marginBottom: '1rem' }}>
              <MapContainer 
                center={activeListings.length > 0 && activeListings[0].location?.lat ? [activeListings[0].location.lat, activeListings[0].location.lng] : [20.5937, 78.9629]} 
                zoom={activeListings.length > 0 ? 13 : 5} 
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                
                {/* Volunteer Markers (Multiple) */}

                {Object.keys(volunteerLocations).map(listingId => {
                  const loc = volunteerLocations[listingId];
                  return (
                    <Marker key={listingId} position={[loc.lat, loc.lng]}>
                      <Popup>Volunteer: {loc.name} (Live)</Popup>
                      <RecenterMap position={[loc.lat, loc.lng]} />
                    </Marker>
                  );
                })}

                {/* Donor's Active Listings Markers */}
                {activeListings.map(item => (
                  item.location?.lat && (
                    <Marker key={item._id} position={[item.location.lat, item.location.lng]}>
                      <Popup>
                        <strong>Your Donation: {item.foodType}</strong><br />
                        Status: {item.status}
                      </Popup>
                    </Marker>
                  )
                ))}
              </MapContainer>
            </div>
            {Object.keys(volunteerLocations).length > 0 && (
              <div className="status-update-mini animate-pulse-border p-3 bg-blue-50 rounded mb-4">
                <h5 className="m-0 text-primary mb-2">Active Rescuers</h5>
                {Object.keys(volunteerLocations).map(id => (
                  <div key={id} className="text-small mb-1 border-b pb-1 last:border-0">
                    <strong>{volunteerLocations[id].name}</strong> is on the way.
                    <span className="text-tiny text-light block">
                      GPS: {volunteerLocations[id].lat.toFixed(4)}, {volunteerLocations[id].lng.toFixed(4)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>



          <div className="glass-card">
            <h3 className="mb-4 flex items-center gap-2"><MapPin size={22} className="text-primary" /> Active Donations</h3>

            {loading ? (
              <p>Loading active listings...</p>
            ) : activeListings.length === 0 ? (
              <div className="empty-state text-center py-8">
                <Search size={40} className="text-light mx-auto mb-3" />
                <p>No active donations at the moment.</p>
              </div>
            ) : (
              <div className="listings-list flex flex-col gap-4">
                {activeListings.map(item => (
                  <div key={item._id} className="listing-item-card flex justify-between items-center p-4 border-b">
                    <div>
                      <h4 className="m-0">{item.foodType}</h4>
                      <p className="text-small text-light m-0 mt-1">{item.location?.address}</p>
                      <p className="text-tiny text-light m-0 mt-1 italic">{item.description}</p>
                      <p className="text-tiny text-light m-0">Scheduled: {item.pickupTime}</p>
                    </div>
                    <span className={`status-tag status-${item.status.toLowerCase().replace(' ', '-')}`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card">
            <h3 className="mb-4 flex items-center gap-2"><History size={22} className="text-secondary" /> Delivery History</h3>
            {loading ? (
              <p>Loading history...</p>
            ) : completedListings.length === 0 ? (
              <p className="text-light text-center py-4">No completed rescues yet.</p>
            ) : (
            <div className="history-list flex flex-col gap-3">
              {completedListings.map(item => (
                <div key={item._id} className="history-item flex flex-col p-3 bg-light rounded">
                  <div className="flex justify-between items-center w-full">
                    <div>
                      <h5 className="m-0">{item.foodType}</h5>
                      <p className="text-tiny text-light m-0">Delivered on {new Date(item.createdAt).toLocaleDateString()}</p>
                    </div>
                    <CheckCircle size={18} className="text-success" />
                  </div>
                  {(item.imageUrl || item.proofImage) && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-tiny text-light mb-1">Proof of Delivery:</p>
                      <img 
                        src={item.imageUrl ? `http://localhost:5000${item.imageUrl}` : item.proofImage} 
                        alt="Proof" 
                        className="rounded cursor-pointer hover:opacity-80 transition-opacity" 
                        style={{ width: '100px', height: '100px', objectFit: 'cover' }}
                        onClick={() => window.open(item.imageUrl ? `http://localhost:5000${item.imageUrl}` : item.proofImage, '_blank')}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
            )}
          </div>

          <div className="glass-card">
            <h3 className="mb-4 flex items-center gap-2"><PlusCircle size={22} className="text-secondary" /> Proof Gallery</h3>
            {deliveryImages.length === 0 ? (
              <p className="text-light text-center py-4">No photos uploaded yet.</p>
            ) : (
              <div className="images-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '15px' }}>
                {deliveryImages.map(listing => (
                  <div key={listing._id} className="image-card glass-card p-2 border hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.open(`http://localhost:5000${listing.imageUrl}`, '_blank')}>
                    <img 
                      src={`http://localhost:5000${listing.imageUrl}`} 
                      alt="Proof" 
                      style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px' }} 
                    />
                    <div className="mt-2">
                      <p className="text-tiny font-bold m-0">{listing.foodType}</p>
                      <p className="text-tiny text-light m-0">By: {listing.volunteerId?.name || 'Volunteer'}</p>
                      <p className="text-tiny text-light m-0">{new Date(listing.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
        <div className="dashboard-sidebar">
          <div className="glass-card stat-summary bg-green-light text-center">
            <h4>Total Impact</h4>
            <h2 className="text-primary mt-2">{completedListings.length}</h2>
            <p className="text-small">Donations Rescued</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonorDashboard;

