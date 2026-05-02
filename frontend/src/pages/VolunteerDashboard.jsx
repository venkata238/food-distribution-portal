import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, PackageCheck, RefreshCcw, BellRing, X, Camera, Upload, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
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

// Component to recenter map when location changes
const RecenterMap = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, 15);
  }, [position, map]);
  return null;
};

import { useSocket } from '../context/SocketContext';

const VolunteerDashboard = () => {
  const [nearbyTasks, setNearbyTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentTask, setCurrentTask] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const { socket, user } = useSocket();
  const [newRequestNotif, setNewRequestNotif] = useState(null);
  const [volunteerPos, setVolunteerPos] = useState(null);
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]);
  const [isTrackingAllowed, setIsTrackingAllowed] = useState(false);
  
  useEffect(() => {
    if (!socket) return;

    const handleNewRequest = (data) => {
      console.log('[VolunteerDashboard] New request received:', data);
      setNewRequestNotif(data); // Store full data object
      fetchTasks();
      if (data.listing?.location?.lat && data.listing?.location?.lng) {
        console.log('[Map] Centering on new request:', data.listing.location.address);
        setMapCenter([data.listing.location.lat, data.listing.location.lng]);
      }
    };

    const handleReceiveDonorLoc = (e) => {
      console.log('[Socket] receiveDonorLocation handled:', e.detail);
      // Ask permission specifically when this event arrives
      const confirmShare = window.confirm(
        `Destination Received: ${e.detail.address}\nDo you want to share your live location with the donor?`
      );
      if (confirmShare) {
        console.log('[UI] Volunteer agreed to share location.');
        setIsTrackingAllowed(true);
      } else {
        console.log('[UI] Volunteer declined to share location.');
        setIsTrackingAllowed(false);
      }
    };

    socket.on('notifyVolunteers', handleNewRequest);
    window.addEventListener('receiveDonorLocation', handleReceiveDonorLoc);

    return () => {
      socket.off('notifyVolunteers', handleNewRequest);
      window.removeEventListener('receiveDonorLocation', handleReceiveDonorLoc);
    };
  }, [socket]);


  useEffect(() => {
    let watchId;
    if (navigator.geolocation) {
      const updateLoc = (pos) => {
        const { latitude, longitude } = pos.coords;
        setVolunteerPos([latitude, longitude]);
        
        // Center map on volunteer initially
        setMapCenter(prev => {
          // Only center if we were at the default or haven't centered yet
          if (prev[0] === 20.5937 && prev[1] === 78.9629) return [latitude, longitude];
          return prev;
        });

        // If there's an active task and tracking is allowed, emit to socket
        if (currentTask && socket && isTrackingAllowed) {
          const targetDonorId = currentTask.donorId?._id || currentTask.donorId;
          socket.emit('sendLocation', {
            donorId: targetDonorId,
            listingId: currentTask._id,
            volunteerName: user?.name || 'A Volunteer',
            lat: latitude,
            lng: longitude
          });
        }
      };

      console.log('[GPS] Starting location tracking...');
      watchId = navigator.geolocation.watchPosition(updateLoc, (err) => console.error("Tracking error:", err), { 
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 5000
      });
    }

    return () => {
      if (watchId && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [currentTask, socket, user, isTrackingAllowed]);

  const fetchTasks = () => {
    setLoading(true);
    // Fetch all relevant tasks
    fetch('http://localhost:5000/api/volunteer/tasks')
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          setNearbyTasks(data.filter(t => t.status === 'Pending'));
          
          const userId = user?.id || user?._id;
          const active = data.find(t => t.status === 'Accepted' && (t.volunteerId?._id === userId || t.volunteerId === userId));
          if (active) {
            console.log('[UI] Recovered active task:', active._id);
            setCurrentTask(active);
            if (active.location?.lat && active.location?.lng) {
              setMapCenter([active.location.lat, active.location.lng]);
            }
            // If we recovered a task, we should probably ask for permission again or remember it
            // For now, let's just trigger the permission logic
            setIsTrackingAllowed(true); 
          }
        }
        setLoading(false);
      })
      .catch(console.error);
  };

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user]);



  const handleAccept = (taskId) => {
    if (!navigator.geolocation) {
      alert("Your browser does not support geolocation.");
      return;
    }

    const taskToAccept = nearbyTasks.find(t => t._id === taskId);

    fetch(`http://localhost:5000/api/food/${taskId}/accept`, { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ volunteerId: user?.id || user?._id })
    })
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
           console.log('[UI] Task accepted in DB, now asking for location permission...');
           
           // ASK PERMISSION IMMEDIATELY
           const confirmShare = window.confirm(
             "Task Accepted! Do you want to share your live location with the donor until delivery is completed?"
           );

           if (confirmShare) {
             console.log('[UI] Volunteer agreed to share location.');
             setIsTrackingAllowed(true);
           } else {
             console.log('[UI] Volunteer declined to share location.');
             setIsTrackingAllowed(false);
           }

           if (socket) {
             socket.emit('acceptDelivery', {
               listingId: data._id,
               donorId: data.donorId?._id || data.donorId,
               volunteerId: user?.id || user?._id,
               volunteerName: user?.name || 'A Volunteer',
               donorLocation: taskToAccept?.location,
               foodType: data.foodType,
               isTrackingEnabled: confirmShare // Inform backend/donor if tracking is on
             });
           }
           setCurrentTask(data);
           if (data.location?.lat && data.location?.lng) {
             console.log('[Map] Centering on accepted task destination');
             setMapCenter([data.location.lat, data.location.lng]);
           }
           setNearbyTasks(prev => prev.filter(t => t._id !== taskId));
           setNewRequestNotif(null);
        }
      })

      .catch(console.error);
  };




  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.match('image/jpeg') && !file.type.match('image/png')) {
        alert('Please select a JPG or PNG image file.');
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleComplete = async () => {
    if (!currentTask || !selectedFile) return;
    
    const formData = new FormData();
    formData.append('photo', selectedFile);
    formData.append('volunteerId', user?.id || user?._id);

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const response = await axios.post(`http://localhost:5000/api/food/${currentTask._id}/upload-photo`, formData, {
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(progress);
        }
      });

      if (response.data.success) {
        setUploadSuccess(true);
        setTimeout(() => {
          setCurrentTask(null);
          setVolunteerPos(null);
          setSelectedFile(null);
          setImagePreview(null);
          setUploadSuccess(false);
          setUploadProgress(0);
        }, 2000);
      }
    } catch (err) {
      console.error('[Upload Error]', err);
      alert('Failed to upload photo. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="dashboard-container container">
      <header className="dashboard-header flex justify-between items-center mb-6">
        <div>
          <h2>Volunteer Dashboard</h2>
          <p className="text-light">Accept rescues and help bridge the gap.</p>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-primary" onClick={fetchTasks}>
            <RefreshCcw size={18} /> Refresh
          </button>
        </div>
      </header>

      {newRequestNotif && (
        <div 
          className="notification-banner animate-pulse-border mb-6" 
          style={{ cursor: 'pointer' }}
          onClick={() => {
            if (newRequestNotif.listing?.location?.lat) {
              setMapCenter([newRequestNotif.listing.location.lat, newRequestNotif.listing.location.lng]);
            }
          }}
        >
          <div className="flex items-center gap-3">
            <div className="icon-badge bg-primary"><BellRing size={20} /></div>
            <div>
              <h4 className="m-0">New delivery request available</h4>
              <p className="text-small m-0">{newRequestNotif.message}</p>
            </div>
          </div>
          <button className="close-btn" onClick={(e) => {
            e.stopPropagation();
            setNewRequestNotif(null);
          }}><X size={18} /></button>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="dashboard-main glass-card">
          <h3 className="mb-4">Live Rescue Map</h3>
          <div className="map-container" style={{ height: '400px', borderRadius: '15px', overflow: 'hidden', marginBottom: '2rem' }}>
            <MapContainer center={mapCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <RecenterMap position={mapCenter} />
              {volunteerPos && (
                <Marker position={volunteerPos}>
                  <Popup>You are here (Live)</Popup>
                </Marker>
              )}
              {/* Active Delivery Destination */}
              {currentTask && currentTask.location?.lat && (
                <Marker position={[currentTask.location.lat, currentTask.location.lng]}>
                  <Popup>
                    <strong>Pickup Destination</strong><br />
                    Donor: {currentTask.donorId?.name || 'Anonymous'}<br />
                    Type: {currentTask.foodType}<br />
                    Details: {currentTask.description}<br />
                    {currentTask.location.address}
                  </Popup>
                </Marker>
              )}
              {nearbyTasks.map(task => (

                task.location?.lat && (
                  <Marker key={task._id} position={[task.location.lat, task.location.lng]}>
                    <Popup>
                      <strong>{task.foodType}</strong><br />
                      Donor: {task.donorId?.name || 'Anonymous'}<br />
                      Details: {task.description}<br />
                      {task.location.address}
                    </Popup>
                  </Marker>
                )
              ))}
            </MapContainer>
          </div>
          
          <h3 className="mb-4">Nearby Rescues</h3>
          {loading ? (
            <p>Loading real-time rescues...</p>
          ) : nearbyTasks.length === 0 ? (
            <p className="text-light">No immediate rescues available right now. We'll notify you when one arrives!</p>
          ) : (
            <div className="tasks-list flex flex-col gap-4">
              {nearbyTasks.map(task => (
                <div 
                  key={task._id} 
                  className="task-item glass-card flex justify-between items-center clickable-task"
                  onClick={() => {
                    if (task.location?.lat && task.location?.lng) {
                      setMapCenter([task.location.lat, task.location.lng]);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <div>
                    <h4>{task.foodType}</h4>
                    <p className="text-small text-light flex items-center gap-2 mt-1">
                      <Navigation size={14} /> {task.location?.address}
                    </p>
                    <p className="text-small mt-1 italic">{task.description}</p>
                    <p className="text-small mt-1">Pickup Time: <strong>{task.pickupTime}</strong></p>
                    <p className="text-tiny text-primary mt-1">Click to view on map</p>
                  </div>
                  <button className="btn btn-secondary" onClick={(e) => {
                    e.stopPropagation(); // Prevent centering when clicking accept
                    handleAccept(task._id);
                  }}>Accept</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="dashboard-sidebar flex flex-col gap-4">
          <div className="glass-card">
            <h4>Active Delivery</h4>
            {currentTask ? (
              <div className="mt-4">
                <div className="status-badge status-accepted mb-4">Accepted & In Progress</div>
                <h5 className="text-primary">{currentTask.foodType}</h5>
                <p className="text-small text-light flex items-center gap-2 mt-2">
                  <Navigation size={14} /> Pickup: {currentTask.location?.address}
                </p>
                <p className="text-small mt-2"><strong>Details:</strong> {currentTask.description}</p>
                
                <div className="proof-upload-section mt-4 pt-4 border-t">
                  <p className="text-small font-medium mb-2">Upload Proof of Delivery</p>
                  {uploadSuccess ? (
                    <div className="bg-success-light p-4 rounded-xl text-center animate-fade-in">
                      <CheckCircle2 size={32} className="text-success mx-auto mb-2" />
                      <p className="text-small font-bold text-success">Upload Successful!</p>
                    </div>
                  ) : imagePreview ? (
                    <div className="relative mb-3">
                      <img src={imagePreview} alt="Proof" style={{ width: '100%', borderRadius: '10px', maxHeight: '150px', objectFit: 'cover' }} />
                      <button 
                        className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-lg"
                        onClick={() => { setImagePreview(null); setSelectedFile(null); }}
                        disabled={isUploading}
                      >
                        <X size={14} />
                      </button>
                      {isUploading && (
                        <div className="mt-2 h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-primary transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <label className="file-upload-label flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                      <Camera size={24} className="text-light mb-2" />
                      <span className="text-tiny text-light text-center">Capture or select delivery photo</span>
                      <span className="text-tiny text-light mt-1">(JPG, PNG only)</span>
                      <input type="file" accept="image/jpeg,image/png" capture="environment" className="hidden" onChange={handleFileChange} />
                    </label>
                  )}
                </div>

                {!uploadSuccess && (
                  <button 
                    className="btn btn-primary full-width mt-6" 
                    onClick={handleComplete}
                    disabled={isUploading || !selectedFile}
                  >
                    {isUploading ? `Uploading ${uploadProgress}%` : 'Finalize Delivery'}
                  </button>
                )}
              </div>
            ) : (
              <div className="empty-state-mini text-center mt-4">
                <PackageCheck size={32} color="var(--text-light)" className="mx-auto" />
                <p className="text-small mt-2">Ready for next rescue</p>
              </div>
            )}
          </div>
          
          <div className="glass-card stat-summary bg-orange-light">
            <h4>Your Impact</h4>
            <h2 className="text-secondary mt-2">128</h2>
            <p className="text-small">Lives Touched</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VolunteerDashboard;

