import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartHandshake, Bell, LogOut, LayoutDashboard, X } from 'lucide-react';

import { useSocket } from '../context/SocketContext';
import './Navbar.css';

const Navbar = () => {
  const { notifications, setNotifications } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Load user from storage initially
  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setUser(JSON.parse(userStr));
  }, []);

  // Poll for user auth changes
  useEffect(() => {
    const checkUser = setInterval(() => {
      const userStr = localStorage.getItem('user');
      if (userStr && !user) setUser(JSON.parse(userStr));
      if (!userStr && user) setUser(null);
    }, 1000);

    return () => clearInterval(checkUser);
  }, [user]);


  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <header className="navbar animate-fade-in">
      <div className="container flex justify-between items-center navbar-inner">
        <div className="flex items-center gap-6">
          <Link to="/" className="brand flex items-center gap-4">
            <HeartHandshake color="var(--primary-green)" size={32} />
            <span className="brand-text"> Food Distribution</span>
          </Link>
          
          {user && (
            <div className="relative">
              <button 
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  // Marking as read (visual only for this prototype)
                  if (!showNotifications) console.log('[UI] Notifications viewed');
                }}
                className="btn btn-icon relative p-2 flex items-center"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                <Bell size={24} color="var(--primary-green)" />
                {notifications.length > 0 && !showNotifications && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center font-bold animate-pulse">
                    {notifications.length}
                  </span>
                )}
              </button>

              
              {showNotifications && (
                <div className="absolute left-0 mt-2 w-80 bg-white glass-card shadow-lg z-50 p-4 rounded-lg" style={{ top: '100%' }}>
                  <div className="flex justify-between items-center mb-2 border-b pb-2">
                    <h4 className="m-0">Notifications</h4>
                    <div className="flex gap-4 items-center">
                      <button 
                          className="text-xs text-primary font-bold" 
                          onClick={() => setNotifications([])}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                      >Clear</button>
                      <button 
                          className="text-light hover:text-black flex items-center justify-center p-1 rounded-full hover:bg-slate-100 transition-colors" 
                          onClick={() => setShowNotifications(false)}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                          title="Close panel"
                      >
                         <X size={16} />
                      </button>
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-light text-small">No new notifications</p>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                      {notifications.map(notif => (
                        <div key={notif.id} className="p-3 border rounded bg-slate-50 text-small text-left shadow-sm relative group flex justify-between items-start gap-2 animate-fade-in">
                          <p className="m-0 flex-1">{notif.message}</p>
                          <button 
                            onClick={() => removeNotification(notif.id)}
                            className="text-light hover:text-black opacity-50 hover:opacity-100"
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px' }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        
        <nav className="nav-links flex gap-8 items-center">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
          {(!user || user.role !== 'donor') && (
            <Link to="/food">Find Food</Link>
          )}
          
          <div className="auth-buttons flex gap-4 ml-4 pl-4 border-l">
            {!user ? (
              <>
                <Link to="/login" className="btn btn-outline">Login</Link>
                <Link to="/register" className="btn btn-primary">Join Us</Link>
              </>
            ) : (
              <>
                <Link to={`/${user.role}`} className="btn btn-primary flex gap-2 items-center">
                  <LayoutDashboard size={18} /> Dashboard
                </Link>
                <button onClick={handleLogout} className="btn btn-outline flex gap-2 items-center">
                  <LogOut size={18} /> Logout
                </button>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
