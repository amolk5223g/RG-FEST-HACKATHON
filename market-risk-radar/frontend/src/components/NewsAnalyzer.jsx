import React, { useState } from 'react';
import { Sparkles, Zap, Loader2, RefreshCw } from 'lucide-react';
import NewsImpactReport from './NewsImpactReport';

const DEMO_SCENARIOS = [
  {
    label: 'FII Mega Inflow (₹1.2L Cr)',
    headline: 'Foreign institutional investors pumped over ₹1.2 lakh crore into Indian equities in November, rotating capital from volatile US AI stocks into Indian large-caps.',
    source: 'Economic Times'
  },
  {
    label: 'Crude Oil Shock ($95+)',
    headline: 'Brent crude surges past $95 per barrel as Red Sea disruption halts key fuel transit corridors',
    source: 'Reuters Energy'
  },
  {
    label: 'RBI Liquidity Norms',
    headline: 'RBI announces revised Liquidity Coverage Ratio norms tightening retail deposit run-off factors',
    source: 'Financial Express'
  },
  {
    label: 'IT Enterprise Cloud Wins',
    headline: 'TCS reports record Q3 net profit surging 16% YoY with multi-billion dollar enterprise cloud wins',
    source: 'Economic Times'
  }
];

export default function NewsAnalyzer({ onAnalyze, isAnalyzing, latestImpact, onClearImpact }) {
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '8px' }}>
      {/* Headline Scan Bar */}
      <form onSubmit={handleSubmit} className="headline-scan-bar">
        <Sparkles size={18} color="#5E3BDB" style={{ flexShrink: 0 }} />
        <input
          type="text"
          className="scan-input"
          placeholder="Paste financial news, headline, article or URLs to scan investment impact..."
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          aria-label="Paste breaking headline or news with URLs to scan risk"
        />
        <button
          type="submit"
          className="scan-submit-btn"
          disabled={!headline.trim() || isAnalyzing}
        >
          {isAnalyzing ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              Analyzing Impact...
            </>
          ) : (
            <>
              Scan Impact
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

      {/* Loading state indicator */}
      {isAnalyzing && (
        <div className="impact-loading-banner">
          <Loader2 size={18} className="animate-spin" color="#5E3BDB" />
          <div>
            <strong>Analyzing News & Retrieving Live Market Data...</strong>
            <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-muted)' }}>
              Consulting FinBERT NLP, Groq LLM, Tavily Web Verification & Yahoo Finance prices
            </p>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 8-Section AI Investment Impact Analysis Results directly below Scan */}
      {/* ==================================================================== */}
      {latestImpact && !isAnalyzing && (
        <NewsImpactReport impact={latestImpact} onDismiss={onClearImpact} />
      )}
    </div>
  );
}
