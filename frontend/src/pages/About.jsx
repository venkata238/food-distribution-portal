import React from 'react';
import './Home.css'; // Reuse styles for consistency

const About = () => {
  return (
    <div className="home-page">
      <section className="hero flex justify-center items-center">
        <div className="container text-center animate-fade-in">
          <h1 className="hero-title">
            About <span className="text-secondary">Food Distribution Portal</span>
          </h1>
          <p className="hero-subtitle">
            Our mission is to connect surplus food with those who need it most, reducing waste and fighting hunger in our community.
          </p>
        </div>
      </section>

      <section className="features-section container">
        <div className="text-center section-header">
          <h2 className="section-title">Our Story</h2>
          <p className="section-subtitle">
            Learn about how we started and what drives our mission
          </p>
        </div>

        <div className="features-grid">
          <div className="feature-card glass-card">
            <div className="feature-icon">
              <span className="text-primary">🌟</span>
            </div>
            <h3 className="feature-title">Our Mission</h3>
            <p className="feature-description">
              To create a sustainable food distribution network that eliminates food waste and ensures no one goes hungry.
            </p>
          </div>

          <div className="feature-card glass-card">
            <div className="feature-icon">
              <span className="text-secondary">🤝</span>
            </div>
            <h3 className="feature-title">Community Driven</h3>
            <p className="feature-description">
              Built by and for the community, connecting donors, volunteers, and those in need.
            </p>
          </div>

          <div className="feature-card glass-card">
            <div className="feature-icon">
              <span className="text-primary">📈</span>
            </div>
            <h3 className="feature-title">Impact</h3>
            <p className="feature-description">
              Over 5,000 meals rescued and distributed to those who need them most.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;