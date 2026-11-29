import React, { useState } from 'react';
import { Send, Zap, Loader2, Globe, Bot, LineChart } from 'lucide-react';

const DEMO_SCENARIOS = [
  {
    label: 'Regulatory Fine',
    headline: 'SEBI slaps ₹25 crore penalty on leading private bank over algorithmic trading non-compliance and risk surveillance lapses',
    source: 'Financial Express'
  },
  {
    label: 'Crude Oil Supply Shock',
    headline: 'Brent crude surges 9% past $95 per barrel after geopolitical escalation shuts key Red Sea oil transit corridor',
    source: 'Reuters Energy'
  },
  {
    label: 'Earnings Beat',
    headline: 'TCS reports record Q3 net profit surging 16% YoY, driven by mega-deal wins in cloud modernization and enterprise AI',
    source: 'Economic Times'
  },
  {
    label: 'Routine Board Update',
    headline: 'Infosys board of directors schedules upcoming quarterly meeting to review audited financial statements and dividend proposals',
    source: 'Exchange Notice'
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
    <div className="analyzer-card">
      <form onSubmit={handleSubmit} className="analyzer-input-group">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label htmlFor="headline-input" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              Breaking News Risk Simulator & Real-Time Engine
            </label>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '10.5px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              background: 'rgba(168, 85, 247, 0.15)',
              color: '#C084FC',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              padding: '1px 7px',
              borderRadius: 'var(--radius-full)'
            }}>
              <Bot size={11} />
              Gemini Executive AI Active
            </span>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '10.5px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              background: 'rgba(59, 130, 246, 0.15)',
              color: '#93C5FD',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              padding: '1px 7px',
              borderRadius: 'var(--radius-full)'
            }}>
              <Globe size={11} />
              Tavily Live Search
            </span>
          </div>

          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Quad-Engine: FinBERT NLP + Tavily Web + XGBoost Quant ML + Gemini AI
          </span>
        </div>

        <textarea
          id="headline-input"
          className="analyzer-textarea"
          placeholder="Paste or type any financial news headline, market report, or corporate announcement here (e.g., 'IndiGo faces sharp fuel cost hike as jet fuel prices climb 11%')..."
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          rows={3}
        />

        <div className="analyzer-controls-row">
          <div className="demo-chips-wrap">
            <span className="demo-chip-label">One-Click Scenarios:</span>
            {DEMO_SCENARIOS.map((sc, i) => (
              <button
                key={i}
                type="button"
                className="demo-chip-btn"
                onClick={() => handleChipClick(sc)}
                title={sc.headline}
              >
                <Zap size={11} style={{ display: 'inline', marginRight: 4 }} />
                {sc.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="analyze-submit-btn"
            disabled={!headline.trim() || isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Analyzing across Quad-Engine AI...
              </>
            ) : (
              <>
                <Send size={15} />
                Analyze Risk
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
