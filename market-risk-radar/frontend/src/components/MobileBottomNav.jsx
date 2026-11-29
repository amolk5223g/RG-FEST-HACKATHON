import React from 'react';
import { Briefcase, TrendingUp, Sparkles, LineChart, ShieldCheck } from 'lucide-react';

export default function MobileBottomNav({ activeTab, setActiveTab }) {
  return (
    <div className="mobile-bottom-nav-wrapper">
      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        {/* Tab 1: Radar / Portfolio Defense */}
        <button
          className={`mobile-nav-btn ${activeTab === 'portfolio' ? 'active' : ''}`}
          onClick={() => setActiveTab('portfolio')}
          aria-label="Portfolio Radar"
        >
          <Briefcase size={20} />
          <span className="mobile-nav-label">Radar</span>
        </button>

        {/* Tab 2: Risk Timeline */}
        <button
          className={`mobile-nav-btn ${activeTab === 'terminal' ? 'active' : ''}`}
          onClick={() => setActiveTab('terminal')}
          aria-label="Risk Timeline"
        >
          <TrendingUp size={20} />
          <span className="mobile-nav-label">Timeline</span>
        </button>

        {/* Center Floating Action Button: AI Radar from Stitch Screen 3 */}
        <div className="mobile-fab-container">
          <button
            className="mobile-fab-btn"
            onClick={() => setActiveTab('portfolio')}
            title="AI Risk Radar"
            aria-label="AI Risk Radar"
          >
            <Sparkles size={22} className="fab-icon" />
          </button>
          <span className="mobile-fab-label">AI Radar</span>
        </div>

        {/* Tab 3: Stock Activity */}
        <button
          className={`mobile-nav-btn ${activeTab === 'activity' ? 'active' : ''}`}
          onClick={() => setActiveTab('activity')}
          aria-label="Stock Activity"
        >
          <LineChart size={20} />
          <span className="mobile-nav-label">Activity</span>
        </button>

        {/* Tab 4: Security / Ripple */}
        <button
          className={`mobile-nav-btn ${activeTab === 'ripple' ? 'active' : ''}`}
          onClick={() => setActiveTab('ripple')}
          aria-label="Security and Ripple"
        >
          <ShieldCheck size={20} />
          <span className="mobile-nav-label">Security</span>
        </button>
      </nav>
    </div>
  );
}

