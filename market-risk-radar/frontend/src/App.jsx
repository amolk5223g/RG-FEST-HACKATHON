import React, { useState, useEffect } from 'react';
import './styles/variables.css';
import './styles/layout.css';
import './styles/cards.css';
import './styles/charts.css';

import Navbar from './components/Navbar';
import MarketIndicesBar from './components/MarketIndicesBar';
import AlertBanner from './components/AlertBanner';
import KPIRow from './components/KPIRow';
import NewsAnalyzer from './components/NewsAnalyzer';
import NewsFeed from './components/NewsFeed';
import PriceOverlayChart from './components/PriceOverlayChart';
import SentimentTrendChart from './components/SentimentTrendChart';
import WatchlistManager from './components/WatchlistManager';
import SectorRippleExplorer from './components/SectorRippleExplorer';
import ModelEvaluationView from './components/ModelEvaluationView';
import PortfolioDefense from './components/PortfolioDefense';
import StockAdvisorChat from './components/StockAdvisorChat';
import MobileBottomNav from './components/MobileBottomNav';
import AuthModal from './components/AuthModal';
import LoginPage from './components/LoginPage';
import { API_BASE } from './apiConfig';

export default function App() {
  const [activeTab, setActiveTab] = useState('portfolio');
  const [newsList, setNewsList] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [activeAlert, setActiveAlert] = useState(null);
  const [unreadAlertCount, setUnreadAlertCount] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [portfolioData, setPortfolioData] = useState(null);
  const [isPortfolioLoading, setIsPortfolioLoading] = useState(false);
  const [latestImpactAnalysis, setLatestImpactAnalysis] = useState(null);

  // Authentication & Biometric State - First page is Login Page unless valid session is stored
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('marketpulse_user');
      const token = localStorage.getItem('marketpulse_token');
      return (saved && token) ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  const handleOpenAuth = (mode = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleAuthSuccess = (user, token) => {
    setCurrentUser(user);
    fetchPortfolio(user.user_id);
  };

  const handleLogout = () => {
    localStorage.removeItem('marketpulse_token');
    localStorage.removeItem('marketpulse_user');
    setCurrentUser(null);
    fetchPortfolio('default_user');
  };

  // Safe JSON fetch helper to avoid unhandled HTML syntax errors on Vercel
  const safeFetchJson = async (url, options = {}) => {
    try {
      const res = await fetch(url, options);
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        console.warn(`Response from ${url} was not JSON (possible HTML route fallback):`, text.slice(0, 100));
        return null;
      }
    } catch (err) {
      console.warn(`Fetch error for ${url}:`, err);
      return null;
    }
  };

  // Load initial data from backend
  const fetchData = async () => {
    try {
      const [newsData, watchData, kpiData] = await Promise.all([
        safeFetchJson(`${API_BASE}/api/news`),
        safeFetchJson(`${API_BASE}/api/watchlist`),
        safeFetchJson(`${API_BASE}/api/kpis`)
      ]);

      if (newsData && newsData.news) setNewsList(newsData.news);
      if (watchData && watchData.watchlist) setWatchlist(watchData.watchlist);
      if (kpiData) setKpis(kpiData);

      // Check if any sample news is an active alert
      const highRisk = (newsData.news || []).find(
        (n) => n.sentiment === 'Negative' && n.risk_score >= 7.0 && (n.direct_tickers || []).some(t => ['TCS.NS', 'RELIANCE.NS', 'INDIGO.NS'].includes(t))
      );
      if (highRisk && !activeAlert) {
        setActiveAlert({
          ticker: highRisk.direct_tickers[0],
          risk_score: highRisk.risk_score,
          threshold: 6.0,
          trigger_type: 'Watchlist Direct Exposure',
          headline: highRisk.headline
        });
        setUnreadAlertCount(1);
      }

      // Fetch Portfolio from Supabase
      fetchPortfolio();
    } catch (err) {
      console.error('Failed to load initial application data:', err);
    }
  };

  // Portfolio Supabase Handlers
  const fetchPortfolio = async (userId = null) => {
    setIsPortfolioLoading(true);
    const uid = userId || currentUser?.user_id || 'default_user';
    try {
      const json = await safeFetchJson(`${API_BASE}/api/portfolio?user_id=${encodeURIComponent(uid)}`);
      if (json && json.status === 'success') {
        setPortfolioData(json.data);
        try {
          localStorage.setItem(`marketpulse_portfolio_${uid}`, JSON.stringify(json.data));
        } catch (e) {}
      }
    } catch (err) {
      console.warn('Failed to load portfolio:', err);
      try {
        const cached = localStorage.getItem(`marketpulse_portfolio_${uid}`);
        if (cached) {
          setPortfolioData(JSON.parse(cached));
        }
      } catch (e) {}
    } finally {
      setIsPortfolioLoading(false);
    }
  };

  const handleLoadSamplePortfolio = async () => {
    setIsPortfolioLoading(true);
    const uid = currentUser?.user_id || 'default_user';
    try {
      const json = await safeFetchJson(`${API_BASE}/api/portfolio/load-sample?user_id=${encodeURIComponent(uid)}`, { method: 'POST' });
      if (json && json.status === 'success') {
        setPortfolioData(json.data);
      }
    } catch (err) {
      console.error('Failed to load sample portfolio:', err);
    } finally {
      setIsPortfolioLoading(false);
    }
  };

  const handleUploadCSV = async (csvText, file = null) => {
    setIsPortfolioLoading(true);
    const uid = currentUser?.user_id || 'default_user';
    try {
      let res;
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        res = await fetch(`${API_BASE}/api/portfolio/upload-csv?user_id=${encodeURIComponent(uid)}`, {
          method: 'POST',
          body: formData
        });
      } else {
        res = await fetch(`${API_BASE}/api/portfolio/upload-text`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csv_content: csvText, user_id: uid })
        });
      }
      const json = await res.json();
      if (json.status === 'success') {
        setPortfolioData(json.data);
      } else {
        throw new Error(json.detail || 'Upload failed');
      }
    } finally {
      setIsPortfolioLoading(false);
    }
  };

  const handleClearPortfolio = async () => {
    if (!window.confirm('Are you sure you want to clear your portfolio holdings from Supabase?')) return;
    setIsPortfolioLoading(true);
    try {
      await fetch(`${API_BASE}/api/portfolio`, { method: 'DELETE' });
      setPortfolioData({
        total_invested: 0,
        total_current_value: 0,
        portfolio_pnl: 0,
        portfolio_pnl_pct: 0,
        risk_exposure_score: 0,
        exposure_tier: 'LOW',
        at_risk_capital: 0,
        safe_capital: 0,
        holdings: []
      });
    } catch (err) {
      console.error('Failed to clear portfolio:', err);
    } finally {
      setIsPortfolioLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle Breaking News Analysis
  const handleAnalyze = async (headline, source = 'Live Terminal Input') => {
    setIsAnalyzing(true);
    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headline, source })
      });

      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch (err) {
        console.error('Non-JSON response from /api/analyze:', text.slice(0, 150));
        return;
      }

      if (json.status === 'success') {
        const analyzedItem = json.data;
        const impact = json.investment_impact || analyzedItem.investment_impact;
        if (impact) {
          setLatestImpactAnalysis(impact);
        }

        // Prepend to news list
        setNewsList((prev) => [analyzedItem, ...prev]);

        // Check if alerts were triggered
        if (json.alerts_triggered && json.alerts && json.alerts.length > 0) {
          const firstAlert = json.alerts[0];
          setActiveAlert(firstAlert);
          setUnreadAlertCount((c) => c + json.alerts.length);
        }

        // Refresh KPIs
        const kpiData = await safeFetchJson(`${API_BASE}/api/kpis`);
        if (kpiData) setKpis(kpiData);

        // Recalculate portfolio risk exposure in real time
        fetchPortfolio();
      }
    } catch (err) {
      console.error('Analysis request failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Watchlist handlers
  const handleUpdateThreshold = async (ticker, newThreshold) => {
    // Optimistic UI update
    setWatchlist((prev) =>
      prev.map((item) => (item.ticker === ticker ? { ...item, threshold: newThreshold } : item))
    );

    try {
      await fetch(`${API_BASE}/api/watchlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker, threshold: newThreshold })
      });
    } catch (err) {
      console.error(`Failed to update threshold for ${ticker}:`, err);
    }
  };

  const handleRemoveTicker = async (ticker) => {
    // Optimistic UI removal
    setWatchlist((prev) => prev.filter((item) => item.ticker !== ticker));

    try {
      await fetch(`${API_BASE}/api/watchlist/${ticker}`, {
        method: 'DELETE'
      });
      // Refresh KPIs
      const kpiRes = await fetch(`${API_BASE}/api/kpis`);
      const kpiData = await kpiRes.json();
      setKpis(kpiData);
    } catch (err) {
      console.error(`Failed to delete ${ticker}:`, err);
    }
  };

  const handleAddTicker = async (ticker, threshold) => {
    try {
      const res = await fetch(`${API_BASE}/api/watchlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker, threshold })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setWatchlist((prev) => {
          const exists = prev.some((w) => w.ticker === ticker);
          if (exists) {
            return prev.map((w) => (w.ticker === ticker ? data.entry : w));
          }
          return [...prev, data.entry];
        });
        // Refresh KPIs
        const kpiRes = await fetch(`${API_BASE}/api/kpis`);
        const kpiData = await kpiRes.json();
        setKpis(kpiData);

        // Recalculate portfolio risk exposure in real time
        fetchPortfolio();
      }
    } catch (err) {
      console.error(`Failed to add ${ticker}:`, err);
    }
  };

  const handleSimulateScenario = (headline) => {
    setActiveTab('terminal');
    handleAnalyze(headline, 'Sector Ripple Scenario');
  };

  // First page is the dedicated 3-Factor Biometric Login Page
  if (!currentUser) {
    return (
      <LoginPage onAuthSuccess={handleAuthSuccess} />
    );
  }

  return (
    <div className="app-root">
      {/* Sticky Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        unreadAlertCount={unreadAlertCount}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        onBellClick={() => {
          if (activeAlert) {
            setActiveTab('terminal');
          }
        }}
      />

      {/* Live Indian Market Indices Bar (Yahoo Finance 15-min Delay) */}
      <MarketIndicesBar />

      {/* Dismissible High-Risk Alert Banner */}
      <AlertBanner
        activeAlert={activeAlert}
        onDismiss={() => {
          setActiveAlert(null);
          setUnreadAlertCount(0);
        }}
      />

      {/* Main Container */}
      <main className="main-content">
        {activeTab === 'terminal' && (
          <>
            {/* Top KPIs Row */}
            <KPIRow kpis={kpis} />

            {/* Breaking News Simulator & Analyzer */}
            <NewsAnalyzer
              onAnalyze={handleAnalyze}
              isAnalyzing={isAnalyzing}
              latestImpact={latestImpactAnalysis}
              onClearImpact={() => setLatestImpactAnalysis(null)}
            />

            {/* Split Workspace: 60% Left Feed / 40% Right Analytics & Watchlist */}
            <div className="split-workspace">
              {/* Left Column: Explainable Risk Signal Feed */}
              <div className="workspace-left">
                <NewsFeed newsList={newsList} />
              </div>

              {/* Right Column: Overlay Price Chart, Sentiment Distribution, Watchlist */}
              <div className="workspace-right">
                <PriceOverlayChart initialTicker="TCS.NS" />
                <SentimentTrendChart newsList={newsList} />
                <WatchlistManager
                  watchlist={watchlist}
                  onUpdateThreshold={handleUpdateThreshold}
                  onRemoveTicker={handleRemoveTicker}
                  onAddTicker={handleAddTicker}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'advisor' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
            <StockAdvisorChat />
          </div>
        )}

        {activeTab === 'portfolio' && (
          <PortfolioDefense
            portfolioData={portfolioData}
            onRefresh={fetchPortfolio}
            onLoadSample={handleLoadSamplePortfolio}
            onUploadCSV={handleUploadCSV}
            onClearPortfolio={handleClearPortfolio}
            isLoading={isPortfolioLoading}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'activity' && (
          <div style={{ maxWidth: '860px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <PriceOverlayChart initialTicker="INDIGO.NS" />
            <SentimentTrendChart newsList={newsList} />
          </div>
        )}

        {activeTab === 'ripple' && (
          <SectorRippleExplorer onSimulateScenario={handleSimulateScenario} />
        )}

        {activeTab === 'eval' && (
          <ModelEvaluationView />
        )}
      </main>

      {/* Floating Mobile Bottom Navigation (Stitch Design) */}
      <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Mandatory 3-Factor Biometric Auth Modal (User ID + Password + Face Recognition) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        initialMode={authModalMode}
      />
    </div>
  );
}
