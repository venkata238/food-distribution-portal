import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import authServices from '../services/authServices';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    
    try {
      const data = await authServices.login(email, password);
      
      if (data.success) {
        // Navigate based on user role
        navigate(`/${data.user.role}`);
      } else {
        // Show specific error message from backend
        alert(data.message || 'Login failed. Please try again.');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert(error.message || 'Login failed. Please try again.');
    }
  };

  return (
    <div className="auth-page flex justify-center items-center">
      <div className="auth-card glass-card animate-fade-in">
        <div className="text-center auth-header">
          <h2>Welcome Back</h2>
          <p>Login to your NourishShare account</p>
        </div>
        
        <form onSubmit={handleLogin} className="auth-form">
          
          <div className="input-group">
            <label className="input-label">Email Address</label>
            <div className="input-with-icon">
              <Mail className="input-icon" size={20} color="var(--text-light)" />
              <input 
                type="email" 
                className="input-field full-width" 
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required 
              />
            </div>
          </div>
          
          <div className="input-group">
            <label className="input-label flex justify-between">
              <span>Password</span>
              <Link to="/forgot-password" className="text-primary text-small">Forgot Password?</Link>
            </label>
            <div className="input-with-icon">
              <Lock className="input-icon" size={20} color="var(--text-light)" />
              <input 
                type="password" 
                className="input-field full-width" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required 
              />
            </div>
          </div>
          
          <button type="submit" className="btn btn-primary full-width mt-4">
            Login to Dashboard
          </button>
        </form>
        
        <p className="auth-footer text-center mt-4">
          Don't have an account? <Link to="/register" className="text-primary">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
