import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);
  const audioContextRef = useRef(null);

  const playSound = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {
      console.warn("Sound play failed", e);
    }
  };

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setUser(JSON.parse(userStr));

    const socketUrl = import.meta.env.PROD ? window.location.origin : 'http://localhost:5000';
    const s = io(socketUrl);
    setSocket(s);

    s.on('connect', () => {
      console.log('[Socket] Connected with ID:', s.id);
      const u = JSON.parse(localStorage.getItem('user'));
      if (u) {
        console.log('[Socket] Joining Room:', u.id || u._id);
        s.emit('joinRoom', u.id || u._id);
      }
    });

    s.on('notifyVolunteers', (data) => {
      console.log('[Socket] notifyVolunteers received:', data);
      const u = JSON.parse(localStorage.getItem('user'));
      if (u && (u.role === 'volunteer' || u.role === 'admin')) {
        setNotifications(prev => [{ id: Date.now(), ...data, type: 'new_request' }, ...prev]);
        playSound();
      }
    });

    s.on('notifyDonor', (data) => {
      console.log('[Socket] notifyDonor received:', data);
      setNotifications(prev => [{ id: Date.now(), ...data, type: 'acceptance' }, ...prev]);
      playSound();
      window.dispatchEvent(new CustomEvent('notifyDonor', { detail: data }));
    });

    s.on('updateLocation', (data) => {
      // console.log('[Socket] updateLocation received:', data);
      window.dispatchEvent(new CustomEvent('updateLocation', { detail: data }));
    });

    s.on('receiveDonorLocation', (data) => {
      console.log('[Socket] receiveDonorLocation received:', data);
      window.dispatchEvent(new CustomEvent('receiveDonorLocation', { detail: data }));
    });

    s.on('deliveryCompleted', (data) => {
      console.log('[Socket] deliveryCompleted received:', data);
      setNotifications(prev => [{ id: Date.now(), ...data, type: 'completed' }, ...prev]);
      playSound();
      window.dispatchEvent(new CustomEvent('deliveryCompleted', { detail: data }));
    });



    return () => {
      console.log('[Socket] Disconnecting...');
      s.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, notifications, setNotifications, user }}>
      {children}
    </SocketContext.Provider>
  );
};
