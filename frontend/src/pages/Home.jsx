import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Clock, ShieldCheck } from 'lucide-react';
import './Home.css';

const Home = () => {
  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero flex justify-center items-center">
        <div className="container text-center animate-fade-in">
          <h1 className="hero-title">
            Share the <span className="text-secondary">Abundance</span>, <br />
            End the <span className="text-primary">Hunger</span>.
          </h1>
          <p className="hero-subtitle">
            Connect surplus food with those who need it most. Join our community of donors and volunteers to reduce waste and fight hunger.
          </p>
          <div className="hero-actions flex justify-center gap-4">
            <p className="hero-note">Login to access volunteering and donation dashboards.</p>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-section bg-light">
        <div className="container flex justify-between stats-grid">
          <div className="stat-card glass-card text-center">
            <h3 className="stat-number text-primary">5,000+</h3>
            <p className="stat-label">Meals Rescued</p>
          </div>
          <div className="stat-card glass-card text-center">
            <h3 className="stat-number text-secondary">2,000+</h3>
            <p className="stat-label">Active Volunteers</p>
          </div>
          <div className="stat-card glass-card text-center">
            <h3 className="stat-number text-primary">150+</h3>
            <p className="stat-label">NGO Partners</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section container">
        <div className="text-center section-header">
          <h2>How It Works</h2>
          <p>A seamless real-time platform to coordinate food distribution.</p>
        </div>
        
        <div className="features-grid">
          <div className="feature-card glass-card">
            <div className="icon-wrapper bg-orange-light">
              <MapPin size={32} color="var(--primary-orange)" />
            </div>
            <h3>Real-Time Matching</h3>
            <p>Our GPS system immediately alerts nearby volunteers when a donor lists surplus food.</p>
          </div>
          
          <div className="feature-card glass-card">
            <div className="icon-wrapper bg-green-light">
              <Clock size={32} color="var(--primary-green)" />
            </div>
            <h3>Scheduled & Quick Pickups</h3>
            <p>Coordinate pickups with real-time tracking to ensure zero delay and zero waste.</p>
          </div>
          
          <div className="feature-card glass-card">
            <div className="icon-wrapper bg-orange-light">
              <ShieldCheck size={32} color="var(--primary-orange)" />
            </div>
            <h3>Secure & Verified</h3>
            <p>All users and NGOs are verified to ensure food safety and trust in the community.</p>
          </div>
        </div>
      </section>
      
      {/* Footer Placeholder for visual completion */}
      <footer className="footer bg-dark text-center">
        <p>&copy; {new Date().getFullYear()} NourishShare. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Home;
