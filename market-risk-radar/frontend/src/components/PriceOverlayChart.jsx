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
  SlidersHorizontal,
  RefreshCw,
  Clock,
  Activity,
  Layers
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

const POPULAR_TICKERS = [
  { ticker: 'INDIGO.NS', label: 'INDIGO.NS (InterGlobe Aviation)' },
  { ticker: 'TCS.NS', label: 'TCS.NS (Tata Consultancy)' },
  { ticker: 'RELIANCE.NS', label: 'RELIANCE.NS (Reliance Industries)' },
  { ticker: 'HDFCBANK.NS', label: 'HDFCBANK.NS (HDFC Bank)' },
  { ticker: 'TATAMOTORS.NS', label: 'TATAMOTORS.NS (Tata Motors)' },
  { ticker: 'INFY.NS', label: 'INFY.NS (Infosys Ltd)' },
  { ticker: 'ONGC.NS', label: 'ONGC.NS (Oil & Natural Gas)' },
  { ticker: 'MARUTI.NS', label: 'MARUTI.NS (Maruti Suzuki)' },
  { ticker: 'SBIN.NS', label: 'SBIN.NS (State Bank of India)' },
  { ticker: '^NSEI', label: 'NIFTY 50 (^NSEI Benchmark)' },
  { ticker: '^BSESN', label: 'SENSEX (^BSESN Benchmark)' }
];

const TIMEFRAMES = [
  { id: '1D', label: '1D', desc: 'Intraday 5m' },
  { id: '1W', label: '1W', desc: 'Intraday 15m' },
  { id: '1M', label: '1M', desc: 'Daily 1mo' },
  { id: '3M', label: '3M', desc: 'Daily 3mo' },
  { id: '1Y', label: '1Y', desc: 'Daily 1yr' },
  { id: 'ALL', label: 'ALL', desc: 'Weekly 2yr' }
];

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
    ticker: 'TATAMOTORS.NS',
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
  const [stockQuote, setStockQuote] = useState(null);
  const [isIntraday, setIsIntraday] = useState(false);
  const [dataSource, setDataSource] = useState('');
  const [dataMode, setDataMode] = useState('Delayed 15-min');
  const [xgbForecast, setXgbForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [countdown, setCountdown] = useState(45);

  const fetchStockData = async (showLoadingState = true) => {
    if (showLoadingState) setLoading(true);
    setIsRefreshing(true);

    try {
      const res = await fetch(`${API_BASE}/api/price/${selectedTicker}?timeframe=${activeTimeframe}`);
      const text = await res.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch (parseErr) {
        console.warn('Stock price response was not JSON:', text.slice(0, 100));
        return;
      }
      if (data) {
        setPriceData(data.data || []);
        setStockQuote(data.quote || null);
        setIsIntraday(!!data.is_intraday);
        setDataSource(data.source || 'Yahoo Finance');
        setDataMode(data.data_mode || 'Delayed 15-min');
        setXgbForecast(data.xgb_forecast || null);
      }
    } catch (err) {
      console.error('Error fetching stock price data from Yahoo Finance:', err);
    } finally {
      if (showLoadingState) setLoading(false);
      setIsRefreshing(false);
      setCountdown(45);
    }
  };

  // Fetch when ticker or timeframe changes
  useEffect(() => {
    fetchStockData(true);
  }, [selectedTicker, activeTimeframe]);

  // Auto-refresh countdown every second, poll every 45s
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchStockData(false);
          return 45;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [selectedTicker, activeTimeframe]);

  // Compute price domain
  const closes = priceData.map((d) => d.close);
  const minPrice = closes.length ? Math.floor(Math.min(...closes) * 0.98) : 0;
  const maxPrice = closes.length ? Math.ceil(Math.max(...closes) * 1.02) : 100;
  
  // Use latest live quote if available, otherwise fallback to last point
  const latestPrice = stockQuote?.last_price || (closes.length ? closes[closes.length - 1] : 4385.50);
  const prevPrice = stockQuote?.previous_close || (closes.length ? closes[0] : latestPrice);
  const priceChange = stockQuote?.change !== undefined ? stockQuote.change : (latestPrice - prevPrice);
  const priceChangePercent = stockQuote?.percent_change !== undefined ? stockQuote.percent_change : (prevPrice ? ((priceChange / prevPrice) * 100).toFixed(2) : 0);

  // Custom Dot for News Event Overlay
  const renderCustomDot = (props) => {
    const { cx, cy, payload } = props;
    if (!payload.news_events || payload.news_events.length === 0) {
      return null;
    }

    const hasNegative = payload.news_events.some((e) => e.sentiment === 'Negative');
    const color = hasNegative ? '#EF4444' : '#10B981';

    return (
      <g key={`event-dot-${payload.date}-${payload.time || ''}`}>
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
          padding: '10px 14px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)',
          fontSize: '11px',
          color: '#141B2B',
          minWidth: '160px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#64748B', marginBottom: '6px', borderBottom: '1px solid #F1F5F9', paddingBottom: '4px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <Calendar size={11} />
              {data.label || data.date}
            </span>
            {data.time && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px' }}>{data.time}</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontWeight: 800, fontSize: '12.5px' }}>
            <span>Price:</span>
            <span style={{ color: '#5E3BDB' }}>₹{Number(data.close).toLocaleString()}</span>
          </div>

          {/* OHLC Mini Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginTop: '6px', fontSize: '10px', color: '#64748B' }}>
            <div>O: <strong style={{ color: '#1E293B' }}>₹{data.open}</strong></div>
            <div>H: <strong style={{ color: '#15803D' }}>₹{data.high}</strong></div>
            <div>L: <strong style={{ color: '#DC2626' }}>₹{data.low}</strong></div>
            <div>Vol: <strong style={{ color: '#1E293B' }}>{data.volume ? Number(data.volume).toLocaleString() : 'N/A'}</strong></div>
          </div>

          {events.length > 0 && (
            <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px dashed #E2E8F0', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#0369A1', textTransform: 'uppercase' }}>
                News Catalyst Overlay ({events.length}):
              </span>
              {events.map((ev, i) => (
                <div key={i} style={{ fontSize: '10.5px', color: ev.sentiment === 'Negative' ? '#DC2626' : '#15803D', lineHeight: 1.3 }}>
                  <strong>[{ev.sentiment}] {ev.is_ripple ? '(Ripple) ' : ''}</strong>
                  {ev.headline?.slice(0, 65)}...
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
    if (ticker.includes('INDIGO') || ticker.includes('SPICEJET')) return 'Aviation';
    if (ticker.includes('TCS') || ticker.includes('INFY')) return 'IT Services';
    if (ticker.includes('RELIANCE') || ticker.includes('ONGC')) return 'Energy & Retail';
    if (ticker.includes('HDFC') || ticker.includes('SBI') || ticker.includes('ICICI')) return 'Banking & Finance';
    if (ticker.startsWith('^')) return 'Benchmark Index';
    return 'Automotive';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* ==================================================================== */}
      {/* 1. Stitch Screen 1: Stock Activity Main Card with OHLCV & Intraday */}
      {/* ==================================================================== */}
      <div className="stock-activity-card">
        {/* Top Ticker & Dropdown Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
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
            <span style={{
              fontSize: '10px',
              fontWeight: 700,
              background: '#F1F5F9',
              color: '#64748B',
              padding: '2px 6px',
              borderRadius: '4px'
            }}>
              {dataMode}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Auto-refresh indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--text-muted)' }} title="Next automatic market price poll">
              <Clock size={11} />
              <span>{countdown}s</span>
            </div>

            <button
              onClick={() => fetchStockData(false)}
              disabled={isRefreshing}
              style={{ background: '#F1F3FF', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              title="Refresh price and intraday series"
              aria-label="Refresh stock quote"
            >
              <RefreshCw size={12} color="#5E3BDB" className={isRefreshing ? 'animate-spin' : ''} />
            </button>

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
                <option key={t.ticker} value={t.ticker}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Big Price & Trend Row */}
        <div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
            ₹{Number(latestPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {isIntraday ? 'Intraday (Yahoo Finance)' : 'vs Prev Close'}
            </span>
          </div>
        </div>

        {/* OHLCV & 52-Week Range Stat Strip */}
        {stockQuote && (
          <div className="stock-ohlcv-strip">
            <div className="ohlcv-item">
              <span className="ohlcv-lbl">Open</span>
              <span className="ohlcv-val">₹{Number(stockQuote.open || 0).toLocaleString()}</span>
            </div>
            <div className="ohlcv-item">
              <span className="ohlcv-lbl">High</span>
              <span className="ohlcv-val color-green">₹{Number(stockQuote.day_high || 0).toLocaleString()}</span>
            </div>
            <div className="ohlcv-item">
              <span className="ohlcv-lbl">Low</span>
              <span className="ohlcv-val color-red">₹{Number(stockQuote.day_low || 0).toLocaleString()}</span>
            </div>
            <div className="ohlcv-item">
              <span className="ohlcv-lbl">Volume</span>
              <span className="ohlcv-val">{Number(stockQuote.volume || 0).toLocaleString()}</span>
            </div>
            <div className="ohlcv-item">
              <span className="ohlcv-lbl">52W High</span>
              <span className="ohlcv-val">₹{Number(stockQuote.year_high || 0).toLocaleString()}</span>
            </div>
            <div className="ohlcv-item">
              <span className="ohlcv-lbl">52W Low</span>
              <span className="ohlcv-val">₹{Number(stockQuote.year_low || 0).toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* Sage Green Wave Chart from Stitch Image 1 */}
        {loading ? (
          <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <RefreshCw size={18} className="animate-spin" style={{ marginRight: 8 }} />
            Loading {activeTimeframe} market series from Yahoo Finance...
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
                  dataKey={isIntraday ? "label" : "date"}
                  stroke="#94A3B8"
                  fontSize={10}
                  tickFormatter={(str) => (isIntraday ? str : str?.slice(5))}
                  tickLine={false}
                  interval="preserveStartEnd"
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
              key={tf.id}
              className={`timeframe-btn ${activeTimeframe === tf.id ? 'active' : ''}`}
              onClick={() => setActiveTimeframe(tf.id)}
              title={tf.desc}
            >
              {tf.label}
            </button>
          ))}
        </div>

        {/* Data Source & Risk Surveillance Disclosure Banner */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', fontSize: '10.5px', color: '#64748B', paddingTop: '4px', borderTop: '1px solid #F1F5F9' }}>
          <span>
            <strong>Source:</strong> {dataSource} &bull; Indian Markets (NSE/BSE) &bull; Delayed by ~15 mins
          </span>
          <span style={{ fontStyle: 'italic' }}>
            Risk surveillance and monitoring only; no order placement or trading execution.
          </span>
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
