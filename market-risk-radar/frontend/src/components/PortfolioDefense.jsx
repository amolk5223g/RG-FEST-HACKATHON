import React, { useState, useRef, useEffect } from 'react';
import {
  Briefcase,
  Upload,
  Download,
  Trash2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Database,
  PieChart as PieIcon,
  BarChart3,
  Sparkles,
  Layers,
  FileSpreadsheet,
  CheckCircle2,
  Zap,
  Flame,
  Building2,
  DollarSign,
  Laptop,
  RotateCcw,
  ArrowRight,
  Radio
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

const PIE_COLORS = {
  direct: '#EF4444',   // Crimson for Direct High Risk
  ripple: '#F59E0B',   // Amber for 2nd-Order Ripple
  safe: '#10B981'      // Emerald for Safe / Resilient
};

const API_BASE = 'http://localhost:8000';

const DEFAULT_STRESS_SCENARIOS = [
  {
    id: 'crude_oil_spike',
    title: 'Crude Oil +15% Supply Shock ($95/bbl)',
    short_label: 'Crude Oil +15%',
    icon_type: 'flame',
    risk_category: 'Supply Chain / Cost',
    severity: 8.8
  },
  {
    id: 'rbi_rate_hike',
    title: 'RBI Repo Rate +50 bps Surprise Hike',
    short_label: 'RBI Rate Hike (+50 bps)',
    icon_type: 'building',
    risk_category: 'Regulatory / Legal',
    severity: 8.2
  },
  {
    id: 'usd_surge',
    title: 'USD/INR Depreciates Beyond ₹86.20 (FII Outflows)',
    short_label: 'USD Surge (Rupee > 86)',
    icon_type: 'dollar',
    risk_category: 'General Market Signal',
    severity: 7.9
  },
  {
    id: 'it_crackdown',
    title: 'IT Spending Freeze & Onsite Visa Restrictions',
    short_label: 'IT Spending Freeze',
    icon_type: 'laptop',
    risk_category: 'Earnings / Demand',
    severity: 8.6
  }
];

export default function PortfolioDefense({
  portfolioData,
  onRefresh,
  onLoadSample,
  onUploadCSV,
  onClearPortfolio,
  isLoading
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  // Macro "What-If" Stress Tester state
  const [activeScenarioId, setActiveScenarioId] = useState(null);
  const [stressResult, setStressResult] = useState(null);
  const [isStressTesting, setIsStressTesting] = useState(false);
  const [stressScenarios, setStressScenarios] = useState(DEFAULT_STRESS_SCENARIOS);

  // Fetch scenarios from API on mount
  useEffect(() => {
    const fetchScenarios = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/portfolio/stress-scenarios`);
        const json = await res.json();
        if (json.status === 'success' && json.scenarios?.length) {
          setStressScenarios(json.scenarios);
        }
      } catch (err) {
        // Fallback to default scenarios
        console.warn('Using default stress scenarios:', err);
      }
    };
    fetchScenarios();
  }, []);

  const baselineData = portfolioData || {
    total_invested: 0,
    total_current_value: 0,
    portfolio_pnl: 0,
    portfolio_pnl_pct: 0,
    risk_exposure_score: 0,
    exposure_tier: 'LOW',
    at_risk_capital: 0,
    direct_risk_capital: 0,
    ripple_risk_capital: 0,
    safe_capital: 0,
    holdings: [],
    sector_allocation: {},
    executive_hedging_advice: ''
  };

  // If a stress scenario is active, use its stressed portfolio data; otherwise use baseline
  const data = stressResult ? stressResult.stressed_portfolio_data : baselineData;
  const isStressed = !!stressResult;

  // Execute Macro "What-If" Shock
  const handleRunStressTest = async (scenarioId) => {
    // If clicking active scenario again, toggle off
    if (activeScenarioId === scenarioId && stressResult) {
      handleResetStressTest();
      return;
    }

    setIsStressTesting(true);
    setActiveScenarioId(scenarioId);

    try {
      const res = await fetch(`${API_BASE}/api/portfolio/stress-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario_id: scenarioId, user_id: 'default_user' })
      });

      const json = await res.json();
      if (json.status === 'success') {
        setStressResult(json.data);
      } else {
        alert('Stress test failed: ' + (json.detail || 'Unknown error'));
        setActiveScenarioId(null);
        setStressResult(null);
      }
    } catch (err) {
      alert('Error running stress test: ' + err.message);
      setActiveScenarioId(null);
      setStressResult(null);
    } finally {
      setIsStressTesting(false);
    }
  };

  // Reset to Baseline
  const handleResetStressTest = () => {
    setActiveScenarioId(null);
    setStressResult(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file) => {
    if (!file.name.endsWith('.csv')) {
      alert('Please upload a valid .csv file');
      return;
    }
    const reader = new FileReader();
    reader.onload = async (event) => {
      const csvText = event.target.result;
      setUploadStatus('Parsing and storing in Supabase...');
      try {
        await onUploadCSV(csvText, file);
        setUploadStatus('Portfolio updated successfully!');
        handleResetStressTest();
        setTimeout(() => setUploadStatus(null), 3500);
      } catch (err) {
        alert('CSV upload failed: ' + err.message);
        setUploadStatus(null);
      }
    };
    reader.readAsText(file);
  };

  // Download Sample CSV Template
  const handleDownloadTemplate = () => {
    const templateContent = `ticker,quantity,buy_price
RELIANCE.NS,50,2920.00
TCS.NS,40,3850.00
INDIGO.NS,60,4400.00
HDFCBANK.NS,80,1650.00
TATAMOTORS.NS,100,980.00
INFY.NS,50,1720.00
`;
    const blob = new Blob([templateContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'marketpulse_portfolio_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Donut chart data: Capital allocation by risk state
  const pieData = [
    { name: 'Direct Shock Risk', value: data.direct_risk_capital || 0, color: PIE_COLORS.direct },
    { name: '2nd-Order Ripple Contagion', value: data.ripple_risk_capital || 0, color: PIE_COLORS.ripple },
    { name: 'Safe & Resilient Capital', value: data.safe_capital || 0, color: PIE_COLORS.safe }
  ].filter((d) => d.value > 0);

  // Sector breakdown data for Bar Chart
  const sectorBarData = Object.entries(data.sector_allocation || {}).map(([sec, stats]) => ({
    sector: sec,
    invested: Math.round(stats.invested || 0),
    at_risk: Math.round(stats.at_risk || 0)
  }));

  const getTierColorClass = (tier) => {
    if (tier === 'CRITICAL') return 'crimson';
    if (tier === 'HIGH') return 'amber';
    if (tier === 'MODERATE') return 'amber';
    return 'emerald';
  };

  const renderScenarioIcon = (id, iconType) => {
    if (iconType === 'flame' || id.includes('crude')) return <Flame size={15} color="#F87171" />;
    if (iconType === 'building' || id.includes('rbi')) return <Building2 size={15} color="#FBBF24" />;
    if (iconType === 'dollar' || id.includes('usd')) return <DollarSign size={15} color="#60A5FA" />;
    if (iconType === 'laptop' || id.includes('it')) return <Laptop size={15} color="#C084FC" />;
    return <Zap size={15} color="#F59E0B" />;
  };

  return (
    <div className="portfolio-defense-container">
      {/* Top Header & Supabase Connection Bar */}
      <div className="portfolio-header-bar">
        <div className="portfolio-title-section">
          <div className="portfolio-title-row">
            <Briefcase size={22} color="var(--accent-electric)" />
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Personal Portfolio Defense & Risk Exposure Terminal
            </h2>
            <span className="supabase-badge" title="Persistent Cloud PostgreSQL Managed by Supabase">
              <Database size={13} color="#10B981" />
              Supabase PostgreSQL Live
            </span>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Calculates what percentage of your real invested capital is vulnerable to active adverse headlines and 2nd-order ripple cascades.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="portfolio-actions-group">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv"
            style={{ display: 'none' }}
          />

          <button
            className="btn-portfolio primary"
            onClick={() => fileInputRef.current?.click()}
            title="Upload your personal portfolio holdings CSV"
          >
            <Upload size={14} />
            Upload CSV
          </button>

          <button
            className="btn-portfolio secondary"
            onClick={() => {
              handleResetStressTest();
              onLoadSample();
            }}
            disabled={isLoading}
            title="Load curated 6-stock institutional sample portfolio"
          >
            <Sparkles size={14} color="#F59E0B" />
            Load Sample Portfolio
          </button>

          <button
            className="btn-portfolio secondary"
            onClick={handleDownloadTemplate}
            title="Download formatted CSV template for your holdings"
          >
            <Download size={14} />
            CSV Template
          </button>

          {baselineData.holdings && baselineData.holdings.length > 0 && (
            <button
              className="btn-portfolio danger"
              onClick={() => {
                handleResetStressTest();
                onClearPortfolio();
              }}
              disabled={isLoading}
              title="Clear current portfolio from Supabase"
            >
              <Trash2 size={14} />
              Clear
            </button>
          )}

          <button
            className="btn-portfolio secondary"
            onClick={() => {
              handleResetStressTest();
              onRefresh();
            }}
            disabled={isLoading}
            title="Recalculate exposure against latest news"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {uploadStatus && (
        <div style={{
          padding: '10px 16px',
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          borderRadius: 'var(--radius-md)',
          color: '#34D399',
          fontSize: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <CheckCircle2 size={15} />
          {uploadStatus}
        </div>
      )}

      {/* ==================================================================== */}
      {/* Interactive Macro "What-If" Stress Tester Widget */}
      {/* ==================================================================== */}
      <div className="stress-tester-card">
        <div className="stress-tester-header">
          <div className="stress-header-left">
            <div className="stress-header-title">
              <Zap size={18} color="#F59E0B" className="icon-pulse" />
              <span>Interactive Macro "What-If" Stress Tester</span>
              <span className="live-sim-pill">
                <Radio size={11} color="#34D399" />
                Live Domino Simulator
              </span>
            </div>
            <p className="stress-header-subtitle">
              Click a macroeconomic shock to simulate sudden systemic stress through the Gemini + Ripple Graph and measure the immediate jump in your portfolio's capital at risk.
            </p>
          </div>

          {isStressed && (
            <button
              className="stress-reset-btn"
              onClick={handleResetStressTest}
              title="Reset portfolio to live market baseline"
            >
              <RotateCcw size={13} />
              Reset Baseline
            </button>
          )}
        </div>

        {/* 4 Interactive Scenario Chips */}
        <div className="stress-chips-grid">
          {stressScenarios.map((sc) => {
            const isActive = activeScenarioId === sc.id;
            const isThisLoading = isStressTesting && activeScenarioId === sc.id;

            return (
              <button
                key={sc.id}
                className={`stress-chip-btn ${isActive ? 'active' : ''}`}
                onClick={() => handleRunStressTest(sc.id)}
                disabled={isStressTesting}
                title={`Simulate: ${sc.title || sc.headline}`}
              >
                <div className="stress-chip-top">
                  <span className="stress-chip-icon">
                    {renderScenarioIcon(sc.id, sc.icon_type)}
                  </span>
                  <span className="stress-chip-label">
                    {sc.short_label || sc.title}
                  </span>
                  {isActive && (
                    <span className="stress-active-indicator">ACTIVE SHOCK</span>
                  )}
                  {isThisLoading && (
                    <RefreshCw size={12} className="animate-spin" style={{ marginLeft: 'auto' }} />
                  )}
                </div>
                <div className="stress-chip-sub">
                  <span className="stress-chip-cat">{sc.risk_category || 'Systemic Shock'}</span>
                  <span className="stress-chip-sev">Sev: {sc.severity || '8.5'}/10</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Shock Impact Dossier Banner */}
        {isStressed && stressResult && (
          <div className="stress-impact-dossier">
            <div className="dossier-headline-bar">
              <div className="dossier-left">
                <span className="dossier-badge-shock">
                  <AlertTriangle size={13} />
                  SIMULATED MACRO SHOCK ACTIVE
                </span>
                <span className="dossier-scenario-title">
                  {stressResult.scenario_info?.title}
                </span>
              </div>
              <div className="dossier-right">
                <span className="dossier-sev-tag">
                  Model Severity: <strong>{stressResult.scenario_info?.severity}/10</strong>
                </span>
              </div>
            </div>

            <p className="dossier-narrative">
              <strong>Dominos & Ripple Transmission: </strong>
              {stressResult.scenario_info?.shock_narrative}
            </p>

            {/* 4-Stat Metric Comparison Grid */}
            <div className="dossier-stats-grid">
              {/* Stat 1: Exposure Score Jump */}
              <div className="dossier-stat-box highlight">
                <span className="dossier-stat-label">Portfolio Risk Score Jump</span>
                <div className="dossier-delta-row">
                  <span className="stat-prev">{stressResult.baseline_risk_score}%</span>
                  <ArrowRight size={14} color="#94A3B8" />
                  <span className="stat-stressed">{stressResult.stressed_risk_score}%</span>
                  <span className="delta-pill-crimson">
                    +{stressResult.delta_risk_score}%
                  </span>
                </div>
                <span className="dossier-stat-note">
                  Capital vulnerability surge
                </span>
              </div>

              {/* Stat 2: At-Risk Capital Delta */}
              <div className="dossier-stat-box">
                <span className="dossier-stat-label">At-Risk Capital Delta</span>
                <div className="dossier-delta-row">
                  <span className="stat-stressed" style={{ color: '#F87171' }}>
                    +₹{stressResult.delta_at_risk_capital?.toLocaleString()}
                  </span>
                </div>
                <span className="dossier-stat-note">
                  Total exposed: ₹{stressResult.stressed_at_risk_capital?.toLocaleString()}
                </span>
              </div>

              {/* Stat 3: Est. Drawdown (VaR) */}
              <div className="dossier-stat-box">
                <span className="dossier-stat-label">Est. VaR Drawdown Shock</span>
                <div className="dossier-delta-row">
                  <span className="stat-stressed" style={{ color: '#FB7185' }}>
                    -{stressResult.estimated_drawdown_pct}%
                  </span>
                  <span className="stat-sub-val" style={{ color: '#94A3B8', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                    (-₹{stressResult.estimated_drawdown_amount?.toLocaleString()})
                  </span>
                </div>
                <span className="dossier-stat-note">
                  95% 1-day systemic value-at-risk
                </span>
              </div>

              {/* Stat 4: Newly Compromised Equities */}
              <div className="dossier-stat-box">
                <span className="dossier-stat-label">Newly Exposed Equities</span>
                <div className="newly-exposed-list">
                  {stressResult.newly_exposed_tickers && stressResult.newly_exposed_tickers.length > 0 ? (
                    stressResult.newly_exposed_tickers.map((t, idx) => (
                      <span key={idx} className="exposed-ticker-pill">
                        {t.ticker}
                        <span className="pill-status">({t.new_status === 'DIRECT_HIGH_RISK' ? 'Direct' : 'Ripple'})</span>
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>All positions already affected</span>
                  )}
                </div>
                <span className="dossier-stat-note">
                  {stressResult.newly_exposed_tickers?.length || 0} holdings compromised by shock
                </span>
              </div>
            </div>

            {/* Tactical Hedging Protocol Directive */}
            {stressResult.scenario_info?.hedging_tactics && (
              <div className="dossier-hedging-row">
                <Sparkles size={14} color="#C084FC" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ fontSize: '11.5px', color: '#E2E8F0', lineHeight: 1.45 }}>
                  <strong style={{ color: '#C084FC', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Tactical CRO Hedging Directive:{' '}
                  </strong>
                  {stressResult.scenario_info.hedging_tactics}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5-KPI Health Ribbon */}
      <div className="portfolio-kpi-grid">
        {/* Card 1: Total Invested */}
        <div className="portfolio-kpi-card">
          <span className="portfolio-kpi-title">
            Total Invested Capital
            <FileSpreadsheet size={14} color="var(--accent-electric)" />
          </span>
          <span className="portfolio-kpi-value blue">
            ₹{data.total_invested?.toLocaleString()}
          </span>
          <span className="portfolio-kpi-sub">
            Across {data.total_holdings_count || 0} equities
          </span>
        </div>

        {/* Card 2: Current Valuation & P&L */}
        <div className="portfolio-kpi-card">
          <span className="portfolio-kpi-title">
            Current Valuation & P&L
            {data.portfolio_pnl >= 0 ? (
              <TrendingUp size={14} color="var(--color-emerald)" />
            ) : (
              <TrendingDown size={14} color="var(--color-crimson)" />
            )}
          </span>
          <span className="portfolio-kpi-value">
            ₹{data.total_current_value?.toLocaleString()}
          </span>
          <span
            className={`portfolio-kpi-sub ${data.portfolio_pnl >= 0 ? 'color-emerald' : 'color-crimson'}`}
            style={{ color: data.portfolio_pnl >= 0 ? '#34D399' : '#F87171', fontWeight: 600 }}
          >
            {data.portfolio_pnl >= 0
              ? `+₹${data.portfolio_pnl.toLocaleString()}`
              : `-₹${Math.abs(data.portfolio_pnl).toLocaleString()}`}
            {' '}
            ({data.portfolio_pnl_pct >= 0 ? `+${data.portfolio_pnl_pct}%` : `${data.portfolio_pnl_pct}%`})
          </span>
        </div>

        {/* Card 3: Personal Risk Exposure Score */}
        <div className={`portfolio-kpi-card score-card ${isStressed ? 'shocked' : ''}`}>
          <span className="portfolio-kpi-title">
            Portfolio Risk Exposure
            <ShieldAlert size={14} color={data.risk_exposure_score > 40 ? '#F87171' : '#34D399'} />
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span className={`portfolio-kpi-value ${getTierColorClass(data.exposure_tier)}`}>
              {data.risk_exposure_score}%
            </span>
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                padding: '2px 6px',
                borderRadius: '4px',
                background: data.risk_exposure_score > 40 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                color: data.risk_exposure_score > 40 ? '#F87171' : '#34D399',
                border: `1px solid ${data.risk_exposure_score > 40 ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`
              }}
            >
              {data.exposure_tier} EXPOSURE
            </span>
          </div>
          <span className="portfolio-kpi-sub">
            {isStressed ? (
              <span style={{ color: '#F87171', fontWeight: 700 }}>
                ⚡ Stressed Shock: +{stressResult?.delta_risk_score}% Jump
              </span>
            ) : (
              `${data.exposed_holdings_count || 0} of ${data.total_holdings_count || 0} positions at risk`
            )}
          </span>
        </div>

        {/* Card 4: At-Risk Capital */}
        <div className="portfolio-kpi-card">
          <span className="portfolio-kpi-title">
            At-Risk Invested Capital
            <AlertTriangle size={14} color="#F87171" />
          </span>
          <span className="portfolio-kpi-value crimson">
            ₹{data.at_risk_capital?.toLocaleString()}
          </span>
          <span className="portfolio-kpi-sub">
            Direct: ₹{data.direct_risk_capital?.toLocaleString()} &bull; Ripple: ₹{data.ripple_risk_capital?.toLocaleString()}
          </span>
        </div>

        {/* Card 5: Safe / Resilient Capital */}
        <div className="portfolio-kpi-card">
          <span className="portfolio-kpi-title">
            Safe / Insulated Capital
            <ShieldCheck size={14} color="#34D399" />
          </span>
          <span className="portfolio-kpi-value emerald">
            ₹{data.safe_capital?.toLocaleString()}
          </span>
          <span className="portfolio-kpi-sub">
            {isStressed ? 'Insulated from active shock' : 'Zero active adverse headlines'}
          </span>
        </div>
      </div>

      {/* Drag & Drop Zone if no holdings */}
      {(!data.holdings || data.holdings.length === 0) && (
        <div
          className="csv-upload-dropzone"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={32} color="var(--accent-electric)" />
          <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {isDragging ? 'Drop your CSV file here...' : 'Upload your holdings CSV or drag & drop here'}
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '400px' }}>
            Supports standard CSV columns: <code>ticker</code>, <code>quantity</code>, <code>buy_price</code>.
            Persists automatically to your Supabase PostgreSQL cloud database.
          </p>
          <button
            type="button"
            className="btn-portfolio secondary"
            style={{ marginTop: '8px' }}
            onClick={(e) => {
              e.stopPropagation();
              onLoadSample();
            }}
          >
            <Sparkles size={13} color="#F59E0B" />
            Or click to Load Instant Sample Portfolio
          </button>
        </div>
      )}

      {/* Visual Analytics Row: Capital Donut & Sector Exposure */}
      {data.holdings && data.holdings.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 'var(--space-md)' }}>
          {/* Chart 1: Donut Chart */}
          <div className="card-elevated" style={{ padding: 'var(--space-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <PieIcon size={14} color="var(--accent-electric)" />
                {isStressed ? 'Stressed Capital Exposure Distribution' : 'Invested Capital Exposure Distribution'}
              </span>
              <span style={{ fontSize: '11px', color: isStressed ? '#FBBF24' : 'var(--text-muted)' }}>
                {isStressed ? '⚡ Under Macro Shock' : 'Direct vs. Ripple vs. Safe'}
              </span>
            </div>
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`₹${val.toLocaleString()}`, 'Capital']}
                    contentStyle={{ background: '#131A26', borderColor: '#1E293B', borderRadius: '6px', fontSize: '11px', color: '#F8FAFC' }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val) => <span style={{ color: '#94A3B8', fontSize: '11px' }}>{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Sector Risk Bar Chart */}
          <div className="card-elevated" style={{ padding: 'var(--space-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BarChart3 size={14} color="var(--accent-electric)" />
                {isStressed ? 'Stressed Sector Capital vs. At-Risk Exposure (₹)' : 'Sector Capital vs. At-Risk Exposure (₹)'}
              </span>
              <span style={{ fontSize: '11px', color: isStressed ? '#FBBF24' : 'var(--text-muted)' }}>
                {isStressed ? '⚡ Shock Contagion Spread' : 'Cross-Sector Vulnerability'}
              </span>
            </div>
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectorBarData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="sector" stroke="#64748B" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={10} tickFormatter={(val) => `₹${val / 1000}k`} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`₹${val.toLocaleString()}`]}
                    contentStyle={{ background: '#131A26', borderColor: '#1E293B', borderRadius: '6px', fontSize: '11px', color: '#F8FAFC' }}
                  />
                  <Legend
                    verticalAlign="top"
                    iconType="rect"
                    formatter={(val) => (
                      <span style={{ color: '#94A3B8', fontSize: '11px' }}>
                        {val === 'invested' ? 'Total Invested' : isStressed ? 'Stressed At-Risk' : 'At Risk Capital'}
                      </span>
                    )}
                  />
                  <Bar dataKey="invested" fill="#3B82F6" radius={[4, 4, 0, 0]} name="invested" />
                  <Bar dataKey="at_risk" fill="#EF4444" radius={[4, 4, 0, 0]} name="at_risk" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Gemini AI Institutional Portfolio Defense Box */}
      {data.executive_hedging_advice && (
        <div className="portfolio-defense-box">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#C084FC', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              <Sparkles size={14} />
              {isStressed ? 'Chief Risk Officer: Macro Shock Defense & Hedging Directive' : 'Chief Risk Officer: Portfolio Defense & Hedging Protocol'}
            </span>
            <span style={{ fontSize: '10.5px', fontFamily: 'var(--font-mono)', color: '#DDD6FE', background: 'rgba(168,85,247,0.15)', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(168,85,247,0.3)' }}>
              {isStressed ? 'Active Shock Hedging' : 'Tailored to Your Capital'}
            </span>
          </div>
          <p style={{ fontSize: '12px', lineHeight: 1.55, color: '#F1F5F9' }}>
            {data.executive_hedging_advice}
          </p>
        </div>
      )}

      {/* Holdings Breakdown Defense Table */}
      {data.holdings && data.holdings.length > 0 && (
        <div className="card-elevated" style={{ padding: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-md)' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={16} color="var(--accent-electric)" />
              Personal Holdings Defense Audit ({data.holdings.length} Equities)
            </span>
            <span style={{ fontSize: '11px', color: isStressed ? '#FBBF24' : 'var(--text-muted)' }}>
              {isStressed
                ? '⚡ Highlighted: Equities newly compromised by simulated macro shock'
                : 'Cross-checked against active news wire & 2nd-order sector dominoes'}
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="holdings-table">
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Company / Sector</th>
                  <th>Quantity</th>
                  <th>Avg Buy Price</th>
                  <th>Current Price</th>
                  <th>Invested (₹)</th>
                  <th>Current Value (₹)</th>
                  <th>P&L</th>
                  <th>Defense Exposure Status</th>
                  <th>At-Risk Capital (₹)</th>
                  <th>Active Market Catalyst</th>
                </tr>
              </thead>
              <tbody>
                {data.holdings.map((h, i) => {
                  const isDirect = h.exposure_status === 'DIRECT_HIGH_RISK';
                  const isRipple = h.exposure_status === 'RIPPLE_CONTAGION';
                  const isNewlyExposed = isStressed && stressResult?.newly_exposed_tickers?.some((t) => t.ticker === h.ticker);

                  return (
                    <tr key={i} className={isNewlyExposed ? 'row-stress-impacted' : ''}>
                      <td>
                        <strong style={{ fontFamily: 'var(--font-mono)', color: '#60A5FA' }}>
                          {h.ticker}
                        </strong>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: 600 }}>{h.company_name}</span>
                          <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{h.sector}</span>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{h.quantity}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>₹{h.buy_price.toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>₹{h.current_price.toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>₹{h.invested_amount.toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>₹{h.current_value.toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: h.pnl >= 0 ? '#34D399' : '#F87171' }}>
                        {h.pnl >= 0 ? `+₹${h.pnl.toLocaleString()}` : `-₹${Math.abs(h.pnl).toLocaleString()}`}
                        {' '}
                        ({h.pnl_pct >= 0 ? `+${h.pnl_pct}%` : `${h.pnl_pct}%`})
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {isDirect && (
                            <span className="exposure-badge direct">
                              <AlertTriangle size={11} />
                              DIRECT SHOCK
                            </span>
                          )}
                          {isRipple && (
                            <span className="exposure-badge ripple">
                              <Layers size={11} />
                              RIPPLE CONTAGION
                            </span>
                          )}
                          {!isDirect && !isRipple && (
                            <span className="exposure-badge safe">
                              <ShieldCheck size={11} />
                              SAFE / RESILIENT
                            </span>
                          )}
                          {isNewlyExposed && (
                            <span className="exposure-badge shock-impact">
                              <Zap size={10} />
                              SHOCK IMPACTED
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: h.at_risk_capital > 0 ? '#F87171' : '#34D399' }}>
                        {h.at_risk_capital > 0 ? `₹${h.at_risk_capital.toLocaleString()}` : '₹0 (Safe)'}
                      </td>
                      <td style={{ fontSize: '11px', color: 'var(--text-secondary)', maxWidth: '280px', lineHeight: 1.35 }}>
                        {h.active_catalyst}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
