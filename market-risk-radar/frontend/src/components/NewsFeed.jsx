import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Info,
  Sparkles,
  Globe,
  ExternalLink,
  LineChart,
  TrendingDown,
  TrendingUp,
  Cpu,
  Bot,
  ShieldCheck,
  Layers
} from 'lucide-react';

const SECTORS = ['All', 'IT Services', 'Energy & Retail', 'Aviation', 'Banking & Finance', 'Auto & EV'];
const SENTIMENTS = ['All', 'Positive', 'Neutral', 'Negative'];
const CATEGORIES = [
  'All',
  'Regulatory / Legal',
  'Supply Chain / Cost',
  'Earnings / Demand',
  'Growth / Expansion',
  'General Market Signal'
];

export default function NewsFeed({ newsList = [] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSentiment, setSelectedSentiment] = useState('All');
  const [selectedSector, setSelectedSector] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredNews = useMemo(() => {
    return newsList.filter((item) => {
      // Sentiment filter
      if (selectedSentiment !== 'All' && item.sentiment !== selectedSentiment) {
        return false;
      }
      // Sector filter
      if (selectedSector !== 'All') {
        const itemSectors = item.sectors || [];
        if (!itemSectors.includes(selectedSector)) return false;
      }
      // Category filter
      if (selectedCategory !== 'All' && item.risk_category !== selectedCategory) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const headlineMatch = item.headline?.toLowerCase().includes(q);
        const whyMatch = item.why_it_matters?.toLowerCase().includes(q);
        const directMatch = (item.direct_tickers || []).some((t) => t.toLowerCase().includes(q));
        const rippleMatch = (item.indirect_ripple_tickers || []).some((t) => t.toLowerCase().includes(q));
        const tavilyMatch = item.tavily_market_intelligence?.results?.some((r) =>
          r.title?.toLowerCase().includes(q) || r.content?.toLowerCase().includes(q)
        );
        if (!headlineMatch && !whyMatch && !directMatch && !rippleMatch && !tavilyMatch) {
          return false;
        }
      }
      return true;
    });
  }, [newsList, searchQuery, selectedSentiment, selectedSector, selectedCategory]);

  const getSeverityTier = (score) => {
    if (score >= 6.0) return 'high';
    if (score >= 3.5) return 'medium';
    return 'low';
  };

  const formatTimestamp = (ts) => {
    if (!ts) return 'Just now';
    try {
      const d = new Date(ts);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return ts;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      {/* Search & Filters Header */}
      <div className="feed-filter-bar">
        <div className="feed-search-row">
          <div className="feed-search-input-wrap">
            <Search size={15} className="feed-search-icon" />
            <input
              type="text"
              className="feed-search-input"
              placeholder="Filter by stock ticker (e.g., TCS.NS, INDIGO.NS), keyword, or ripple..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            Showing {filteredNews.length} of {newsList.length} signals
          </span>
        </div>

        {/* Sentiment Filter Pills */}
        <div className="feed-pills-row">
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>Sentiment:</span>
          {SENTIMENTS.map((s) => (
            <button
              key={s}
              className={`filter-pill ${selectedSentiment === s ? 'active' : ''}`}
              onClick={() => setSelectedSentiment(s)}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Sector Filter Pills */}
        <div className="feed-pills-row">
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>Sector:</span>
          {SECTORS.map((sec) => (
            <button
              key={sec}
              className={`filter-pill ${selectedSector === sec ? 'active' : ''}`}
              onClick={() => setSelectedSector(sec)}
            >
              {sec}
            </button>
          ))}
        </div>

        {/* Category Filter Pills */}
        <div className="feed-pills-row">
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>Risk Taxonomy:</span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Stream of News Cards */}
      <div className="feed-stream">
        {filteredNews.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px var(--space-lg)', color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)' }}>
            <Info size={32} style={{ margin: '0 auto 12px auto', opacity: 0.5 }} />
            <p style={{ fontSize: '14px', fontWeight: 600 }}>No risk signals match your filter criteria.</p>
            <p style={{ fontSize: '12px', marginTop: '4px' }}>Try resetting your sentiment or sector filters, or clear your search term.</p>
          </div>
        ) : (
          filteredNews.map((item, idx) => {
            const severityTier = getSeverityTier(item.risk_score);
            const sentimentClass = (item.sentiment || 'neutral').toLowerCase();
            const confidencePercent = Math.round((item.confidence || 0.8) * 100);
            const isHighRiskAlert = item.sentiment === 'Negative' && item.risk_score >= 6.0;

            const tavily = item.tavily_market_intelligence;
            const hasTavily = tavily && tavily.status === 'success' && tavily.results && tavily.results.length > 0;

            const xgb = item.xgb_quant_forecast;
            const hasXgb = xgb && xgb.status === 'success' && xgb.primary_forecast;
            const primaryMl = hasXgb ? xgb.primary_forecast : null;

            const gemini = item.gemini_executive_brief;
            const hasGemini = gemini && gemini.status !== 'disabled' && gemini.executive_summary;

            return (
              <article key={item.id || idx} className={`news-card ${isHighRiskAlert ? 'alert-active' : ''}`}>
                <div className="news-card-header">
                  <div className="badges-group">
                    {/* Sentiment Pill */}
                    <span className={`sentiment-pill ${sentimentClass}`}>
                      {sentimentClass === 'positive' && <CheckCircle2 size={12} />}
                      {sentimentClass === 'neutral' && <Info size={12} />}
                      {sentimentClass === 'negative' && <AlertCircle size={12} />}
                      {item.sentiment} ({confidencePercent}%)
                    </span>

                    {/* Risk Category Tag */}
                    <span className="category-tag">{item.risk_category}</span>

                    {/* Polarity Score */}
                    <span className="polarity-tag" title="Continuous Polarity = P(positive) - P(negative)">
                      Polarity: {item.polarity_score > 0 ? `+${item.polarity_score}` : item.polarity_score}
                    </span>

                    {/* Tri-Engine Badges */}
                    {hasXgb && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '10px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        background: 'rgba(6, 182, 212, 0.15)',
                        color: '#22D3EE',
                        border: '1px solid rgba(6, 182, 212, 0.35)',
                        padding: '2px 7px',
                        borderRadius: 'var(--radius-full)'
                      }}>
                        <LineChart size={10} />
                        XGBoost Quant ML
                      </span>
                    )}

                    {hasTavily && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '10px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        background: 'rgba(59, 130, 246, 0.15)',
                        color: '#60A5FA',
                        border: '1px solid rgba(59, 130, 246, 0.35)',
                        padding: '2px 7px',
                        borderRadius: 'var(--radius-full)'
                      }}>
                        <Globe size={10} />
                        Tavily Live
                      </span>
                    )}

                    {hasGemini && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '10px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        background: 'rgba(168, 85, 247, 0.15)',
                        color: '#C084FC',
                        border: '1px solid rgba(168, 85, 247, 0.35)',
                        padding: '2px 7px',
                        borderRadius: 'var(--radius-full)'
                      }}>
                        <Bot size={10} />
                        Gemini Brief
                      </span>
                    )}
                  </div>

                  {/* 1-10 Calibrated Severity Meter */}
                  <div className="severity-meter-wrap" title={`Calibrated Fused Severity Score: ${item.risk_score}/10`}>
                    <span className="severity-label">Fused Risk Severity</span>
                    <span className={`severity-score-badge ${severityTier}`}>
                      {item.risk_score} / 10
                    </span>
                    <div className="severity-bar-track">
                      <div
                        className={`severity-bar-fill ${severityTier}`}
                        style={{ width: `${Math.min(100, (item.risk_score / 10) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Headline */}
                <h3 className="news-card-headline">{item.headline}</h3>

                {/* Entities, Sectors & 2nd-Order Ripple Tags */}
                <div className="entities-ripple-row">
                  {/* Direct Companies */}
                  {(item.direct_tickers || []).map((ticker) => (
                    <span key={ticker} className="entity-pill" title="Direct Mention">
                      Direct: {ticker}
                    </span>
                  ))}

                  {/* Sectors */}
                  {(item.sectors || []).map((sec) => (
                    <span key={sec} className="sector-tag">
                      {sec}
                    </span>
                  ))}

                  {/* 2nd-Order Ripple Tickers */}
                  {(item.indirect_ripple_tickers || []).length > 0 && (
                    <div className="ripple-pill-wrap" title="2nd-Order Ripple / Domino Contagion">
                      <AlertTriangle size={12} />
                      <span>2nd-Order Ripple:</span>
                      {item.indirect_ripple_tickers.map((rt) => (
                        <span key={rt} className="ripple-ticker">{rt}</span>
                      ))}
                    </div>
                  )}
                </div>

                {/* USER'S XGBOOST QUANTITATIVE STOCK RISK & PRICE FORECASTER BOX */}
                {hasXgb && primaryMl && (
                  <div className="xgb-ml-box">
                    <div className="xgb-ml-header">
                      <div className="xgb-brand-badge">
                        <LineChart size={13} />
                        <span>XGBoost Quantitative Stock Risk Model (R² 0.9694)</span>
                      </div>
                      <span className="xgb-tag-pill">
                        Target Asset: {primaryMl.ticker}
                      </span>
                    </div>

                    <div className="xgb-metrics-grid">
                      <div className="xgb-metric-tile">
                        <span className="xgb-metric-label">Latest Close</span>
                        <span className="xgb-metric-val">₹{primaryMl.current_close?.toLocaleString()}</span>
                      </div>

                      <div className="xgb-metric-tile">
                        <span className="xgb-metric-label">Predicted Next Close</span>
                        <span className="xgb-metric-val target">
                          ₹{primaryMl.predicted_next_close?.toLocaleString()}
                        </span>
                      </div>

                      <div className="xgb-metric-tile">
                        <span className="xgb-metric-label">Expected Return</span>
                        <span className={`xgb-metric-val ${primaryMl.forecast_direction === 'BULLISH' ? 'bullish' : 'bearish'}`}>
                          {primaryMl.predicted_return_pct >= 0 ? `+${primaryMl.predicted_return_pct}%` : `${primaryMl.predicted_return_pct}%`}
                          {' '}({primaryMl.forecast_direction})
                        </span>
                      </div>

                      <div className="xgb-metric-tile">
                        <span className="xgb-metric-label">Quant ML Risk Score</span>
                        <span className={`xgb-metric-val ${primaryMl.ml_risk_score >= 6.0 ? 'bearish' : 'bullish'}`}>
                          {primaryMl.ml_risk_score} / 10
                        </span>
                      </div>
                    </div>

                    {/* Secondary Tickers Forecasts if available */}
                    {xgb.predictions && xgb.predictions.length > 1 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '11px', color: 'var(--text-muted)' }}>
                        <span style={{ fontWeight: 600 }}>Peer Ripple Forecasts:</span>
                        {xgb.predictions.slice(1).map((pred, pIdx) => (
                          <span key={pIdx} style={{ background: 'rgba(255,255,255,0.03)', padding: '2px 7px', borderRadius: '4px', border: '1px solid var(--border-subtle)', fontFamily: 'var(--font-mono)' }}>
                            <strong>{pred.ticker}:</strong> ₹{pred.predicted_next_close} ({pred.predicted_return_pct}%) &bull; ML Risk: {pred.ml_risk_score}/10
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAVILY REAL-TIME FINANCIAL INTELLIGENCE BOX */}
                {hasTavily && (
                  <div className="tavily-live-box">
                    <div className="tavily-live-header">
                      <div className="tavily-brand-badge">
                        <Globe size={13} />
                        <span>Tavily Real-Time Financial Intelligence (topic="finance")</span>
                      </div>
                      {tavily.query && (
                        <span className="tavily-query-pill" title={`Live Query: ${tavily.query}`}>
                          Query: {tavily.query.length > 45 ? `${tavily.query.slice(0, 45)}...` : tavily.query}
                        </span>
                      )}
                    </div>

                    {/* Dual-Signal Score Comparison */}
                    <div className="dual-signal-grid">
                      <div className="dual-signal-tile">
                        <span className="dual-signal-label">Headline FinBERT</span>
                        <span className="dual-signal-value">
                          {item.headline_risk_score ?? item.risk_score} / 10
                        </span>
                      </div>
                      <div className="dual-signal-tile">
                        <span className="dual-signal-label">Live Market Sentiment</span>
                        <span className={`dual-signal-value ${(tavily.market_sentiment || 'neutral').toLowerCase()}`}>
                          {tavily.market_sentiment} ({tavily.market_risk_score} / 10)
                        </span>
                      </div>
                      <div className="dual-signal-tile">
                        <span className="dual-signal-label">Fused Tri-Engine Risk</span>
                        <span className="dual-signal-value fused">
                          {item.risk_score} / 10
                        </span>
                      </div>
                    </div>

                    {/* Live Market News Snippets */}
                    <div className="tavily-articles-list">
                      {tavily.results.map((art, aIdx) => (
                        <a
                          key={aIdx}
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tavily-article-item"
                          title="Open live source article"
                        >
                          <div className="tavily-article-title">
                            <span>{art.title}</span>
                            <ExternalLink size={12} style={{ flexShrink: 0, marginLeft: 6 }} />
                          </div>
                          {art.content && (
                            <p className="tavily-article-snippet">{art.content}</p>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* GOOGLE GEMINI AI EXECUTIVE RISK BRIEFING */}
                {hasGemini && (
                  <div className="gemini-brief-box">
                    <div className="gemini-brief-header">
                      <div className="gemini-brand-badge">
                        <Bot size={15} />
                        <span>Gemini Institutional Executive Risk Briefing</span>
                      </div>
                      <div className="gemini-header-right">
                        <span className="gemini-model-pill">
                          {gemini.model_used || 'gemini-2.5-flash'}
                        </span>
                        {gemini.institutional_risk_level && (
                          <span className={`gemini-level-badge ${(gemini.institutional_risk_level || 'moderate').toLowerCase()}`}>
                            {gemini.institutional_risk_level} RISK
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Strategic Market Impact */}
                    <div className="gemini-section">
                      <span className="gemini-section-title">
                        <Sparkles size={11} /> Strategic Market Impact
                      </span>
                      <p className="gemini-section-body">{gemini.executive_summary}</p>
                    </div>

                    {/* Domino & Sector Transmission */}
                    {gemini.ripple_transmission && (
                      <div className="gemini-section">
                        <span className="gemini-section-title">
                          <Layers size={11} /> Domino & Sector Transmission
                        </span>
                        <p className="gemini-section-body">{gemini.ripple_transmission}</p>
                      </div>
                    )}

                    {/* Actionable Portfolio Hedging */}
                    {gemini.hedging_strategy && (
                      <div className="gemini-hedge-box">
                        <span className="gemini-section-title" style={{ color: '#38BDF8' }}>
                          <ShieldCheck size={12} color="#38BDF8" /> Institutional Hedging & Risk Mitigation
                        </span>
                        <p className="gemini-section-body" style={{ color: '#F1F5F9' }}>
                          {gemini.hedging_strategy}
                        </p>
                      </div>
                    )}

                    {/* Key Drivers */}
                    {gemini.key_drivers && gemini.key_drivers.length > 0 && (
                      <div className="gemini-section">
                        <span className="gemini-section-title">
                          <CheckCircle2 size={11} /> Key Catalysts & Vulnerabilities
                        </span>
                        <div className="gemini-drivers-list">
                          {gemini.key_drivers.map((drv, dIdx) => (
                            <span key={dIdx} className="gemini-driver-tag">
                              &bull; {drv}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* "Why It Matters" Explainable AI Box */}
                {item.why_it_matters && (
                  <div className="why-it-matters-box">
                    <span className="why-header">
                      <Sparkles size={13} />
                      Why It Matters (Tri-Engine Explainable AI)
                    </span>
                    <p className="why-text">{item.why_it_matters}</p>
                  </div>
                )}

                {/* Footer Metadata */}
                <div className="news-card-footer">
                  <div className="tri-factor-pill">
                    <span style={{ fontWeight: 600 }}>Tri-Factor Weighting:</span>
                    <span className="tri-factor-tag">FinBERT NLP 45%</span>
                    <span className="tri-factor-tag">Tavily Web 25%</span>
                    <span className="tri-factor-tag">XGBoost Quant 30%</span>
                  </div>
                  <span>Source: {item.source || 'Financial Wire'} &bull; {formatTimestamp(item.timestamp)}</span>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
