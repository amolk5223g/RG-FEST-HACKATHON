import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  AlertCircle,
  LineChart,
  Zap,
  ChevronRight,
  ShieldCheck,
  Users,
  Search,
  SlidersHorizontal
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

const POPULAR_TICKERS = [
  'INDIGO.NS',
  'TCS.NS',
  'RELIANCE.NS',
  'HDFCBANK.NS',
  'TATAMOTORS.NS',
  'INFY.NS',
  'ONGC.NS',
  'MARUTI.NS',
  'SBIN.NS'
];

const TIMEFRAMES = ['1D', '1W', '1M', '3M', '1Y', 'ALL'];

const RIPPLE_BENTO_STOCKS = [
  {
    ticker: 'TCS.NS',
    tag: 'Direct Ripple',
    change: '+1.4%',
    isPositive: true,
    code: 'TC',
    color: 'purple',
    note: 'Your friends invested in this company'
  },
  {
    ticker: 'RELIANCE.NS',
    tag: '2nd-Order Ripple',
    change: '+2.03%',
    isPositive: true,
    code: 'RL',
    color: 'blue',
    note: '15% portfolio allocation match'
  },
  {
    ticker: 'HDFCBANK.NS',
    tag: 'Liquidity Risk',
    change: '+0.8%',
    isPositive: true,
    code: 'HB',
    color: 'blue',
    note: 'HEDGED: Direct debt exposure in your vault',
    isHedged: true
  },
  {
    ticker: 'TATAMOTORS',
    tag: 'Supply Ripple',
    change: '+3.2%',
    isPositive: true,
    code: 'TM',
    color: 'emerald',
    note: 'Fleet expansion contract signed'
  }
];

export default function PriceOverlayChart({ initialTicker = 'INDIGO.NS' }) {
  const [selectedTicker, setSelectedTicker] = useState(initialTicker);
  const [activeTimeframe, setActiveTimeframe] = useState('1M');
  const [priceData, setPriceData] = useState([]);
  const [dataSource, setDataSource] = useState('');
  const [xgbForecast, setXgbForecast] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    fetch(`${API_BASE}/api/price/${selectedTicker}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        setPriceData(data.data || []);
        setDataSource(data.source || 'Yahoo Finance');
        setXgbForecast(data.xgb_forecast || null);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching price data:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedTicker]);

  // Compute price domain
  const closes = priceData.map((d) => d.close);
  const minPrice = closes.length ? Math.floor(Math.min(...closes) * 0.98) : 0;
  const maxPrice = closes.length ? Math.ceil(Math.max(...closes) * 1.02) : 100;
  const latestPrice = closes.length ? closes[closes.length - 1] : 4385.50;
  const firstPrice = closes.length ? closes[0] : 4298.30;
  const priceChange = latestPrice - firstPrice;
  const priceChangePercent = firstPrice ? ((priceChange / firstPrice) * 100).toFixed(2) : 2.03;

  // Custom Dot for News Event Overlay
  const renderCustomDot = (props) => {
    const { cx, cy, payload } = props;
    if (!payload.news_events || payload.news_events.length === 0) {
      return null;
    }

    const hasNegative = payload.news_events.some((e) => e.sentiment === 'Negative');
    const color = hasNegative ? '#EF4444' : '#10B981';

    return (
      <g key={`event-dot-${payload.date}`}>
        <circle cx={cx} cy={cy} r={7} fill={color} opacity={0.25} />
        <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />
      </g>
    );
  };

  // Custom Light Recharts Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const events = data.news_events || [];

      return (
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #E9EDFF',
          borderRadius: '8px',
          padding: '8px 12px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)',
          fontSize: '11px',
          color: '#141B2B'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#64748B', marginBottom: '4px' }}>
            <Calendar size={11} />
            {data.date}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontWeight: 800 }}>
            <span>Price:</span>
            <span style={{ color: '#5E3BDB' }}>₹{data.close?.toLocaleString()}</span>
          </div>

          {events.length > 0 && (
            <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #F1F5F9', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#0369A1', textTransform: 'uppercase' }}>
                News Signal Overlay ({events.length}):
              </span>
              {events.map((ev, i) => (
                <div key={i} style={{ fontSize: '10.5px', color: ev.sentiment === 'Negative' ? '#DC2626' : '#15803D' }}>
                  <strong>[{ev.sentiment}] {ev.is_ripple ? '(Ripple) ' : ''}</strong>
                  {ev.headline?.slice(0, 60)}...
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  const getSectorBadge = (ticker) => {
    if (ticker.includes('INDIGO')) return 'Aviation';
    if (ticker.includes('TCS') || ticker.includes('INFY')) return 'IT Services';
    if (ticker.includes('RELIANCE') || ticker.includes('ONGC')) return 'Energy & Retail';
    if (ticker.includes('HDFC') || ticker.includes('SBI')) return 'Banking & Finance';
    return 'Automotive';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* ==================================================================== */}
      {/* 1. Stitch Screen 1: Stock Activity Main Card */}
      {/* ==================================================================== */}
      <div className="stock-activity-card">
        {/* Top Ticker & Dropdown Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {selectedTicker}
            </span>
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              background: '#E9EDFF',
              color: '#5E3BDB',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)'
            }}>
              {getSectorBadge(selectedTicker)}
            </span>
          </div>

          <select
            className="ticker-select-control"
            value={selectedTicker}
            onChange={(e) => setSelectedTicker(e.target.value)}
            aria-label="Select Stock Ticker"
            style={{
              background: '#F1F3FF',
              border: '1px solid rgba(94, 59, 219, 0.1)',
              borderRadius: 'var(--radius-sm)',
              padding: '4px 10px',
              fontSize: '12px',
              fontWeight: 700,
              color: '#5E3BDB',
              cursor: 'pointer'
            }}
          >
            {POPULAR_TICKERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Big Price & Trend Row */}
        <div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
            ₹{latestPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '12px',
              fontWeight: 700,
              color: priceChange >= 0 ? '#15803D' : '#DC2626'
            }}>
              {priceChange >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {priceChange >= 0 ? `+${priceChangePercent}%` : `${priceChangePercent}%`}
              {' '}({priceChange >= 0 ? `+₹${Math.abs(priceChange).toFixed(2)}` : `-₹${Math.abs(priceChange).toFixed(2)}`})
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Today</span>
          </div>
        </div>

        {/* Sage Green Wave Chart from Image 1 */}
        {loading ? (
          <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            Loading market activity...
          </div>
        ) : (
          <div style={{ width: '100%', height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={priceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="sageWaveGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4B6419" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4B6419" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#94A3B8"
                  fontSize={10}
                  tickFormatter={(str) => str?.slice(5)}
                  tickLine={false}
                />
                <YAxis
                  domain={[minPrice, maxPrice]}
                  stroke="#94A3B8"
                  fontSize={10}
                  tickFormatter={(v) => `₹${v}`}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="natural"
                  dataKey="close"
                  stroke="#4B6419"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#sageWaveGradient)"
                  dot={renderCustomDot}
                  activeDot={{ r: 5, fill: '#4B6419', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Timeframe Switcher (1D, 1W, 1M, 3M, 1Y, ALL) */}
        <div className="timeframe-group">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              className={`timeframe-btn ${activeTimeframe === tf ? 'active' : ''}`}
              onClick={() => setActiveTimeframe(tf)}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. Stitch Screen 1: Sector Tailwind Banner (Pistachio Lime) */}
      {/* ==================================================================== */}
      <div className="sector-tailwind-banner">
        <div className="tailwind-left">
          <div className="tailwind-icon-circle">
            <Zap size={16} />
          </div>
          <div>
            <div className="tailwind-title">Aviation Sector Tailwind</div>
            <div className="tailwind-sub">ATF fuel prices dropped 4.2% overnight</div>
          </div>
        </div>
        <ChevronRight size={18} color="#131F00" />
      </div>

      {/* ==================================================================== */}
      {/* 3. Stitch Screen 1: 2x2 Bento Grid of Ripple Impacted Stocks */}
      {/* ==================================================================== */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
          <div>
            <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Ripple Impacted Stocks
            </span>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Second-order correlation via supply chain
            </div>
          </div>
          <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#5E3BDB', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '2px' }}>
            See All <ChevronRight size={13} />
          </span>
        </div>

        <div className="ripple-bento-grid">
          {RIPPLE_BENTO_STOCKS.map((stk, i) => (
            <div
              key={i}
              className="bento-stock-card"
              onClick={() => setSelectedTicker(stk.ticker)}
              title={`Switch chart to ${stk.ticker}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className={`bento-initial-circle ${stk.color}`} style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: 800,
                  background: stk.color === 'purple' ? '#E9EDFF' : stk.color === 'blue' ? '#BAE6FD' : '#DCFCE7',
                  color: stk.color === 'purple' ? '#5E3BDB' : stk.color === 'blue' ? '#0284C7' : '#15803D'
                }}>
                  {stk.code}
                </span>
                <span style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  background: stk.isPositive ? '#DCFCE7' : '#FEE2E2',
                  color: stk.isPositive ? '#15803D' : '#DC2626',
                  padding: '2px 6px',
                  borderRadius: 'var(--radius-full)'
                }}>
                  {stk.change}
                </span>
              </div>

              <div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {stk.ticker}
                </div>
                <div style={{ fontSize: '10.5px', color: '#5E3BDB', fontWeight: 600 }}>
                  {stk.tag}
                </div>
              </div>

              {/* Sparkline Visual */}
              <div style={{ width: '100%', height: '16px', background: 'linear-gradient(90deg, transparent, rgba(75, 100, 25, 0.15), transparent)', borderRadius: '2px' }} />

              <div style={{ fontSize: '10px', color: stk.isHedged ? '#5E3BDB' : 'var(--text-muted)', fontWeight: stk.isHedged ? 700 : 500 }}>
                {stk.note}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 4. Stitch Screen 1: Trader Sentiment Bar (Sky Blue) */}
      {/* ==================================================================== */}
      <div style={{
        background: '#BAE6FD',
        color: '#001F2A',
        borderRadius: 'var(--radius-md)',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0369A1' }}>
            <Users size={16} />
          </div>
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#001F2A' }}>Trader Sentiment</div>
            <div style={{ fontSize: '11px', color: '#0369A1' }}>84% of your network holds Bullish positions</div>
          </div>
        </div>

        <button
          style={{
            background: '#FFFFFF',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 14px',
            fontSize: '11.5px',
            fontWeight: 700,
            color: '#0369A1',
            cursor: 'pointer',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.05)'
          }}
          onClick={() => alert('Opening Trader Sentiment Discussion room...')}
        >
          Discuss
        </button>
      </div>
    </div>
  );
}

