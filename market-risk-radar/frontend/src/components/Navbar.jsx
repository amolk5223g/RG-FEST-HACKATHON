import React, { useState } from 'react';
import { Activity, Bell, ShieldAlert, Cpu, Briefcase, TrendingUp, Bot, ShieldCheck, LogOut, User } from 'lucide-react';

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  unreadAlertCount, 
  onBellClick,
  currentUser,
  onOpenAuth,
  onLogout 
}) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <header className="sticky-navbar">
      <div className="nav-brand-section">
        <div className="brand-logo-badge" onClick={() => setActiveTab('portfolio')} style={{ cursor: 'pointer' }}>
          <div className="brand-icon">
            <Activity size={20} strokeWidth={2.5} />
          </div>
          <div className="brand-title-wrap">
            <span className="brand-title">MarketPulse</span>
            <span className="brand-tagline">Risk Radar & Portfolio Defense</span>
          </div>
        </div>
      </div>

      {/* Desktop Navigation Tabs */}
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
      <div className="nav-actions" style={{ position: 'relative' }}>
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

        {/* Authentication / User Profile Button */}
        {currentUser ? (
          <div 
            className="user-profile-chip" 
            title={`Logged in as ${currentUser.full_name || currentUser.user_id}`}
            onClick={() => setShowMenu(!showMenu)}
            style={{ cursor: 'pointer', position: 'relative' }}
          >
            <div className="avatar-wrapper">
              <img 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCaPF8gllCvuw7vEpGMlV2CWXCKfBBuLq23thPPp1HG-yznZtEINzyZCWCnOTRy5_UhxTkevHuQ2Km3y2rz_XIm8kFzD3FbMCWudusX-_T1d7sPaiHHyBzJ5O-v4XmwfxbuLmb3ewqi9sCkU0Gn8Rv2jmgGb-RYfT21ywY4697pchsHcyyoS_ODWR4_vRok67etjOv86vAoSwzdonv9O9hWdbjN9dCTKRHnxrKnIwSG" 
                alt={currentUser.full_name || "User"} 
                className="user-avatar" 
              />
              <span className="avatar-status-dot" style={{ background: '#16A34A' }}></span>
            </div>
            <span className="user-name desktop-only">{currentUser.full_name || currentUser.user_id}</span>

            {/* Profile Dropdown Menu */}
            {showMenu && (
              <div 
                style={{
                  position: 'absolute',
                  top: '110%',
                  right: 0,
                  width: '200px',
                  background: '#FFFFFF',
                  borderRadius: '16px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
                  border: '1px solid #E9EDFF',
                  padding: '8px',
                  zIndex: 1000
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ padding: '8px 12px', borderBottom: '1px solid #F1F3FF' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#141B2B' }}>
                    {currentUser.full_name || "Investor"}
                  </div>
                  <div style={{ fontSize: '11px', color: '#6B7280' }}>
                    @{currentUser.user_id}
                  </div>
                  <div style={{ fontSize: '10px', color: '#16A34A', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                    <ShieldCheck size={12} /> Face Verified
                  </div>
                </div>

                <button
                  onClick={() => { setShowMenu(false); onOpenAuth('reenroll'); }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: 'none',
                    background: 'none',
                    textAlign: 'left',
                    fontSize: '12px',
                    color: '#484555',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    borderRadius: '8px',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#F1F3FF'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  <ShieldCheck size={14} color="#5E3BDB" /> Re-enroll Biometrics
                </button>

                <button
                  onClick={() => { setShowMenu(false); onLogout(); }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: 'none',
                    background: 'none',
                    textAlign: 'left',
                    fontSize: '12px',
                    color: '#DC2626',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    borderRadius: '8px',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#FEE2E2'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => onOpenAuth('login')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(94, 59, 219, 0.25)',
              transition: 'transform 0.15s'
            }}
          >
            <ShieldCheck size={16} />
            <span>Face Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}
