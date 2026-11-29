import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, Clock, Activity, ShieldAlert } from 'lucide-react';
import { API_BASE } from '../apiConfig';

const REFRESH_INTERVAL_SECONDS = 45;

export default function MarketIndicesBar() {
  const [indices, setIndices] = useState([
    {
      symbol: '^NSEI',
      short_name: 'NIFTY 50',
      exchange: 'NSE',
      last_price: 25607.20,
      change: -277.30,
      percent_change: -1.07,
      open: 25839.25,
      day_high: 25909.15,
      day_low: 25565.90,
      volume: 316500,
      data_mode: 'Delayed 15-min (NSE/BSE)'
    },
    {
      symbol: '^BSESN',
      short_name: 'SENSEX',
      exchange: 'BSE',
      last_price: 83339.26,
      change: -989.33,
      percent_change: -1.17,
      open: 84093.24,
      day_high: 84286.18,
      day_low: 83208.33,
      volume: 11800,
      data_mode: 'Delayed 15-min (NSE/BSE)'
    },
    {
      symbol: '^NSEBANK',
      short_name: 'NIFTY BANK',
      exchange: 'NSE',
      last_price: 63040.90,
      change: -494.40,
      percent_change: -0.78,
      open: 63326.20,
      day_high: 63931.65,
      day_low: 62957.70,
      volume: 274200,
      data_mode: 'Delayed 15-min (NSE/BSE)'
    }
  ]);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL_SECONDS);
  const [lastUpdated, setLastUpdated] = useState('Just now');

  const fetchIndices = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch(`${API_BASE}/api/market/indices`);
      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch (parseErr) {
        console.warn('Yahoo Finance indices response was not JSON:', text.slice(0, 100));
        return;
      }
      if (json && json.status === 'success' && json.indices && json.indices.length > 0) {
        setIndices(json.indices);
        setLastUpdated(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch (err) {
      console.warn('Could not refresh Yahoo Finance indices:', err);
    } finally {
      setIsRefreshing(false);
      setCountdown(REFRESH_INTERVAL_SECONDS);
    }
  };

  // Initial fetch on mount
  useEffect(() => {
    fetchIndices();
  }, []);

  // 1-second countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchIndices();
          return REFRESH_INTERVAL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="market-ticker-banner" role="region" aria-label="Indian Stock Market Live Ticker">
      <div className="market-ticker-inner">
        {/* Market Status Label */}
        <div className="market-status-pill">
          <Activity size={13} className="pulse-dot" color="#10B981" />
          <span className="market-label-text">Indian Markets</span>
          <span className="market-delay-tag">Yahoo Finance (15m Delay)</span>
        </div>

        {/* Index Chips */}
        <div className="market-chips-track">
          {indices.map((idx) => {
            const isPos = idx.change >= 0;
            return (
              <div key={idx.symbol} className="index-chip-card">
                <div className="index-chip-header">
                  <span className="index-name">{idx.short_name}</span>
                  <span className="index-exchange">{idx.exchange}</span>
                </div>

                <div className="index-chip-price-row">
                  <span className="index-price">
                    ₹{Number(idx.last_price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className={`index-delta-badge ${isPos ? 'positive' : 'negative'}`}>
                    {isPos ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {isPos ? `+${idx.change.toFixed(2)}` : `${idx.change.toFixed(2)}`} ({isPos ? `+${idx.percent_change}%` : `${idx.percent_change}%`})
                  </span>
                </div>

                <div className="index-range-row">
                  <span>H: ₹{Number(idx.day_high).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                  <span>&bull;</span>
                  <span>L: ₹{Number(idx.day_low).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Controls: Auto-refresh countdown & manual trigger */}
        <div className="market-refresh-controls">
          <div className="countdown-pill" title="Next automatic market refresh via Yahoo Finance">
            <Clock size={11} color="var(--text-muted)" />
            <span>{countdown}s</span>
          </div>

          <button
            className="market-manual-refresh-btn"
            onClick={fetchIndices}
            disabled={isRefreshing}
            title="Refresh Indian market data now"
            aria-label="Refresh Market Data"
          >
            <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>
    </div>
  );
}
