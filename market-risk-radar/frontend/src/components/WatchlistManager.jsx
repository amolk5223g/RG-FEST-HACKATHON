import React, { useState } from 'react';
import { Eye, Plus, Trash2, Sliders, ShieldAlert } from 'lucide-react';

const AVAILABLE_TICKERS = [
  { ticker: 'TCS.NS', name: 'Tata Consultancy Services Ltd' },
  { ticker: 'INFY.NS', name: 'Infosys Ltd' },
  { ticker: 'WIPRO.NS', name: 'Wipro Ltd' },
  { ticker: 'RELIANCE.NS', name: 'Reliance Industries Ltd' },
  { ticker: 'ONGC.NS', name: 'Oil & Natural Gas Corp Ltd' },
  { ticker: 'INDIGO.NS', name: 'InterGlobe Aviation Ltd (IndiGo)' },
  { ticker: 'SPICEJET.BO', name: 'SpiceJet Ltd' },
  { ticker: 'HDFCBANK.NS', name: 'HDFC Bank Ltd' },
  { ticker: 'ICICIBANK.NS', name: 'ICICI Bank Ltd' },
  { ticker: 'SBIN.NS', name: 'State Bank of India' },
  { ticker: 'TATAMOTORS.NS', name: 'Tata Motors Ltd' },
  { ticker: 'MARUTI.NS', name: 'Maruti Suzuki India Ltd' }
];

export default function WatchlistManager({
  watchlist = [],
  onUpdateThreshold,
  onRemoveTicker,
  onAddTicker
}) {
  const [newTicker, setNewTicker] = useState('INFY.NS');
  const [newThreshold, setNewThreshold] = useState(7.0);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTicker) return;
    onAddTicker(newTicker, parseFloat(newThreshold));
  };

  return (
    <div className="card-elevated">
      <div className="card-header-bar">
        <div className="card-header-title">
          <Eye size={16} color="var(--accent-electric)" />
          <span>Personal Stock Risk Watchlist</span>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          {watchlist.length} Monitored Tickers
        </span>
      </div>

      <div className="card-body">
        {/* Add Ticker Form */}
        <form onSubmit={handleAdd} className="watchlist-add-form">
          <select
            className="watchlist-select"
            value={newTicker}
            onChange={(e) => setNewTicker(e.target.value)}
            aria-label="Select stock to add to watchlist"
          >
            {AVAILABLE_TICKERS.map((t) => (
              <option key={t.ticker} value={t.ticker}>
                {t.ticker} - {t.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            step="0.5"
            min="1.0"
            max="10.0"
            className="watchlist-threshold-input"
            value={newThreshold}
            onChange={(e) => setNewThreshold(e.target.value)}
            title="Alert Risk Threshold (1.0 to 10.0)"
            aria-label="Risk Threshold"
          />

          <button type="submit" className="watchlist-add-btn">
            <Plus size={14} style={{ display: 'inline', marginRight: 4 }} />
            Add Stock
          </button>
        </form>

        {/* Watchlist List */}
        <div className="watchlist-list">
          {watchlist.length === 0 ? (
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '16px' }}>
              No tickers currently followed. Add stocks above to trigger real-time risk alerts.
            </p>
          ) : (
            watchlist.map((item) => (
              <div key={item.ticker} className="watchlist-item">
                <div className="watchlist-item-top">
                  <div className="watchlist-item-info">
                    <span className="watchlist-item-ticker">{item.ticker}</span>
                    <span className="watchlist-item-name">{item.name} &bull; {item.sector}</span>
                  </div>

                  <button
                    className="watchlist-delete-btn"
                    onClick={() => onRemoveTicker(item.ticker)}
                    title={`Remove ${item.ticker} from watchlist`}
                    aria-label={`Remove ${item.ticker}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Slider Row */}
                <div className="watchlist-slider-row">
                  <Sliders size={13} color="var(--text-muted)" />
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    Alert Threshold:
                  </span>
                  <input
                    type="range"
                    min="1.0"
                    max="10.0"
                    step="0.5"
                    className="watchlist-slider"
                    value={item.threshold}
                    onChange={(e) => onUpdateThreshold(item.ticker, parseFloat(e.target.value))}
                  />
                  <span className="threshold-val-badge">
                    ≥ {item.threshold} / 10
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
