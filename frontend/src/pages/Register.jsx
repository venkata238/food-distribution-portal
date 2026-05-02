import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, User, UserSquare2 } from 'lucide-react';
import authServices from '../services/authServices';
import './Auth.css';

const Register = () => {
  const [role, setRole] = useState('donor');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const formRef = useRef(null);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    try {
      const data = await authServices.register({
        ...formData,
        role
      });
      
      if (data.success) {
        if (role === 'volunteer') {
          alert(data.message || 'Registration request sent to admin for approval.');
        } else {
          alert('Account created successfully!');
        }
        // Reset the form and role
        formRef.current.reset();
        setFormData({ name: '', email: '', password: '' });
        setRole('donor');
      } else {
        alert(data.message || 'Registration failed. Please try again.');
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert(error.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="auth-page flex justify-center items-center">
      <div className="auth-card glass-card animate-fade-in">
        <div className="text-center auth-header">
          <h2>Join the Movement</h2>
          <p>Create an account to stop food waste</p>
        </div>
        
        <div className="role-selector flex gap-4 mb-6">
          <button 
            className={`role-btn flex-1 ${role === 'donor' ? 'active' : ''}`}
            onClick={() => setRole('donor')}
          >
            Donor
          </button>
          <button 
            className={`role-btn flex-1 ${role === 'volunteer' ? 'active' : ''}`}
            onClick={() => setRole('volunteer')}
          >
            Volunteer
          </button>
        </div>

        <form ref={formRef} onSubmit={handleRegister} className="auth-form" autoComplete="off">
          {/* Prevent browser autofill */}
          <input type="text" style={{display: 'none'}} autoComplete="username" />
          <input type="email" style={{display: 'none'}} autoComplete="email" />
          <input type="password" style={{display: 'none'}} autoComplete="new-password" />
          <div className="input-group">
            <label className="input-label">Full Name / Organization</label>
            <div className="input-with-icon">
              <User className="input-icon" size={20} color="var(--text-light)" />
              <input 
                type="text" 
                name="name"
                className="input-field full-width" 
                placeholder="John Doe"
                value={formData.name}
                onChange={handleInputChange}
                autoComplete="name"
                required 
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Email Address</label>
            <div className="input-with-icon">
              <Mail className="input-icon" size={20} color="var(--text-light)" />
              <input 
                type="email" 
                name="email"
                className="input-field full-width" 
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleInputChange}
                autoComplete="email"
                required 
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Password</label>
            <div className="input-with-icon">
              <Lock className="input-icon" size={20} color="var(--text-light)" />
              <input 
                type="password" 
                name="password"
                className="input-field full-width" 
                placeholder="••••••••"
                value={formData.password}
                onChange={handleInputChange}
                autoComplete="new-password"
                required 
              />
            </div>
          </div>
          
          <button type="submit" className="btn btn-secondary full-width mt-4">
            Create Account
          </button>
        </form>
        
        <p className="auth-footer text-center mt-4">
          Already have an account? <Link to="/login" className="text-secondary">Login</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
