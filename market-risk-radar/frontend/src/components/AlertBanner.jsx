import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function AlertBanner({ activeAlert, onDismiss }) {
  if (!activeAlert) return null;

  return (
    <div className="live-alert-banner" role="alert">
      <div className="alert-banner-content">
        <span className="alert-pulse-icon">
          <AlertTriangle size={18} />
        </span>
        <span>
          <strong>HIGH-RISK WATCHLIST BREACH:</strong> Stock{' '}
          <span className="alert-ticker-highlight">{activeAlert.ticker}</span> exceeded risk threshold ({activeAlert.risk_score}/10 ≥ {activeAlert.threshold}/10) via {activeAlert.trigger_type}.
          {' '}<em>"{activeAlert.headline}"</em>
        </span>
      </div>

      <button
        className="alert-dismiss-btn"
        onClick={onDismiss}
        title="Dismiss Alert Banner"
        aria-label="Dismiss Alert Banner"
      >
        <X size={16} />
      </button>
    </div>
  );
}
