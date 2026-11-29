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
  Radio,
  Eye,
  EyeOff,
  Plane,
  Fuel,
  Code,
  Landmark,
  Car,
  Table,
  LayoutGrid,
  Printer,
  Bot
} from 'lucide-react';
import ExecutiveRiskReportModal from './ExecutiveRiskReportModal';
import CsvPreviewEditorModal from './CsvPreviewEditorModal';
import PortfolioRagChat from './PortfolioRagChat';
import FivePartAnalysisView from './FivePartAnalysisView';
import { API_BASE } from '../apiConfig';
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
  direct: '#EF4444',   // Rose Crimson for Direct High Risk
  ripple: '#F59E0B',   // Warm Amber for 2nd-Order Ripple
  safe: '#10B981'      // Soft Emerald for Safe / Resilient
};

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
  isLoading,
  currentUser
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [showBalance, setShowBalance] = useState(true);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' (Stitch mobile/tablet) or 'table' (desktop audit)
  const [showStressTester, setShowStressTester] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);

  // CSV Preview & Inline Editor state
  const [showCsvPreview, setShowCsvPreview] = useState(false);
  const [previewHoldings, setPreviewHoldings] = useState([]);
  const [previewFilename, setPreviewFilename] = useState('');

  // 5-Part AI Analysis state
  const [showAiAnalysis, setShowAiAnalysis] = useState(false);
  const [aiReport, setAiReport] = useState(null);
  const [isAiReportLoading, setIsAiReportLoading] = useState(false);

  // Conversational RAG Chat state
  const [showRagChat, setShowRagChat] = useState(false);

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
        const text = await res.text();
        try {
          const json = JSON.parse(text);
          if (json.status === 'success' && json.scenarios?.length) {
            setStressScenarios(json.scenarios);
          }
        } catch (parseErr) {
          // Fall back gracefully to DEFAULT_STRESS_SCENARIOS
        }
      } catch (err) {
        console.warn('Using default stress scenarios');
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

  const data = stressResult ? stressResult.stressed_portfolio_data : baselineData;
  const isStressed = !!stressResult;

  // Safe percentage calculation
  const totalVal = data.total_current_value || (data.safe_capital + data.at_risk_capital) || 1;
  const safePct = Math.round(((data.safe_capital || 0) / totalVal) * 100);
  const riskPct = data.risk_exposure_score || Math.round(((data.at_risk_capital || 0) / totalVal) * 100);

  // Execute Macro "What-If" Shock
  const handleRunStressTest = async (scenarioId) => {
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

  const handleResetStressTest = () => {
    setActiveScenarioId(null);
    setStressResult(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUploadFileDirect(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleUploadFileDirect(file);
    }
  };

  const handleUploadFileDirect = async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      alert('Please upload a valid .csv file');
      return;
    }
    const uid = currentUser?.user_id || 'default_user';
    setUploadStatus('Uploading & saving CSV to Supabase database...');

    try {
      // 1. Send file directly to backend API
      const formData = new FormData();
      formData.append('file', file);
      formData.append('form_user_id', uid);

      const res = await fetch(`${API_BASE}/api/portfolio/upload-csv?user_id=${encodeURIComponent(uid)}`, {
        method: 'POST',
        body: formData
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.detail || 'Upload to database failed.');
      }

      setUploadStatus(`Success! Stored ${json.data?.holdings?.length || 0} holdings & CSV in Supabase.`);
      setTimeout(() => setUploadStatus(null), 4000);

      // Parse locally to populate preview state
      processFile(file, false);

      // Refresh parent dashboard
      if (onRefresh) onRefresh(uid);
      fetchAiReport();
    } catch (err) {
      console.error('Direct CSV upload failed, opening preview modal:', err);
      setUploadStatus(`Upload notice: ${err.message}. Opening editor...`);
      processFile(file, true);
    }
  };

  const fetchAiReport = async () => {
    setIsAiReportLoading(true);
    setShowAiAnalysis(true);
    try {
      const resp = await fetch(`${API_BASE}/api/portfolio/analyze-rag`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser?.user_id || 'default_user' })
      });
      const json = await resp.json();
      if (json.status === 'success') {
        setAiReport(json.report);
      }
    } catch (err) {
      console.error('Failed to generate AI portfolio analysis:', err);
    } finally {
      setIsAiReportLoading(false);
    }
  };

  const processFile = (file, openModal = true) => {
    if (!file.name.endsWith('.csv')) {
      alert('Please upload a valid .csv file');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const csvText = event.target.result;
      const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
      if (lines.length < 2) {
        alert('CSV file must have a header and at least one stock holding row.');
        return;
      }
      const header = lines[0].toLowerCase().split(',').map(h => h.trim());
      let tickerIdx = -1, qtyIdx = -1, priceIdx = -1, nameIdx = -1;
      header.forEach((col, i) => {
        if (['ticker', 'symbol', 'stock', 'code'].includes(col)) tickerIdx = i;
        else if (['quantity', 'qty', 'shares', 'units'].includes(col)) qtyIdx = i;
        else if (['buy_price', 'price', 'buyprice', 'cost', 'avg_price'].includes(col)) priceIdx = i;
        else if (['name', 'company', 'company_name'].includes(col)) nameIdx = i;
      });

      if (tickerIdx === -1 || qtyIdx === -1 || priceIdx === -1) {
        tickerIdx = 0; qtyIdx = 1; priceIdx = 2;
      }

      const parsedHoldings = [];
      for (let r = 1; r < lines.length; r++) {
        const parts = lines[r].split(',').map(p => p.trim());
        if (parts.length > Math.max(tickerIdx, qtyIdx, priceIdx)) {
          let t = parts[tickerIdx].toUpperCase();
          if (!t.endsWith('.NS') && !t.endsWith('.BO') && !t.startsWith('^')) t = `${t}.NS`;
          const q = parseFloat(parts[qtyIdx].replace(/[^\d.]/g, '')) || 10;
          const p = parseFloat(parts[priceIdx].replace(/[^\d.]/g, '')) || 100;
          const name = (nameIdx >= 0 && parts[nameIdx]) ? parts[nameIdx] : t;
          parsedHoldings.push({
            ticker: t,
            company_name: name,
            quantity: q,
            buy_price: p,
            current_price: p
          });
        }
      }

      if (parsedHoldings.length === 0) {
        alert('Could not find valid holding rows in CSV.');
        return;
      }

      setPreviewHoldings(parsedHoldings);
      setPreviewFilename(file.name);
      if (openModal) {
        setShowCsvPreview(true);
      }
    };
    reader.readAsText(file);
  };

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

  const pieData = [
    { name: 'Direct Shock Risk', value: data.direct_risk_capital || 0, color: PIE_COLORS.direct },
    { name: '2nd-Order Ripple Contagion', value: data.ripple_risk_capital || 0, color: PIE_COLORS.ripple },
    { name: 'Safe & Resilient Capital', value: data.safe_capital || 0, color: PIE_COLORS.safe }
  ].filter((d) => d.value > 0);

  const sectorBarData = Object.entries(data.sector_allocation || {}).map(([sec, stats]) => ({
    sector: sec,
    invested: Math.round(stats.invested || 0),
    at_risk: Math.round(stats.at_risk || 0)
  }));

  const renderScenarioIcon = (id, iconType) => {
    if (iconType === 'flame' || id.includes('crude')) return <Flame size={15} color="#EF4444" />;
    if (iconType === 'building' || id.includes('rbi')) return <Building2 size={15} color="#F59E0B" />;
    if (iconType === 'dollar' || id.includes('usd')) return <DollarSign size={15} color="#3B82F6" />;
    if (iconType === 'laptop' || id.includes('it')) return <Laptop size={15} color="#8B5CF6" />;
    return <Zap size={15} color="#5E3BDB" />;
  };

  const getHoldingSectorIcon = (sector, ticker) => {
    const s = (sector || '').toLowerCase();
    const t = (ticker || '').toLowerCase();
    if (s.includes('aviation') || t.includes('indigo') || t.includes('spicejet')) {
      return { icon: <Plane size={18} />, colorClass: 'peach' };
    }
    if (s.includes('energy') || s.includes('oil') || t.includes('reliance') || t.includes('ongc')) {
      return { icon: <Fuel size={18} />, colorClass: 'blue' };
    }
    if (s.includes('it') || s.includes('tech') || t.includes('tcs') || t.includes('infy')) {
      return { icon: <Code size={18} />, colorClass: 'purple' };
    }
    if (s.includes('bank') || s.includes('finance') || t.includes('hdfc') || t.includes('icici')) {
      return { icon: <Landmark size={18} />, colorClass: 'emerald' };
    }
    if (s.includes('auto') || t.includes('tata') || t.includes('maruti')) {
      return { icon: <Car size={18} />, colorClass: 'amber' };
    }
    return { icon: <Briefcase size={18} />, colorClass: 'purple' };
  };

  // Format currency splits (e.g. ₹4,58,230 and .12)
  const formatBalance = (num) => {
    if (num === undefined || num === null) return { main: '0', cents: '.00' };
    const parts = Number(num).toFixed(2).split('.');
    const mainFormatted = Number(parts[0]).toLocaleString('en-IN');
    return { main: mainFormatted, cents: `.${parts[1]}` };
  };

  const balanceSplit = formatBalance(data.total_current_value);

  return (
    <div className="portfolio-defense-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* ==================================================================== */}
      {/* 1. Stitch Screen 3: Greeting Header Row */}
      {/* ==================================================================== */}
      <div className="stitch-greeting-row">
        <div className="greeting-text-wrap">
          <span className="greeting-sub">Good Morning</span>
          <h1 className="greeting-title">
            Welcome back, {currentUser?.full_name ? currentUser.full_name.split(' ')[0] : (currentUser?.user_id || 'Investor')}!
          </h1>
        </div>

        <div className="greeting-avatar-wrap">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCaPF8gllCvuw7vEpGMlV2CWXCKfBBuLq23thPPp1HG-yznZtEINzyZCWCnOTRy5_UhxTkevHuQ2Km3y2rz_XIm8kFzD3FbMCWudusX-_T1d7sPaiHHyBzJ5O-v4XmwfxbuLmb3ewqi9sCkU0Gn8Rv2jmgGb-RYfT21ywY4697pchsHcyyoS_ODWR4_vRok67etjOv86vAoSwzdonv9O9hWdbjN9dCTKRHnxrKnIwSG"
            alt="Amol"
            className="greeting-avatar"
          />
          <span className="greeting-online-dot"></span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. Stitch Screen 3: Total Portfolio Value Section */}
      {/* ==================================================================== */}
      <div className="stitch-balance-section">
        <div className="balance-header">
          <span className="balance-label">Total Portfolio Value</span>
          <button
            className="eye-toggle-btn"
            onClick={() => setShowBalance(!showBalance)}
            title={showBalance ? 'Hide portfolio balance' : 'Show portfolio balance'}
            aria-label="Toggle portfolio visibility"
          >
            {showBalance ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>

        <div className="balance-val-row">
          {showBalance ? (
            <>
              <span className="balance-main">₹{balanceSplit.main}</span>
              <span className="balance-cents">{balanceSplit.cents}</span>
            </>
          ) : (
            <span className="balance-main">₹••••••••</span>
          )}
        </div>

        <div className="balance-trend-badge">
          <span className={`trend-pill ${data.portfolio_pnl >= 0 ? 'positive' : 'negative'}`}>
            {data.portfolio_pnl >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {data.portfolio_pnl_pct >= 0 ? `+${data.portfolio_pnl_pct}%` : `${data.portfolio_pnl_pct}%`}
          </span>
          <span className="trend-vs">vs last close</span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. Stitch Screen 3: Dual Pastel Cards (Safe Holdings vs At-Risk) */}
      {/* ==================================================================== */}
      <div className="stitch-dual-cards">
        {/* Card 1: Safe Holdings (Vibrant Violet Gradient) */}
        <div className="pastel-card safe-card">
          <div className="card-top-row">
            <span className="pill-icon-circle">
              <TrendingUp size={16} />
            </span>
            <span className="card-label">Safe Holdings</span>
          </div>
          <div className="card-bottom">
            <span className="card-amount">
              ₹{showBalance ? (data.safe_capital || 0).toLocaleString() : '••••••'}
            </span>
            <span className="card-sub">{safePct}% sheltered</span>
          </div>
        </div>

        {/* Card 2: At-Risk Exposure (Soft Sky Blue) */}
        <div className="pastel-card risk-card">
          <div className="card-top-row">
            <span className="pill-icon-circle">
              <TrendingDown size={16} />
            </span>
            <span className="card-label">At-Risk Exposure</span>
          </div>
          <div className="card-bottom">
            <span className="card-amount">
              ₹{showBalance ? (data.at_risk_capital || 0).toLocaleString() : '••••••'}
            </span>
            <span className="card-sub">{riskPct}% vulnerability</span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 4. Stitch Screen 3: 3 Quick Action Pills */}
      {/* ==================================================================== */}
      <div className="quick-actions-row">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".csv"
          style={{ display: 'none' }}
        />

        <button
          className="action-pill-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Upload personal holdings CSV"
        >
          <Upload size={15} />
          Upload CSV
        </button>

        <button
          className="action-pill-btn secondary"
          onClick={() => {
            if (data.holdings && data.holdings.length > 0) {
              setPreviewHoldings(data.holdings);
              setPreviewFilename('active_portfolio.csv');
            }
            setShowCsvPreview(true);
          }}
          title="Open interactive holdings spreadsheet editor"
        >
          <Table size={15} color="#5E3BDB" />
          Edit Holdings Table
        </button>

        <button
          className={`action-pill-btn ${showAiAnalysis ? 'active-tone' : ''}`}
          onClick={() => {
            if (!aiReport && !isAiReportLoading) {
              fetchAiReport();
            } else {
              setShowAiAnalysis(!showAiAnalysis);
            }
          }}
          title="5-Part AI Portfolio Risk Analysis"
          style={showAiAnalysis ? { background: '#E6DEFF', color: '#5E3BDB', borderColor: '#5E3BDB' } : {}}
        >
          <Sparkles size={15} color="#5E3BDB" />
          5-Part AI Analysis
        </button>

        <button
          className={`action-pill-btn ${showRagChat ? 'active-tone' : ''}`}
          onClick={() => setShowRagChat(!showRagChat)}
          title="Chat With Your Portfolio (Conversational RAG)"
          style={showRagChat ? { background: '#DCFCE7', color: '#15803D', borderColor: '#16A34A' } : {}}
        >
          <Bot size={15} color="#15803D" />
          Chat With Portfolio
        </button>

        <button
          className={`action-pill-btn ${showStressTester ? 'active-tone' : ''}`}
          onClick={() => setShowStressTester(!showStressTester)}
          title="Toggle Macro What-If Stress Tester"
        >
          <Zap size={15} color="#5E3BDB" />
          What-If Shock
        </button>

        <button
          className="action-pill-btn primary"
          onClick={() => {
            handleResetStressTest();
            onRefresh();
          }}
          disabled={isLoading}
          title="Re-analyze portfolio risk against live news"
        >
          <Sparkles size={15} />
          {isLoading ? 'Analyzing...' : 'Analyze'}
        </button>

        <button
          className="action-pill-btn"
          onClick={() => setShowReportModal(true)}
          title="Generate & print Institutional CRO Risk Audit Report"
          style={{ background: '#F1F3FF', border: '1px solid rgba(94, 59, 219, 0.15)', color: '#5E3BDB' }}
        >
          <Printer size={15} />
          Export PDF
        </button>
      </div>

      {/* Secondary Utilities Row (Sample Data, Template, Clear) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px', fontSize: '11.5px', color: 'var(--text-muted)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            onClick={() => {
              handleResetStressTest();
              onLoadSample();
            }}
            disabled={isLoading}
            style={{ background: 'none', border: 'none', color: '#5E3BDB', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', padding: 0 }}
          >
            <Sparkles size={12} color="#F59E0B" />
            Load Sample Portfolio
          </button>

          <button
            onClick={handleDownloadTemplate}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', padding: 0 }}
          >
            <Download size={12} />
            CSV Template
          </button>
        </div>

        {baselineData.holdings && baselineData.holdings.length > 0 && (
          <button
            onClick={() => {
              handleResetStressTest();
              onClearPortfolio();
            }}
            disabled={isLoading}
            style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', padding: 0 }}
          >
            <Trash2 size={12} />
            Clear
          </button>
        )}
      </div>

      {uploadStatus && (
        <div style={{
          padding: '10px 16px',
          background: '#DCFCE7',
          border: '1px solid #86EFAC',
          borderRadius: 'var(--radius-md)',
          color: '#15803D',
          fontSize: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontWeight: 600
        }}>
          <CheckCircle2 size={16} />
          {uploadStatus}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 5. Stitch Screen 3: AI Risk Radar Alert Banner (Pistachio Green) */}
      {/* ==================================================================== */}
      <div className="ai-risk-alert-banner">
        <div className="alert-sparkle-circle">
          <Sparkles size={18} />
        </div>
        <div className="alert-text-body">
          <div className="alert-top">
            <span className="alert-heading">AI Risk Radar Alert</span>
            <span className="alert-status-tag">Active</span>
          </div>
          <p className="alert-desc">
            {isStressed
              ? `Simulated Shock Active: ${stressResult?.scenario_info?.title || 'Systemic scenario running'}. Sensitivity exceeds 4.8%.`
              : 'Crude oil surge creates 2nd-order fuel margin shock for INDIGO.NS. Sensitivity exceeds 4.8%.'}
          </p>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 6. Interactive Macro "What-If" Stress Tester Chips */}
      {/* ==================================================================== */}
      {showStressTester && (
        <div className="card-elevated" style={{ padding: 'var(--space-md)', background: '#FFFFFF' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={16} color="#5E3BDB" />
              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Macro "What-If" Stress Tester
              </span>
              <span style={{
                fontSize: '10.5px',
                fontWeight: 700,
                background: '#DCFCE7',
                color: '#15803D',
                padding: '2px 8px',
                borderRadius: 'var(--radius-full)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <Radio size={10} color="#15803D" />
                Live Domino Simulator
              </span>
            </div>

            {isStressed && (
              <button
                className="stress-reset-btn"
                onClick={handleResetStressTest}
                title="Reset portfolio to live market baseline"
                style={{
                  background: '#F1F3FF',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '4px 10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#5E3BDB',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <RotateCcw size={12} />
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
            <div className="stress-impact-dossier" style={{ marginTop: '12px' }}>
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
                  <span className="dossier-stat-note">Capital vulnerability surge</span>
                </div>

                <div className="dossier-stat-box">
                  <span className="dossier-stat-label">At-Risk Capital Delta</span>
                  <div className="dossier-delta-row">
                    <span className="stat-stressed" style={{ color: '#DC2626' }}>
                      +₹{stressResult.delta_at_risk_capital?.toLocaleString()}
                    </span>
                  </div>
                  <span className="dossier-stat-note">
                    Total exposed: ₹{stressResult.stressed_at_risk_capital?.toLocaleString()}
                  </span>
                </div>

                <div className="dossier-stat-box">
                  <span className="dossier-stat-label">Est. VaR Drawdown Shock</span>
                  <div className="dossier-delta-row">
                    <span className="stat-stressed" style={{ color: '#E11D48' }}>
                      -{stressResult.estimated_drawdown_pct}%
                    </span>
                    <span className="stat-sub-val" style={{ color: '#64748B', fontSize: '12px' }}>
                      (-₹{stressResult.estimated_drawdown_amount?.toLocaleString()})
                    </span>
                  </div>
                  <span className="dossier-stat-note">95% 1-day systemic value-at-risk</span>
                </div>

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
                      <span style={{ fontSize: '11px', color: '#64748B' }}>All positions already affected</span>
                    )}
                  </div>
                  <span className="dossier-stat-note">
                    {stressResult.newly_exposed_tickers?.length || 0} holdings compromised by shock
                  </span>
                </div>
              </div>

              {stressResult.scenario_info?.hedging_tactics && (
                <div className="dossier-hedging-row">
                  <Sparkles size={14} color="#5E3BDB" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    <strong style={{ color: '#5E3BDB', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Tactical CRO Hedging Directive:{' '}
                    </strong>
                    {stressResult.scenario_info.hedging_tactics}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 7. Stitch Screen 3: Portfolio Holdings Section */}
      {/* ==================================================================== */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Portfolio Holdings
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#5E3BDB' }}>
              View All ({data.holdings?.length || 0})
            </span>
            {/* View Mode Toggle */}
            <div style={{ display: 'inline-flex', background: '#F1F3FF', borderRadius: 'var(--radius-full)', padding: '2px' }}>
              <button
                onClick={() => setViewMode('cards')}
                className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
                style={{
                  background: viewMode === 'cards' ? '#5E3BDB' : 'transparent',
                  color: viewMode === 'cards' ? '#FFFFFF' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: 'var(--radius-full)',
                  padding: '3px 8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title="Stitch Card View"
              >
                <LayoutGrid size={13} />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                style={{
                  background: viewMode === 'table' ? '#5E3BDB' : 'transparent',
                  color: viewMode === 'table' ? '#FFFFFF' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: 'var(--radius-full)',
                  padding: '3px 8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title="Desktop Audit Table View"
              >
                <Table size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Empty state / dropzone */}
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
            <Upload size={32} color="#5E3BDB" />
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {isDragging ? 'Drop your CSV file here...' : 'Upload your holdings CSV or drag & drop here'}
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '400px' }}>
              Supports standard CSV columns: <code>ticker</code>, <code>quantity</code>, <code>buy_price</code>.
            </p>
            <button
              type="button"
              className="action-pill-btn primary"
              style={{ marginTop: '8px', width: 'fit-content' }}
              onClick={(e) => {
                e.stopPropagation();
                onLoadSample();
              }}
            >
              <Sparkles size={13} />
              Load Instant Sample Portfolio
            </button>
          </div>
        )}

        {/* A. Stitch Card View (Matching Image 3) */}
        {viewMode === 'cards' && data.holdings && data.holdings.length > 0 && (
          <div className="stitch-holdings-list">
            {data.holdings.map((h, i) => {
              const isDirect = h.exposure_status === 'DIRECT_HIGH_RISK';
              const isRipple = h.exposure_status === 'RIPPLE_CONTAGION';
              const isNewlyExposed = isStressed && stressResult?.newly_exposed_tickers?.some((t) => t.ticker === h.ticker);
              const { icon, colorClass } = getHoldingSectorIcon(h.sector, h.ticker);

              return (
                <div key={i} className={`holding-card-item ${isNewlyExposed ? 'row-stress-impacted' : ''}`}>
                  <div className="holding-left">
                    <div className={`holding-icon-box ${colorClass}`}>
                      {icon}
                    </div>
                    <div className="holding-meta">
                      <span className="holding-ticker">{h.ticker}</span>
                      <span className="holding-name">{h.company_name}</span>
                    </div>
                  </div>

                  <div className="holding-right">
                    <span className="holding-price">
                      ₹{showBalance ? h.current_value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '••••••'}
                    </span>
                    <div>
                      {isDirect ? (
                        <span className="pastel-badge high">
                          <TrendingDown size={11} />
                          {h.pnl_pct}% High Risk
                        </span>
                      ) : isRipple ? (
                        <span className="pastel-badge moderate">
                          <AlertTriangle size={11} />
                          Moderate Risk
                        </span>
                      ) : (
                        <span className="pastel-badge safe">
                          <ShieldCheck size={11} />
                          +{Math.abs(h.pnl_pct || 1.4)}% Safe
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* B. Detailed Desktop Audit Table */}
        {viewMode === 'table' && data.holdings && data.holdings.length > 0 && (
          <div className="card-elevated" style={{ padding: 'var(--space-md)' }}>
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
                    <th>Defense Status</th>
                    <th>At-Risk Capital (₹)</th>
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
                          <strong style={{ color: '#5E3BDB' }}>{h.ticker}</strong>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 600 }}>{h.company_name}</span>
                            <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{h.sector}</span>
                          </div>
                        </td>
                        <td>{h.quantity}</td>
                        <td>₹{h.buy_price.toLocaleString()}</td>
                        <td style={{ fontWeight: 600 }}>₹{h.current_price.toLocaleString()}</td>
                        <td>₹{h.invested_amount.toLocaleString()}</td>
                        <td style={{ fontWeight: 600 }}>₹{h.current_value.toLocaleString()}</td>
                        <td style={{ color: h.pnl >= 0 ? '#15803D' : '#DC2626', fontWeight: 600 }}>
                          {h.pnl >= 0 ? `+₹${h.pnl.toLocaleString()}` : `-₹${Math.abs(h.pnl).toLocaleString()}`} ({h.pnl_pct}%)
                        </td>
                        <td>
                          {isDirect && <span className="pastel-badge high">Direct Shock</span>}
                          {isRipple && <span className="pastel-badge moderate">Ripple Contagion</span>}
                          {!isDirect && !isRipple && <span className="pastel-badge safe">Safe / Resilient</span>}
                        </td>
                        <td style={{ fontWeight: 700, color: h.at_risk_capital > 0 ? '#DC2626' : '#15803D' }}>
                          {h.at_risk_capital > 0 ? `₹${h.at_risk_capital.toLocaleString()}` : '₹0'}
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

      {/* ==================================================================== */}
      {/* 8. Light-Themed Visual Analytics: Capital Donut & Sector Exposure */}
      {/* ==================================================================== */}
      {data.holdings && data.holdings.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-md)' }}>
          {/* Chart 1: Donut Chart */}
          <div className="card-elevated" style={{ padding: 'var(--space-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <PieIcon size={15} color="#5E3BDB" />
                Capital Exposure Breakdown
              </span>
              <span style={{ fontSize: '11px', color: isStressed ? '#D97706' : 'var(--text-muted)' }}>
                {isStressed ? '⚡ Under Macro Shock' : 'Direct vs. Ripple vs. Safe'}
              </span>
            </div>
            <div style={{ height: '200px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`₹${val.toLocaleString()}`, 'Capital']}
                    contentStyle={{ background: '#FFFFFF', borderColor: '#E9EDFF', borderRadius: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.06)', fontSize: '11.5px', color: '#141B2B' }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val) => <span style={{ color: '#484555', fontSize: '11px', fontWeight: 600 }}>{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Sector Risk Bar Chart */}
          <div className="card-elevated" style={{ padding: 'var(--space-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BarChart3 size={15} color="#5E3BDB" />
                Sector Capital Exposure (₹)
              </span>
              <span style={{ fontSize: '11px', color: isStressed ? '#D97706' : 'var(--text-muted)' }}>
                {isStressed ? '⚡ Shock Contagion' : 'Cross-Sector Vulnerability'}
              </span>
            </div>
            <div style={{ height: '200px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectorBarData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="sector" stroke="#94A3B8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={10} tickFormatter={(val) => `₹${val / 1000}k`} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`₹${val.toLocaleString()}`]}
                    contentStyle={{ background: '#FFFFFF', borderColor: '#E9EDFF', borderRadius: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.06)', fontSize: '11.5px', color: '#141B2B' }}
                  />
                  <Legend
                    verticalAlign="top"
                    iconType="rect"
                    formatter={(val) => (
                      <span style={{ color: '#484555', fontSize: '11px', fontWeight: 600 }}>
                        {val === 'invested' ? 'Total Invested' : isStressed ? 'Stressed At-Risk' : 'At Risk Capital'}
                      </span>
                    )}
                  />
                  <Bar dataKey="invested" fill="#5E3BDB" radius={[4, 4, 0, 0]} name="invested" />
                  <Bar dataKey="at_risk" fill="#EF4444" radius={[4, 4, 0, 0]} name="at_risk" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Gemini AI Institutional Portfolio Defense Box */}
      {data.executive_hedging_advice && (
        <div style={{
          background: '#F5F3FF',
          border: '1px solid #DDD6FE',
          borderRadius: 'var(--radius-md)',
          padding: '14px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#5E3BDB', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              <Sparkles size={14} />
              {isStressed ? 'Chief Risk Officer: Macro Shock Defense & Hedging Directive' : 'Chief Risk Officer: Portfolio Defense & Hedging Protocol'}
            </span>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#5E3BDB', background: '#EDE9FE', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>
              {isStressed ? 'Active Shock Hedging' : 'Tailored to Your Capital'}
            </span>
          </div>
          <p style={{ fontSize: '12.5px', lineHeight: 1.55, color: '#334155', margin: 0 }}>
            {data.executive_hedging_advice}
          </p>
        </div>
      )}

      {/* 5-Part AI Portfolio Defence Analysis View */}
      {showAiAnalysis && (
        <FivePartAnalysisView
          report={aiReport}
          isLoading={isAiReportLoading}
          onRegenerate={fetchAiReport}
          userId={currentUser?.user_id || 'default_user'}
        />
      )}

      {/* Chat With Your Portfolio (Conversational RAG) */}
      {showRagChat && (
        <PortfolioRagChat
          userId={currentUser?.user_id || 'default_user'}
          holdingsCount={baselineData.holdings?.length || 0}
        />
      )}

      {/* CSV Preview & Inline Editor Modal */}
      <CsvPreviewEditorModal
        isOpen={showCsvPreview}
        onClose={() => setShowCsvPreview(false)}
        initialHoldings={previewHoldings}
        filename={previewFilename}
        userId={currentUser?.user_id || 'default_user'}
        onSaveSuccess={(newData) => {
          onRefresh();
          setUploadStatus('Holdings updated & indexed in Supabase!');
          setTimeout(() => setUploadStatus(null), 3500);
          fetchAiReport();
        }}
      />

      {/* Institutional CRO Risk Report Modal (Print / PDF) */}
      <ExecutiveRiskReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        data={data}
        isStressed={isStressed}
        stressResult={stressResult}
      />
    </div>
  );
}

