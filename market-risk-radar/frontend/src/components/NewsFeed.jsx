import React, { useState, useMemo } from 'react';
import {
  Bell,
  Radio,
  Flame,
  Building2,
  TrendingDown,
  TrendingUp,
  Cpu,
  Plane,
  Fuel,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  LineChart,
  Users,
  Sparkles,
  Info
} from 'lucide-react';

const RIPPLE_CANDIDATES = [
  {
    ticker: 'INDIGO.NS',
    sector: 'Aviation',
    icon: <Plane size={16} />,
    colorClass: 'blue',
    riskLabel: '8/10 High Risk',
    change: '-3.42%',
    isNegative: true
  },
  {
    ticker: 'ONGC.NS',
    sector: 'Upstream Energy',
    icon: <Fuel size={16} />,
    colorClass: 'emerald',
    riskLabel: 'Beneficiary +4.1%',
    change: 'Net Realization ↑',
    isNegative: false
  },
  {
    ticker: 'TCS.NS',
    sector: 'IT Exports',
    icon: <Cpu size={16} />,
    colorClass: 'blue',
    riskLabel: 'Neutral 2/10',
    change: 'FX Buffering',
    isNegative: false
  }
];

export default function NewsFeed({ newsList = [] }) {
  const [activeSubnav, setActiveSubnav] = useState('watchlist'); // 'watchlist' or 'live'
  const [expandedTavilyId, setExpandedTavilyId] = useState(null);
  const [watchedTickers, setWatchedTickers] = useState(['INDIGO.NS', 'TCS.NS', 'RELIANCE.NS']);

  // Filter based on active subnav pill
  const displayedNews = useMemo(() => {
    if (activeSubnav === 'watchlist') {
      return newsList.filter((n) => {
        const hasDirect = (n.direct_tickers || []).some((t) => watchedTickers.includes(t));
        const isHigh = n.risk_score >= 6.0;
        return hasDirect || isHigh;
      });
    }
    return newsList;
  }, [newsList, activeSubnav, watchedTickers]);

  const handleToggleWatch = (ticker) => {
    if (watchedTickers.includes(ticker)) {
      setWatchedTickers(watchedTickers.filter((t) => t !== ticker));
    } else {
      setWatchedTickers([...watchedTickers, ticker]);
    }
  };

  const formatRelativeTime = (ts) => {
    if (!ts) return '14m ago';
    try {
      const now = new Date();
      const past = new Date(ts);
      const diffMin = Math.round((now - past) / (1000 * 60));
      if (diffMin <= 1) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHour = Math.round(diffMin / 60);
      if (diffHour < 24) return `${diffHour}h ago`;
      return `${Math.round(diffHour / 24)}d ago`;
    } catch {
      return '14m ago';
    }
  };

  // Determine card style based on category / sentiment
  const getCardStyle = (item, idx) => {
    const cat = (item.risk_category || '').toLowerCase();
    const sentiment = (item.sentiment || '').toLowerCase();

    if (cat.includes('supply') || cat.includes('macro') || cat.includes('cost') || idx % 2 === 0) {
      return {
        cardClass: 'deep-dive-card macro-cream',
        categoryIcon: <Flame size={14} color="#D97706" />,
        categoryLabel: 'MACRO SHOCK FACTOR'
      };
    }
    if (cat.includes('regulat') || cat.includes('legal') || sentiment === 'negative') {
      return {
        cardClass: 'deep-dive-card banking-rose',
        categoryIcon: <Building2 size={14} color="#DC2626" />,
        categoryLabel: item.risk_category?.toUpperCase() || 'BANKING REGULATION'
      };
    }
    return {
      cardClass: 'deep-dive-card neutral-light',
      categoryIcon: <Sparkles size={14} color="#5E3BDB" />,
      categoryLabel: item.risk_category?.toUpperCase() || 'MARKET CATALYST'
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* ==================================================================== */}
      {/* 1. Stitch Screen 2: Risk Timeline Header Wrap & Subnav */}
      {/* ==================================================================== */}
      <div className="timeline-header-wrap">
        <span className="timeline-super-label">MARKETPULSE RADAR</span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 className="timeline-main-title">Risk Timeline</h1>
          <button
            className="alert-bell-btn"
            style={{ width: '36px', height: '36px', background: '#F1F3FF' }}
            title="Watchlist Alerts"
          >
            <Bell size={17} color="#5E3BDB" />
            <span className="alert-badge">2</span>
          </button>
        </div>

        {/* Subnav Pill Switcher */}
        <div className="timeline-subnav">
          <button
            className={`timeline-subnav-btn ${activeSubnav === 'watchlist' ? 'active' : ''}`}
            onClick={() => setActiveSubnav('watchlist')}
          >
            <Bell size={13} />
            Watchlist Alerts
          </button>
          <button
            className={`timeline-subnav-btn ${activeSubnav === 'live' ? 'active' : ''}`}
            onClick={() => setActiveSubnav('live')}
          >
            <Radio size={13} />
            Live Finance Feed
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. Stitch Screen 2: Second-Order Ripple Candidates Grid */}
      {/* ==================================================================== */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.6px', color: '#5E3BDB', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#5E3BDB' }}></span>
            Second-Order Ripple Candidates
          </span>
          <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#5E3BDB', background: '#E9EDFF', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>
            NSE Realtime
          </span>
        </div>

        <div className="ripple-candidates-grid">
          {RIPPLE_CANDIDATES.map((cand, idx) => {
            const isWatching = watchedTickers.includes(cand.ticker);

            return (
              <div key={idx} className="candidate-item-card">
                <div className="candidate-item-left">
                  <div className={`candidate-icon-box holding-icon-box ${cand.colorClass}`}>
                    {cand.icon}
                  </div>
                  <div className="candidate-meta">
                    <div className="candidate-title-row">
                      <span className="candidate-ticker">{cand.ticker}</span>
                      <span className="candidate-sector">{cand.sector}</span>
                    </div>
                    <div className="candidate-sub-row">
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: cand.isNegative ? '#DC2626' : '#15803D'
                      }}>
                        {cand.isNegative ? '▲' : '●'} {cand.riskLabel}
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {cand.change}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  className={`candidate-watch-btn ${isWatching ? 'active' : ''}`}
                  onClick={() => handleToggleWatch(cand.ticker)}
                  style={{
                    background: isWatching ? '#5E3BDB' : '#F1F3FF',
                    color: isWatching ? '#FFFFFF' : '#5E3BDB'
                  }}
                >
                  {isWatching ? '✓ Watching' : '+ Watch'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. Stitch Screen 2: Explainable Risk Deep-Dives */}
      {/* ==================================================================== */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
          <span style={{ fontSize: '11.5px', fontWeight: 800, letterSpacing: '0.6px', color: '#5E3BDB', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', border: '2px solid #5E3BDB' }}></span>
            Explainable Risk Deep-Dives
          </span>
          <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 600 }}>
            Synthesized via AI
          </span>
        </div>

        {displayedNews.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', background: '#FFFFFF', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
            <Info size={24} style={{ margin: '0 auto 8px auto', opacity: 0.5 }} />
            <p style={{ fontSize: '13px', fontWeight: 600 }}>No risk deep-dives match this feed.</p>
            <button
              onClick={() => setActiveSubnav('live')}
              style={{ marginTop: '8px', background: '#5E3BDB', color: '#FFFFFF', border: 'none', borderRadius: 'var(--radius-full)', padding: '5px 14px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
            >
              Switch to Live Finance Feed
            </button>
          </div>
        ) : (
          displayedNews.map((item, idx) => {
            const { cardClass, categoryIcon, categoryLabel } = getCardStyle(item, idx);
            const tavily = item.tavily_market_intelligence;
            const hasTavily = tavily && tavily.status === 'success' && tavily.results && tavily.results.length > 0;
            const isTavilyExpanded = expandedTavilyId === (item.id || idx);

            // Tickers list for hashtags
            const allTickers = [
              ...(item.direct_tickers || []),
              ...(item.indirect_ripple_tickers || [])
            ];
            const displayTags = allTickers.length > 0 ? allTickers : ['#MARKET', '#SYSTEMIC'];

            return (
              <div key={item.id || idx} className={cardClass}>
                {/* Top Row: Category & Timestamp */}
                <div className="deep-dive-top">
                  <span className="deep-dive-category" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {categoryIcon}
                    {categoryLabel}
                  </span>
                  <span className="deep-dive-time">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </div>

                {/* Main Headline */}
                <h3 className="deep-dive-headline">
                  {item.headline}
                </h3>

                {/* Embedded White Box: Why It Matters */}
                {item.why_it_matters && (
                  <div className="why-it-matters-box">
                    <span className="why-header">
                      📈 Why It Matters
                    </span>
                    <p className="why-text">
                      {item.why_it_matters}
                    </p>
                  </div>
                )}

                {/* Hashtag Tickers & Tavily Source Action */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {displayTags.map((t, tIdx) => (
                      <span
                        key={tIdx}
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#484555',
                          background: 'rgba(255, 255, 255, 0.7)',
                          padding: '3px 8px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid rgba(0, 0, 0, 0.06)'
                        }}
                      >
                        #{t.replace('.NS', '')}
                      </span>
                    ))}
                  </div>

                  {/* View Tavily Sources Button */}
                  <button
                    className="tavily-source-btn"
                    onClick={() => setExpandedTavilyId(isTavilyExpanded ? null : (item.id || idx))}
                  >
                    View Tavily Sources
                    <ExternalLink size={12} />
                  </button>
                </div>

                {/* Expandable Tavily Source Articles Drawer */}
                {isTavilyExpanded && hasTavily && (
                  <div style={{
                    marginTop: '8px',
                    padding: '12px',
                    background: '#FFFFFF',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid rgba(59, 130, 246, 0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700, color: '#2563EB' }}>
                      <span>Live Tavily Search Results</span>
                      <span>Topic: Finance</span>
                    </div>
                    {tavily.results.map((art, aIdx) => (
                      <a
                        key={aIdx}
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          textDecoration: 'none',
                          color: '#1E293B',
                          padding: '6px 8px',
                          borderRadius: '4px',
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          fontSize: '11.5px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px'
                        }}
                      >
                        <span style={{ fontWeight: 700, color: '#1D4ED8' }}>{art.title}</span>
                        {art.content && (
                          <span style={{ fontSize: '11px', color: '#64748B', lineHeight: 1.35 }}>
                            {art.content.slice(0, 140)}...
                          </span>
                        )}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ==================================================================== */}
      {/* 4. Stitch Screen 2: Discuss with Risk Council Card */}
      {/* ==================================================================== */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Avatar stack */}
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=64&h=64&q=80"
              alt="PM 1"
              style={{ width: '28px', height: '28px', borderRadius: '50%', border: '2px solid #FFFFFF', objectFit: 'cover' }}
            />
            <img
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=64&h=64&q=80"
              alt="PM 2"
              style={{ width: '28px', height: '28px', borderRadius: '50%', border: '2px solid #FFFFFF', marginLeft: '-10px', objectFit: 'cover' }}
            />
            <span style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: '#E9EDFF',
              color: '#5E3BDB',
              fontSize: '10px',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: '-10px',
              border: '2px solid #FFFFFF'
            }}>
              +48
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Discuss with Risk Council
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              1,240 portfolio managers debating impact
            </span>
          </div>
        </div>

        <button
          style={{
            background: '#5E3BDB',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            padding: '7px 16px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(94, 59, 219, 0.25)'
          }}
          onClick={() => alert('Opening Institutional Risk Council discussion room...')}
        >
          Join Room
        </button>
      </div>
    </div>
  );
}

