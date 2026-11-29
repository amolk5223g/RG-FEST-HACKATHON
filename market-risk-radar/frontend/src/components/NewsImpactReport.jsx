import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  ShieldCheck,
  Activity,
  Layers,
  Compass,
  ExternalLink,
  Info,
  CheckCircle2,
  AlertTriangle,
  X,
  FileText,
  BarChart3
} from 'lucide-react';

export default function NewsImpactReport({ impact, onDismiss }) {
  if (!impact) return null;

  const isPositive = impact.overall_market_impact === 'Positive';
  const isNegative = impact.overall_market_impact === 'Negative';
  const impactColor = isPositive ? '#15803D' : isNegative ? '#DC2626' : '#64748B';
  const impactBg = isPositive ? '#DCFCE7' : isNegative ? '#FEE2E2' : '#F1F5F9';

  return (
    <div className="news-impact-container" role="region" aria-label="AI Investment Impact Analysis">
      {/* Header Bar */}
      <div className="impact-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="impact-badge-icon" style={{ background: '#E9EDFF', color: '#5E3BDB' }}>
            <Compass size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <h3 className="impact-title">AI Investment Impact Analysis</h3>
              <span className="impact-engine-tag">{impact.engine_used || 'Groq / FinBERT / Yahoo Finance'}</span>
            </div>
            <p className="impact-subtitle">Multi-factor research synthesis & live stock market impact</p>
          </div>
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            className="impact-close-btn"
            title="Dismiss analysis"
            aria-label="Dismiss impact analysis"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 0. Real vs. Fake News Verification & Forensic Risk Audit */}
      {/* ==================================================================== */}
      {impact.fact_check && (
        <div 
          className="fact-check-alert-card"
          style={{
            padding: '16px 20px',
            borderRadius: '12px',
            background: impact.fact_check.is_fake 
              ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(185, 28, 28, 0.08) 100%)'
              : 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.08) 100%)',
            border: impact.fact_check.is_fake 
              ? '2px solid rgba(239, 68, 68, 0.7)'
              : '1px solid rgba(16, 185, 129, 0.5)',
            boxShadow: impact.fact_check.is_fake ? '0 0 24px rgba(239, 68, 68, 0.22)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          {/* Top Verdict Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {impact.fact_check.is_fake ? (
                <div style={{ 
                  background: '#EF4444', color: '#fff', 
                  padding: '6px 12px', borderRadius: '8px', 
                  fontSize: '13px', fontWeight: 800, 
                  display: 'flex', alignItems: 'center', gap: '6px',
                  boxShadow: '0 0 12px rgba(239, 68, 68, 0.4)'
                }}>
                  <AlertTriangle size={16} />
                  {impact.fact_check.verdict_title || '🚨 FAKE / FABRICATED FINANCIAL NEWS DETECTED'}
                </div>
              ) : (
                <div style={{ 
                  background: '#10B981', color: '#fff', 
                  padding: '6px 12px', borderRadius: '8px', 
                  fontSize: '13px', fontWeight: 800, 
                  display: 'flex', alignItems: 'center', gap: '6px'
                }}>
                  <CheckCircle2 size={16} />
                  {impact.fact_check.verdict_title || '✅ VERIFIED AUTHENTIC FINANCIAL NEWS'}
                </div>
              )}
              
              <span style={{ 
                fontSize: '12px', 
                color: impact.fact_check.is_fake ? '#F87171' : '#34D399', 
                fontWeight: 700,
                background: impact.fact_check.is_fake ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                padding: '4px 10px', borderRadius: '6px',
                border: impact.fact_check.is_fake ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)'
              }}>
                Credibility Score: {impact.fact_check.credibility_score}%
              </span>
            </div>

            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Forensic Verification (Tavily Search + LLM Fact-Checker)
            </span>
          </div>

          {/* Explanation */}
          <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5, color: 'var(--text-primary)' }}>
            {impact.fact_check.explanation}
          </p>

          {/* Disinformation Red Flags */}
          {impact.fact_check.disinformation_red_flags && impact.fact_check.disinformation_red_flags.length > 0 && (
            <div style={{ background: 'rgba(239, 68, 68, 0.08)', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#EF4444', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldAlert size={14} /> Disinformation Indicators Flagged:
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                {impact.fact_check.disinformation_red_flags.map((flag, idx) => (
                  <li key={idx} style={{ marginBottom: '3px' }}>{flag}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Critical Risks Highlight (Especially for Fake News) */}
          {impact.fact_check.is_fake && impact.fact_check.fake_news_risks && impact.fact_check.fake_news_risks.length > 0 && (
            <div style={{ 
              background: 'rgba(20, 27, 43, 0.7)', 
              borderLeft: '4px solid #EF4444', 
              padding: '12px 14px', 
              borderRadius: '0 8px 8px 0' 
            }}>
              <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#F87171', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <AlertTriangle size={15} color="#EF4444" />
                CRITICAL INVESTOR HAZARDS & FINANCIAL RISKS:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '8px' }}>
                {impact.fact_check.fake_news_risks.map((risk, idx) => (
                  <div key={idx} style={{ 
                    fontSize: '12px', 
                    color: 'var(--text-secondary)', 
                    lineHeight: 1.45,
                    background: 'rgba(239, 68, 68, 0.06)',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid rgba(239, 68, 68, 0.18)'
                  }}>
                    • {risk}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 1. News Summary */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <FileText size={15} color="#5E3BDB" />
          <span>1. News Summary</span>
        </div>
        <p className="impact-summary-text">
          {impact.news_summary}
        </p>
      </div>

      {/* ==================================================================== */}
      {/* 2. Overall Market Impact */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <Activity size={15} color={impactColor} />
          <span>2. Overall Market Impact</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
          <span
            className="impact-pill"
            style={{ background: impactBg, color: impactColor, border: `1px solid ${impactColor}30` }}
          >
            {isPositive ? <TrendingUp size={14} /> : isNegative ? <TrendingDown size={14} /> : <Activity size={14} />}
            Market Bias: <strong>{impact.overall_market_impact}</strong>
          </span>
          <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
            {impact.market_impact_rationale}
          </span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. Potential Beneficiary Stocks */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <ShieldCheck size={15} color="#15803D" />
          <span>3. Potential Stock Opportunities (Beneficiaries)</span>
          <span className="section-count-tag positive">{impact.beneficiary_stocks?.length || 0} Stocks</span>
        </div>
        <div className="stock-opportunity-grid">
          {(impact.beneficiary_stocks || []).map((stock, idx) => {
            const hasQuote = stock.live_price && stock.live_price > 0;
            const isPos = (stock.change || 0) >= 0;
            return (
              <div key={idx} className="opportunity-card beneficiary">
                <div className="opportunity-top-row">
                  <div>
                    <span className="opportunity-company-name">{stock.company_name}</span>
                    <span className="opportunity-ticker-tag">{stock.ticker}</span>
                  </div>
                  <span className="impact-tag green">
                    {stock.expected_impact || 'Positive'}
                  </span>
                </div>

                {/* Yahoo Finance Price Strip */}
                {hasQuote && (
                  <div className="quote-mini-strip">
                    <span className="quote-price">
                      ₹{Number(stock.live_price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className={`quote-change ${isPos ? 'green' : 'red'}`}>
                      {isPos ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                      {isPos ? `+${stock.change.toFixed(2)}` : `${stock.change.toFixed(2)}`} ({stock.percent_change}%)
                    </span>
                    <span className="quote-delay-label">{stock.data_mode || 'Yahoo Finance (15m Delay)'}</span>
                  </div>
                )}

                <div className="opportunity-body">
                  <p className="opportunity-reason">
                    <strong>Why it may benefit:</strong> {stock.why_benefit}
                  </p>
                  {stock.risks_or_uncertainties && (
                    <p className="opportunity-risk">
                      <AlertTriangle size={12} color="#D97706" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span><strong>Key Risks / Uncertainties:</strong> {stock.risks_or_uncertainties}</span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 4. Potentially Affected Stocks */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <ShieldAlert size={15} color="#DC2626" />
          <span>4. Potentially At-Risk Stocks</span>
          <span className="section-count-tag negative">{impact.at_risk_stocks?.length || 0} Stocks</span>
        </div>
        <div className="stock-opportunity-grid">
          {(impact.at_risk_stocks || []).map((stock, idx) => {
            const hasQuote = stock.live_price && stock.live_price > 0;
            const isPos = (stock.change || 0) >= 0;
            return (
              <div key={idx} className="opportunity-card at-risk">
                <div className="opportunity-top-row">
                  <div>
                    <span className="opportunity-company-name">{stock.company_name}</span>
                    <span className="opportunity-ticker-tag">{stock.ticker}</span>
                  </div>
                  <span className="impact-tag red">
                    {stock.expected_impact || 'Negative'}
                  </span>
                </div>

                {/* Yahoo Finance Price Strip */}
                {hasQuote && (
                  <div className="quote-mini-strip">
                    <span className="quote-price">
                      ₹{Number(stock.live_price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className={`quote-change ${isPos ? 'green' : 'red'}`}>
                      {isPos ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                      {isPos ? `+${stock.change.toFixed(2)}` : `${stock.change.toFixed(2)}`} ({stock.percent_change}%)
                    </span>
                    <span className="quote-delay-label">{stock.data_mode || 'Yahoo Finance (15m Delay)'}</span>
                  </div>
                )}

                <div className="opportunity-body">
                  <p className="opportunity-reason">
                    <strong>Why it may face pressure:</strong> {stock.why_affected}
                  </p>
                  {stock.sector_impact && (
                    <p className="opportunity-sector-note">
                      <strong>Sector Transmission:</strong> {stock.sector_impact}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 5. Sector Impact Analysis */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <Layers size={15} color="#5E3BDB" />
          <span>5. Sector Impact & Capital Flow Analysis</span>
        </div>

        <div className="sector-analysis-grid">
          <div className="sector-col">
            <span className="sector-col-title green">
              <TrendingUp size={13} />
              Positively Affected Sectors
            </span>
            <div className="sector-tag-group">
              {(impact.sector_impact?.positive_sectors || []).map((sec, i) => (
                <span key={i} className="sector-pill-tag green">{sec}</span>
              ))}
            </div>
          </div>

          <div className="sector-col">
            <span className="sector-col-title red">
              <TrendingDown size={13} />
              Negatively Affected Sectors
            </span>
            <div className="sector-tag-group">
              {(impact.sector_impact?.negative_sectors || []).map((sec, i) => (
                <span key={i} className="sector-pill-tag red">{sec}</span>
              ))}
            </div>
          </div>
        </div>

        {impact.sector_impact?.capital_flow_trends && (
          <div className="flow-trend-box">
            <strong>Capital-Flow & Industry Rotation:</strong> {impact.sector_impact.capital_flow_trends}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* 6. Stock Market Updates (Yahoo Finance Real-Time) */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <BarChart3 size={15} color="#5E3BDB" />
          <span>6. Stock Market Updates</span>
          <span className="delayed-badge-pill">Yahoo Finance (NSE/BSE ~15m Delay)</span>
        </div>

        <div className="market-updates-table-wrapper">
          <table className="market-updates-table">
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Name</th>
                <th>Price (₹)</th>
                <th>Change</th>
                <th>Day Range</th>
                <th>Volume</th>
              </tr>
            </thead>
            <tbody>
              {(impact.stock_market_updates || []).map((row, i) => {
                const isPos = (row.change || 0) >= 0;
                return (
                  <tr key={i}>
                    <td><strong className="table-ticker">{row.ticker}</strong></td>
                    <td className="table-name">{row.name || row.ticker}</td>
                    <td><strong>₹{Number(row.last_price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td>
                    <td>
                      <span className={`table-delta ${isPos ? 'green' : 'red'}`}>
                        {isPos ? `+${row.change.toFixed(2)}` : `${row.change.toFixed(2)}`} ({row.percent_change}%)
                      </span>
                    </td>
                    <td className="table-range">
                      L: ₹{Number(row.day_low || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })} • H: ₹{Number(row.day_high || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                    <td className="table-vol">{Number(row.volume || 0).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 7. AI Insights (What Investors Should Monitor & Why) */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <Compass size={15} color="#5E3BDB" />
          <span>7. AI Insights – What Investors Should Monitor Next</span>
        </div>

        <div className="market-outlook-banner">
          <div>
            <span className="outlook-label">Short-Term Impact (1-5 Days):</span>
            <p className="outlook-desc">{impact.market_outlook?.short_term_impact || 'Immediate sector rebalancing and delivery volume confirmation.'}</p>
          </div>
          <div>
            <span className="outlook-label">Medium-Term Implications (1-3 Months):</span>
            <p className="outlook-desc">{impact.market_outlook?.medium_term_implications || 'Quarterly earnings delivery and institutional liquidity trends.'}</p>
          </div>
        </div>

        <div className="insights-list">
          {(impact.ai_insights || []).map((insight, idx) => (
            <div key={idx} className="insight-item">
              <CheckCircle2 size={14} color="#5E3BDB" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{insight}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 8. Sources & References */}
      {/* ==================================================================== */}
      <div className="impact-section-card">
        <div className="impact-section-header">
          <ExternalLink size={15} color="#5E3BDB" />
          <span>8. Sources & Verified Citations</span>
        </div>
        <div className="sources-chips-list">
          {(impact.sources || []).map((src, i) => (
            <a
              key={i}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="source-chip-link"
            >
              <ExternalLink size={12} />
              <span>{src.title || src.url}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Compliance Disclaimer */}
      <div className="impact-disclaimer-box">
        <Info size={14} style={{ flexShrink: 0 }} />
        <span>
          <strong>Research Notice:</strong> {impact.disclaimer || 'Data provided via Yahoo Finance with exchange delays (~15 min). All insights are generated for quantitative surveillance and risk modeling only; strictly not financial advice or buy/sell execution.'}
        </span>
      </div>
    </div>
  );
}
