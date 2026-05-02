import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Package, TrendingUp, AlertTriangle, Activity, MapPin } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import './Dashboards.css';

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});


const Admin = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({
    stats: { totalUsers: 0, totalListings: 0, activeListings: 0, completedDeliveries: 0, pendingVolunteersCount: 0 },
    recentUsers: [],
    recentListings: []
  });
  const [pendingVolunteers, setPendingVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [activeVolunteers, setActiveVolunteers] = useState({});

  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    
    socket.on('admin_live_location', (data) => {
      setActiveVolunteers(prev => ({
        ...prev,
        [data.listingId]: data
      }));
    });

    socket.on('deliveryCompleted', (data) => {
      setActiveVolunteers(prev => {
        const newActive = { ...prev };
        delete newActive[data.listingId];
        return newActive;
      });
      fetch('http://localhost:5000/api/admin/stats')
        .then(res => res.json())
        .then(fetchedData => {
          if (!fetchedData.error) {
            setData(fetchedData);
          }
        });
    });


    return () => {
      socket.off('admin_live_location');
      socket.off('deliveryCompleted');
    };
  }, [socket]);


  useEffect(() => {
    // Check if user is authenticated as admin
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      alert('Please login with admin credentials to access this page');
      navigate('/login');
      return;
    }

    const user = JSON.parse(userStr);
    if (user.role !== 'admin') {
      alert('Only admins can access this page');
      navigate('/');
      return;
    }

    setIsAuthorized(true);
  }, [navigate]);

  const fetchPendingVolunteers = () => {
    fetch('http://localhost:5000/api/admin/pending-volunteers')
      .then(res => res.json())
      .then(volunteers => {
        console.log('Pending volunteers fetched:', volunteers);
        setPendingVolunteers(volunteers);
      })
      .catch(err => {
        console.error("Error fetching pending volunteers:", err);
      });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    // Fetch data from real backend
    fetch('http://localhost:5000/api/admin/stats')
      .then(res => {
        if (!res.ok) throw new Error('Backend not responding');
        return res.json();
      })
      .then(fetchedData => {
        if (!fetchedData.error) {
          setData(fetchedData);
        }
        setLoading(false);
        clearTimeout(timer);
      })
      .catch(err => {
        console.error("Error fetching data:", err);
        // Page will show after timeout
      });
    
    // Fetch pending volunteers
    fetchPendingVolunteers();
  }, []);

  const handleApproveVolunteer = async (volunteerId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/approve-volunteer/${volunteerId}`, {
        method: 'POST',
      });
      const result = await response.json();
      if (result.success) {
        alert('Volunteer approved successfully!');
        fetchPendingVolunteers(); // Refresh the list
        // Refresh stats
        fetch('http://localhost:5000/api/admin/stats')
          .then(res => res.json())
          .then(fetchedData => {
            if (!fetchedData.error) {
              setData(fetchedData);
            }
          });
      } else {
        alert('Failed to approve volunteer');
      }
    } catch (error) {
      console.error('Error approving volunteer:', error);
      alert('Error approving volunteer');
    }
  };

  const handleRejectVolunteer = async (volunteerId) => {
    if (!confirm('Are you sure you want to reject this volunteer request?')) return;
    
    try {
      const response = await fetch(`http://localhost:5000/api/admin/reject-volunteer/${volunteerId}`, {
        method: 'POST',
      });
      const result = await response.json();
      if (result.success) {
        alert('Volunteer request rejected');
        fetchPendingVolunteers(); // Refresh the list
      } else {
        alert('Failed to reject volunteer');
      }
    } catch (error) {
      console.error('Error rejecting volunteer:', error);
      alert('Error rejecting volunteer');
    }
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      'Pending': 'badge-warning',
      'Accepted': 'badge-primary',
      'In Transit': 'badge-primary',
      'Delivered': 'badge-success',
      'Completed': 'badge-success'
    };
    return statusClasses[status] || 'badge-secondary';
  };


  return (
    <div className="dashboard-container container" style={{ padding: '20px', minHeight: '100vh', backgroundColor: 'transparent' }}>
      {!isAuthorized ? (
        <div className="text-center p-8" style={{ minHeight: '400px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '18px', color: 'var(--text-light)' }}>Redirecting to login...</p>
          </div>
        </div>
      ) : (
        <>
          <header className="dashboard-header flex justify-between items-center mb-6">
        <div>
          <h2>Admin Dashboard</h2>
          <p className="text-light">Monitor platform activity and manage users.</p>
        </div>
      </header>

      {loading ? (
        <div className="text-center p-8" style={{ minHeight: '400px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '18px', color: 'var(--text-light)' }}>Loading dashboard data...</p>
            <p style={{ fontSize: '14px', color: 'var(--text-light)', marginTop: '10px' }}>(If this takes too long, ensure backend is running)</p>
          </div>
        </div>
      ) : (
        <>
          {/* Stats Overview */}
      <div className="stats-grid mb-6">
        <div className="glass-card stat-card">
          <div className="stat-icon">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <h3>{data.stats.totalUsers}</h3>
            <p>Total Users</p>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon">
            <Package size={24} />
          </div>
          <div className="stat-content">
            <h3>{data.stats.totalListings}</h3>
            <p>Total Listings</p>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <h3>{data.stats.activeListings}</h3>
            <p>Active Listings</p>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon">
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <h3>{data.stats.completedDeliveries}</h3>
            <p>Completed Deliveries</p>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <h3>{data.stats.pendingVolunteersCount}</h3>
            <p>Pending Volunteers</p>
          </div>
        </div>
      </div>

      {/* Live Tracking Map */}
      <div className="glass-card mb-6" style={{ borderLeft: '4px solid var(--accent-orange)' }}>
        <h3 className="mb-4 flex items-center gap-2" style={{ color: 'var(--accent-orange)' }}><Activity size={20} /> Real-Time Volunteer Tracking Map</h3>
        {Object.keys(activeVolunteers).length === 0 ? (
          <p className="text-light text-small">No volunteers are currently active on missions.</p>
        ) : (
          <>
            <div className="map-container" style={{ height: '400px', borderRadius: '15px', overflow: 'hidden', marginBottom: '1.5rem' }}>
              <MapContainer center={[20.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {Object.values(activeVolunteers).map(vol => (
                  <Marker key={vol.listingId} position={[vol.lat, vol.lng]}>
                    <Popup>
                      <strong>{vol.volunteerName}</strong><br />
                      Active Mission: {vol.listingId}
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
            <div className="flex flex-col gap-3">
              {Object.values(activeVolunteers).map(vol => (
                <div key={vol.listingId} className="flex justify-between items-center p-3 rounded" style={{ backgroundColor: 'rgba(255,165,0,0.1)' }}>
                  <div>
                    <strong>{vol.volunteerName}</strong> is delivering.
                  </div>
                  <div style={{ fontFamily: 'monospace', color: 'var(--accent-orange)' }} className="text-small flex items-center gap-1">
                    <MapPin size={14} /> {vol.lat.toFixed(5)}, {vol.lng.toFixed(5)}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>


      <div className="dashboard-grid">
        {/* Recent Users */}
        <div className="dashboard-main glass-card">
          <h3 className="mb-4">Recent Users</h3>
          <div className="users-list">
            {data.recentUsers.length === 0 ? <p className="text-light">No records found.</p> : null}
            {data.recentUsers.map(user => (
              <div key={user._id || user.id} className="user-item flex justify-between items-center border-b pb-3 mb-3">
                <div>
                  <h4>{user.name}</h4>
                  <p className="text-small text-light">{user.email} | {user.role}</p>
                  <p className="text-small text-light">Joined: {new Date(user.createdAt || user.joined).toLocaleDateString()}</p>
                </div>
                <span className={`badge badge-primary`}>{user.role}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Volunteers */}
        <div className="dashboard-main glass-card">
          <h3 className="mb-4">Pending Volunteer Requests</h3>
          <div className="users-list">
            {pendingVolunteers.length === 0 ? <p className="text-light">No pending requests.</p> : null}
            {pendingVolunteers.map(volunteer => (
              <div key={volunteer._id} className="user-item flex justify-between items-center border-b pb-3 mb-3">
                <div>
                  <h4>{volunteer.name}</h4>
                  <p className="text-small text-light">{volunteer.email}</p>
                  <p className="text-small text-light">Requested: {new Date(volunteer.requestedAt).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    className="btn btn-success btn-small"
                    onClick={() => handleApproveVolunteer(volunteer._id)}
                  >
                    Approve
                  </button>
                  <button 
                    className="btn btn-danger btn-small"
                    onClick={() => handleRejectVolunteer(volunteer._id)}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Listings */}
        <div className="dashboard-sidebar flex flex-col gap-4">
          <div className="glass-card">
            <h3 className="mb-4">Recent Listings</h3>
            <div className="listings-list">
              {data.recentListings.length === 0 ? <p className="text-light">No records found.</p> : null}
              {data.recentListings.map(listing => (
                <div key={listing._id || listing.id} className="listing-item mb-3 pb-3 border-b">
                  <h4 className="text-small">{listing.foodType}</h4>
                  <p className="text-tiny italic text-light mb-1">{listing.description}</p>
                  <p className="text-small text-light">By: {listing.donorId ? listing.donorId.name : listing.donor || 'Unknown'}</p>
                  <p className="text-small text-light">Created: {new Date(listing.createdAt || listing.created).toLocaleDateString()}</p>
                  <span className={`badge ${getStatusBadge(listing.status)} mt-2`}>
                    {listing.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Proof Photos */}
          <div className="glass-card">
            <h3 className="mb-4">Recent Proof Photos</h3>
            {data.recentListings.filter(l => l.imageUrl).length === 0 ? (
              <p className="text-tiny text-light">No photos uploaded yet.</p>
            ) : (
              <div className="images-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '10px' }}>
                {data.recentListings.filter(l => l.imageUrl).map(listing => (
                  <div key={listing._id} className="image-card cursor-pointer" onClick={() => window.open(`http://localhost:5000${listing.imageUrl}`, '_blank')}>
                    <img 
                      src={`http://localhost:5000${listing.imageUrl}`} 
                      alt="Proof" 
                      style={{ width: '100%', height: '70px', objectFit: 'cover', borderRadius: '6px' }} 
                      title={listing.foodType}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="glass-card">
            <h3 className="mb-4">Quick Actions</h3>
            <div className="flex flex-col gap-2">
              <button className="btn btn-outline">Export User Data</button>
              <button className="btn btn-outline">Generate Reports</button>
              <button className="btn btn-outline">Manage Users</button>
            </div>
          </div>
        </div>
        </div>
        </>
      )}
        </>
      )}
    </div>
  );
};

export default Admin;