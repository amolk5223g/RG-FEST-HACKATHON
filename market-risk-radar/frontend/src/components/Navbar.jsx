import React from 'react';
import { Activity, Bell, ShieldAlert, Cpu, Globe, LineChart, Bot, Briefcase, Database } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, unreadAlertCount, engineStatus, onBellClick }) {
  return (
    <header className="sticky-navbar">
      <div className="nav-brand-section">
        <div className="brand-logo-badge">
          <div className="brand-icon">
            <Activity size={20} strokeWidth={2.5} />
          </div>
          <div className="brand-title-wrap">
            <span className="brand-title">MarketPulse Risk Radar</span>
            <span className="brand-subtitle">Quad-Engine: FinBERT + Tavily + XGBoost + Gemini | Supabase DB</span>
          </div>
        </div>
      </div>

      <nav className="nav-tabs" aria-label="Main Navigation">
        <button
          className={`nav-tab-btn ${activeTab === 'terminal' ? 'active' : ''}`}
          onClick={() => setActiveTab('terminal')}
        >
          <Activity size={15} />
          Live Risk Terminal
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'portfolio' ? 'active' : ''}`}
          onClick={() => setActiveTab('portfolio')}
        >
          <Briefcase size={15} />
          Portfolio Defense
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'ripple' ? 'active' : ''}`}
          onClick={() => setActiveTab('ripple')}
        >
          <Cpu size={15} />
          Sector Ripple Explorer
        </button>
        <button
          className={`nav-tab-btn ${activeTab === 'eval' ? 'active' : ''}`}
          onClick={() => setActiveTab('eval')}
        >
          <ShieldAlert size={15} />
          Model Evaluation & Benchmark
        </button>
      </nav>

      <div className="nav-actions">
        {/* Supabase Database Status Pill */}
        <div className="status-pill" style={{ color: '#34D399', background: 'rgba(16, 185, 129, 0.12)', borderColor: 'rgba(16, 185, 129, 0.35)' }} title="Persistent Supabase Cloud PostgreSQL Database Connected">
          <Database size={13} color="#10B981" />
          <span>Supabase DB Live</span>
        </div>

        {/* Google Gemini AI Status Pill */}
        <div className="status-pill" style={{ color: '#C084FC', background: 'rgba(168, 85, 247, 0.12)', borderColor: 'rgba(168, 85, 247, 0.35)' }} title="Google Gemini LLM Institutional Risk AI Active">
          <Bot size={13} color="#C084FC" />
          <span>Gemini AI Active</span>
        </div>

        {/* XGBoost Quant Engine Status Pill */}
        <div className="status-pill" style={{ color: '#22D3EE', background: 'rgba(6, 182, 212, 0.12)', borderColor: 'rgba(6, 182, 212, 0.35)' }} title="User's XGBoost Stock Price Model Active (R² 0.9694)">
          <LineChart size={13} color="#22D3EE" />
          <span>XGBoost ML R² 0.97</span>
        </div>

        {/* Tavily Finance Live Status Pill */}
        <div className="status-pill" style={{ color: '#93C5FD', background: 'rgba(59, 130, 246, 0.12)', borderColor: 'rgba(59, 130, 246, 0.35)' }} title="Tavily API (topic='finance') Live Context Active">
          <Globe size={13} color="#60A5FA" />
          <span>Tavily Live</span>
        </div>

        {/* FinBERT Engine Status Pill */}
        <div className="status-pill" title="ProsusAI/finbert Financial NLP Pipeline Operational">
          <span className="status-dot"></span>
          <span>FinBERT Online</span>
        </div>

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
      </div>
    </header>
  );
}
