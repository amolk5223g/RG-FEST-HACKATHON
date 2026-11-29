import React, { useState } from 'react';
import { Sparkles, Zap, Loader2, ArrowRight } from 'lucide-react';

const DEMO_SCENARIOS = [
  {
    label: 'Crude Oil Shock',
    headline: 'Brent crude surges past $95 per barrel as Red Sea disruption halts key fuel transit corridors',
    source: 'Reuters Energy'
  },
  {
    label: 'Regulatory Norms',
    headline: 'RBI announces revised Liquidity Coverage Ratio norms tightening retail deposit run-off factors',
    source: 'Financial Express'
  },
  {
    label: 'Earnings Surge',
    headline: 'TCS reports record Q3 net profit surging 16% YoY with multi-billion dollar enterprise cloud wins',
    source: 'Economic Times'
  },
  {
    label: 'Jet Fuel Hike',
    headline: 'Aviation turbine fuel prices climb 8.5% overnight squeezing quarterly operating margins for carriers',
    source: 'Bloomberg Quint'
  }
];

export default function NewsAnalyzer({ onAnalyze, isAnalyzing }) {
  const [headline, setHeadline] = useState('');
  const [selectedSource, setSelectedSource] = useState('Live Terminal Input');

  const handleChipClick = (scenario) => {
    setHeadline(scenario.headline);
    setSelectedSource(scenario.source);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!headline.trim() || isAnalyzing) return;
    onAnalyze(headline.trim(), selectedSource);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '4px' }}>
      {/* Stitch Screen 2 Headline Scan Bar */}
      <form onSubmit={handleSubmit} className="headline-scan-bar">
        <Sparkles size={18} color="#5E3BDB" style={{ flexShrink: 0 }} />
        <input
          type="text"
          className="scan-input"
          placeholder="Paste breaking headline to scan risk..."
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          aria-label="Paste breaking headline to scan risk"
        />
        <button
          type="submit"
          className="scan-submit-btn"
          disabled={!headline.trim() || isAnalyzing}
        >
          {isAnalyzing ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              Scan
              <Zap size={13} />
            </>
          )}
        </button>
      </form>

      {/* One-Click Scenario Chips */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', padding: '0 2px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
          Quick Scenarios:
        </span>
        {DEMO_SCENARIOS.map((sc, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleChipClick(sc)}
            style={{
              background: '#F1F3FF',
              border: '1px solid rgba(94, 59, 219, 0.08)',
              borderRadius: 'var(--radius-full)',
              padding: '3px 10px',
              fontSize: '11px',
              fontWeight: 600,
              color: '#5E3BDB',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
            title={sc.headline}
          >
            <Zap size={10} />
            {sc.label}
          </button>
        ))}
      </div>
    </div>
  );
}

