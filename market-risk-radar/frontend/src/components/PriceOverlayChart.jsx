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
import { TrendingUp, Calendar, AlertCircle, LineChart, Target } from 'lucide-react';

const POPULAR_TICKERS = [
  'TCS.NS',
  'RELIANCE.NS',
  'INDIGO.NS',
  'HDFCBANK.NS',
  'TATAMOTORS.NS',
  'INFY.NS',
  'MARUTI.NS',
  'SPICEJET.BO',
  'SBIN.NS',
  'ONGC.NS',
  'PAYTM'
];

export default function PriceOverlayChart({ initialTicker = 'TCS.NS' }) {
  const [selectedTicker, setSelectedTicker] = useState(initialTicker);
  const [priceData, setPriceData] = useState([]);
  const [dataSource, setDataSource] = useState('');
  const [xgbForecast, setXgbForecast] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    fetch(`http://localhost:8000/api/price/${selectedTicker}`)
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
  const latestPrice = closes.length ? closes[closes.length - 1] : 0;
  const firstPrice = closes.length ? closes[0] : 0;
  const priceChange = latestPrice - firstPrice;
  const priceChangePercent = firstPrice ? ((priceChange / firstPrice) * 100).toFixed(2) : 0;

  // Custom Dot for News Event Overlay
  const renderCustomDot = (props) => {
    const { cx, cy, payload } = props;
    if (!payload.news_events || payload.news_events.length === 0) {
      return null;
    }

    const hasNegative = payload.news_events.some((e) => e.sentiment === 'Negative');
    const color = hasNegative ? 'var(--color-crimson)' : 'var(--color-emerald)';

    return (
      <g key={`event-dot-${payload.date}`}>
        <circle cx={cx} cy={cy} r={7} fill={color} opacity={0.35} />
        <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="#0B0F17" strokeWidth={1.5} />
      </g>
    );
  };

  // Custom Recharts Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const events = data.news_events || [];

      return (
        <div className="custom-recharts-tooltip">
          <div className="tooltip-date">
            <Calendar size={11} style={{ display: 'inline', marginRight: 4 }} />
            {data.date}
          </div>
          <div className="tooltip-price-row">
            <span style={{ color: 'var(--text-muted)' }}>Closing Price:</span>
            <span className="tooltip-price-val">₹{data.close?.toLocaleString()}</span>
          </div>

          {events.length > 0 && (
            <div className="tooltip-news-section">
              <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                News Signal Overlay ({events.length}):
              </span>
              {events.map((ev, i) => (
                <div key={i} className={`tooltip-news-item ${ev.sentiment?.toLowerCase()}`}>
                  <strong>[{ev.sentiment}] {ev.is_ripple ? '(Ripple) ' : ''}</strong>
                  {ev.headline}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="chart-card-wrapper">
      <div className="chart-header-row">
        <div className="chart-title-group">
          <div className="chart-main-title">
            <TrendingUp size={16} color="var(--accent-electric)" />
            <span>30-Day Price + News Overlay</span>
          </div>
          <span className="chart-subtitle">
            Source: {dataSource} &bull; Indian Markets (NSE/BSE)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
              ₹{latestPrice.toLocaleString()}
            </div>
            <div style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              color: priceChange >= 0 ? 'var(--color-emerald)' : 'var(--color-crimson)'
            }}>
              {priceChange >= 0 ? `+${priceChangePercent}%` : `${priceChangePercent}%`}
            </div>
          </div>

          <select
            className="ticker-select-control"
            value={selectedTicker}
            onChange={(e) => setSelectedTicker(e.target.value)}
            aria-label="Select Stock Ticker"
          >
            {POPULAR_TICKERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* XGBoost Quantitative Forecast Strip */}
      {xgbForecast && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          background: 'rgba(6, 182, 212, 0.08)',
          border: '1px solid rgba(6, 182, 212, 0.25)',
          padding: '6px 12px',
          borderRadius: 'var(--radius-sm)',
          fontSize: '11.5px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#22D3EE', fontWeight: 700 }}>
            <LineChart size={13} />
            <span>XGBoost Next-Day ML Target:</span>
            <span style={{ fontFamily: 'var(--font-mono)', color: '#FFFFFF' }}>
              ₹{xgbForecast.predicted_next_close?.toLocaleString()}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontFamily: 'var(--font-mono)' }}>
            <span style={{
              fontWeight: 700,
              color: xgbForecast.forecast_direction === 'BULLISH' ? 'var(--color-emerald)' : 'var(--color-crimson)'
            }}>
              {xgbForecast.predicted_return_pct >= 0 ? `+${xgbForecast.predicted_return_pct}%` : `${xgbForecast.predicted_return_pct}%`}
              {' '}({xgbForecast.forecast_direction})
            </span>
            <span style={{ color: 'var(--text-muted)' }}>&bull;</span>
            <span style={{ color: 'var(--text-secondary)' }}>
              ML Risk: <strong>{xgbForecast.ml_risk_score} / 10</strong>
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ height: 210, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          Loading price series...
        </div>
      ) : (
        <div style={{ width: '100%', height: 210 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={priceData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-electric)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--accent-electric)" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="var(--text-muted)"
                fontSize={10}
                tickFormatter={(str) => str?.slice(5)}
                tickLine={false}
              />
              <YAxis
                domain={[minPrice, maxPrice]}
                stroke="var(--text-muted)"
                fontSize={10}
                tickFormatter={(v) => `₹${v}`}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="close"
                stroke="var(--accent-electric)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#priceGradient)"
                dot={renderCustomDot}
                activeDot={{ r: 5, fill: '#FFFFFF', stroke: 'var(--accent-electric)', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Required Footnote Disclosure */}
      <div className="chart-footnote-disclosure">
        Historical price movement displayed alongside news events for context only; correlation does not imply causation.
      </div>
    </div>
  );
}
