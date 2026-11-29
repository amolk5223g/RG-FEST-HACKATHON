import React from 'react';
import { Activity, Bell, ShieldAlert, Cpu, Briefcase, TrendingUp, Bot } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, unreadAlertCount, onBellClick }) {
  return (
    <header className="sticky-navbar">
      <div className="nav-brand-section">
        <div className="brand-logo-badge" onClick={() => setActiveTab('terminal')} style={{ cursor: 'pointer' }}>
          <div className="brand-icon">
            <Activity size={20} strokeWidth={2.5} />
          </div>
          <div className="brand-title-wrap">
            <span className="brand-title">MarketPulse</span>
            <span className="brand-tagline">Risk Radar & Portfolio Defense</span>
          </div>
        </div>
      </div>

      {/* Desktop Navigation Tabs (Hidden on mobile via CSS) */}
      <nav className="nav-tabs desktop-only" aria-label="Main Navigation">
        <button
          className={`nav-tab-btn ${activeTab === 'portfolio' ? 'active' : ''}`}
          onClick={() => setActiveTab('portfolio')}
        >
          <Briefcase size={15} />
          Portfolio Defense
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'terminal' ? 'active' : ''}`}
          onClick={() => setActiveTab('terminal')}
        >
          <Activity size={15} />
          News Risk Scan
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'advisor' ? 'active' : ''}`}
          onClick={() => setActiveTab('advisor')}
        >
          <Bot size={15} />
          AI Stock Advisor
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'activity' ? 'active' : ''}`}
          onClick={() => setActiveTab('activity')}
        >
          <TrendingUp size={15} />
          Stock Activity
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'ripple' ? 'active' : ''}`}
          onClick={() => setActiveTab('ripple')}
        >
          <Cpu size={15} />
          Sector Ripple
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'eval' ? 'active' : ''}`}
          onClick={() => setActiveTab('eval')}
        >
          <ShieldAlert size={15} />
          Model Benchmark
        </button>
      </nav>

      {/* Right Navigation Actions */}
      <div className="nav-actions">
        {/* Watchlist Alerts Bell Button */}
        <button 
          className="alert-bell-btn" 
          onClick={onBellClick} 
          title="Watchlist Threshold Alerts"
          aria-label="View Alerts"
        >
          <Bell size={18} />
          {unreadAlertCount > 0 && (
            <span className="alert-badge">{unreadAlertCount}</span>
          )}
        </button>

        {/* User Profile Avatar from Stitch Design */}
        <div className="user-profile-chip" title="Account: Amol (Institutional Portfolio)">
          <div className="avatar-wrapper">
            <img 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCaPF8gllCvuw7vEpGMlV2CWXCKfBBuLq23thPPp1HG-yznZtEINzyZCWCnOTRy5_UhxTkevHuQ2Km3y2rz_XIm8kFzD3FbMCWudusX-_T1d7sPaiHHyBzJ5O-v4XmwfxbuLmb3ewqi9sCkU0Gn8Rv2jmgGb-RYfT21ywY4697pchsHcyyoS_ODWR4_vRok67etjOv86vAoSwzdonv9O9hWdbjN9dCTKRHnxrKnIwSG" 
              alt="Amol" 
              className="user-avatar" 
            />
            <span className="avatar-status-dot"></span>
          </div>
          <span className="user-name desktop-only">Amol</span>
        </div>
      </div>
    </header>
  );
}
