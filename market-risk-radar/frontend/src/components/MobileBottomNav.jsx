import React from 'react';
import { Briefcase, Activity, Zap, Cpu, ShieldAlert } from 'lucide-react';

export default function MobileBottomNav({ activeTab, setActiveTab }) {
  return (
    <div className="mobile-bottom-nav-wrapper">
      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        {/* Tab 1: Portfolio Defense / Radar */}
        <button
          className={`mobile-nav-btn ${activeTab === 'portfolio' ? 'active' : ''}`}
          onClick={() => setActiveTab('portfolio')}
          aria-label="Portfolio Defense"
        >
          <Briefcase size={20} />
          <span className="mobile-nav-label">Radar</span>
        </button>

        {/* Tab 2: Live Risk Terminal */}
        <button
          className={`mobile-nav-btn ${activeTab === 'terminal' ? 'active' : ''}`}
          onClick={() => setActiveTab('terminal')}
          aria-label="Live Terminal"
        >
          <Activity size={20} />
          <span className="mobile-nav-label">Terminal</span>
        </button>

        {/* Center Floating Action Button (Stitch signature AI Shock button) */}
        <div className="mobile-fab-container">
          <button
            className="mobile-fab-btn"
            onClick={() => setActiveTab('portfolio')}
            title="Macro What-If Shock Tester"
            aria-label="Macro What-If Shock"
          >
            <Zap size={22} className="fab-icon" />
          </button>
          <span className="mobile-fab-label">Shock</span>
        </div>

        {/* Tab 3: Sector Ripple Explorer */}
        <button
          className={`mobile-nav-btn ${activeTab === 'ripple' ? 'active' : ''}`}
          onClick={() => setActiveTab('ripple')}
          aria-label="Sector Ripple"
        >
          <Cpu size={20} />
          <span className="mobile-nav-label">Ripple</span>
        </button>

        {/* Tab 4: Model Benchmarks */}
        <button
          className={`mobile-nav-btn ${activeTab === 'eval' ? 'active' : ''}`}
          onClick={() => setActiveTab('eval')}
          aria-label="Model Evaluation"
        >
          <ShieldAlert size={20} />
          <span className="mobile-nav-label">Eval</span>
        </button>
      </nav>
    </div>
  );
}
