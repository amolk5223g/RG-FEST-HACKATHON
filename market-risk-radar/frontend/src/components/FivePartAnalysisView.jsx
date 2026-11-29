import React, { useState } from 'react';
import { 
  Briefcase, TrendingUp, TrendingDown, ShieldAlert, ShieldCheck, 
  Sparkles, Layers, AlertTriangle, ArrowRight, CheckCircle2, 
  Lightbulb, RefreshCw, BarChart2 
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

export default function FivePartAnalysisView({ 
  report, 
  isLoading, 
  onRegenerate,
  userId = 'default_user' 
}) {
  const [activePart, setActivePart] = useState('all'); // 'all' | 1 | 2 | 3 | 4 | 5

  if (isLoading) {
    return (
      <div style={{
        background: '#FFFFFF',
        borderRadius: '24px',
        border: '1px solid #E9EDFF',
        padding: '36px',
        textAlign: 'center',
        marginTop: 'var(--space-md)'
      }}>
        <RefreshCw size={28} className="spin-animate" color="#5E3BDB" style={{ marginBottom: '12px' }} />
        <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#141B2B', margin: '0 0 6px' }}>
          Generating 5-Part Institutional AI Portfolio Analysis...
        </h3>
        <p style={{ fontSize: '13px', color: '#6B7280', margin: 0 }}>
          Synthesizing Yahoo Finance market quotes, FinBERT sentiment, and 2nd-order ripple cascades via Groq.
        </p>
      </div>
    );
  }

  if (!report) {
    return (
      <div style={{
        background: '#F9F9FF',
        borderRadius: '24px',
        border: '2px dashed #DCE2F7',
        padding: '32px',
        textAlign: 'center',
        marginTop: 'var(--space-md)'
      }}>
        <Sparkles size={28} color="#5E3BDB" style={{ marginBottom: '10px' }} />
        <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#141B2B', margin: '0 0 6px' }}>
          5-Part AI Portfolio Analysis Ready
        </h3>
        <p style={{ fontSize: '13px', color: '#6B7280', margin: '0 0 16px' }}>
          Click below to generate a deep-dive 5-section risk defence report powered by Groq and real-time market data.
        </p>
        <button
          onClick={onRegenerate}
          style={{
            padding: '10px 20px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
            color: '#FFFFFF',
            border: 'none',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(94, 59, 219, 0.25)'
          }}
        >
          <Sparkles size={16} /> Generate 5-Part Analysis
        </button>
      </div>
    );
  }

  const p1 = report.part1_overview || {};
  const p2 = report.part2_stock_analysis || [];
  const p3 = report.part3_risk_analysis || {};
  const p4 = report.part4_ai_suggestions || {};
  const p5 = report.part5_defence_report || {};

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '24px',
      border: '1px solid #E9EDFF',
      boxShadow: '0 8px 30px rgba(94, 59, 219, 0.08)',
      overflow: 'hidden',
      marginTop: 'var(--space-md)'
    }}>
      {/* Header with Navigation Pills */}
      <div style={{
        padding: '18px 24px',
        background: 'linear-gradient(135deg, #F9F9FF 0%, #FFFFFF 100%)',
        borderBottom: '1px solid #E9EDFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
            borderRadius: '12px',
            padding: '8px',
            color: '#FFFFFF'
          }}>
            <Sparkles size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: '17px', fontWeight: '700', color: '#141B2B', margin: 0 }}>
              5-Part AI Portfolio Defence Analysis
            </h2>
            <span style={{ fontSize: '12px', color: '#6B7280' }}>
              Enriched with live Yahoo Finance prices, FinBERT, and Groq LLM
            </span>
          </div>
        </div>

        <button
          onClick={onRegenerate}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 14px',
            borderRadius: '10px',
            border: '1px solid #DCE2F7',
            background: '#FFFFFF',
            color: '#5E3BDB',
            fontSize: '12px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={14} /> Refresh AI Report
        </button>
      </div>

      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* ================================================================== */}
        {/* PART 1: PORTFOLIO OVERVIEW */}
        {/* ================================================================== */}
        <div style={{
          background: '#F9F9FF',
          borderRadius: '18px',
          border: '1px solid #E9EDFF',
          padding: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              background: '#E6DEFF',
              color: '#5E3BDB',
              fontSize: '12px',
              fontWeight: '700'
            }}>
              Part 1 • Portfolio Overview
            </span>
            <div style={{ display: 'flex', gap: '12px', fontSize: '12.5px' }}>
              {p1.top_gainer && (
                <span style={{ color: '#15803D', fontWeight: '600' }}>
                  ▲ Top Gainer: {p1.top_gainer.ticker} ({p1.top_gainer.pnl_pct >= 0 ? `+${p1.top_gainer.pnl_pct}%` : `${p1.top_gainer.pnl_pct}%`})
                </span>
              )}
              {p1.top_laggard && (
                <span style={{ color: '#DC2626', fontWeight: '600' }}>
                  ▼ Top Laggard: {p1.top_laggard.ticker} ({p1.top_laggard.pnl_pct >= 0 ? `+${p1.top_laggard.pnl_pct}%` : `${p1.top_laggard.pnl_pct}%`})
                </span>
              )}
            </div>
          </div>

          <p style={{ fontSize: '13.5px', color: '#141B2B', lineHeight: '1.6', margin: '0 0 14px' }}>
            {p1.health_summary || "Portfolio metrics evaluated against current market conditions."}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
            <div style={{ background: '#FFFFFF', padding: '12px', borderRadius: '12px', border: '1px solid #E9EDFF' }}>
              <span style={{ fontSize: '11px', color: '#6B7280', display: 'block' }}>Total Invested</span>
              <span style={{ fontSize: '15px', fontWeight: '700', color: '#141B2B' }}>
                ₹{Number(p1.total_invested || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
            </div>
            <div style={{ background: '#FFFFFF', padding: '12px', borderRadius: '12px', border: '1px solid #E9EDFF' }}>
              <span style={{ fontSize: '11px', color: '#6B7280', display: 'block' }}>Current Valuation</span>
              <span style={{ fontSize: '15px', fontWeight: '700', color: '#5E3BDB' }}>
                ₹{Number(p1.current_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
            </div>
            <div style={{ background: '#FFFFFF', padding: '12px', borderRadius: '12px', border: '1px solid #E9EDFF' }}>
              <span style={{ fontSize: '11px', color: '#6B7280', display: 'block' }}>Net Unrealized P&L</span>
              <span style={{
                fontSize: '15px',
                fontWeight: '700',
                color: (p1.pnl || 0) >= 0 ? '#15803D' : '#DC2626'
              }}>
                {(p1.pnl || 0) >= 0 ? '+' : ''}₹{Number(p1.pnl || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })} ({p1.pnl_pct}%)
              </span>
            </div>
          </div>
        </div>

        {/* ================================================================== */}
        {/* PART 2: STOCK-WISE ANALYSIS */}
        {/* ================================================================== */}
        <div>
          <div style={{ marginBottom: '12px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              background: '#BAE6FD',
              color: '#0369A1',
              fontSize: '12px',
              fontWeight: '700'
            }}>
              Part 2 • Stock-Wise Performance & Sentiment
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#F9F9FF', borderBottom: '2px solid #E9EDFF', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px', color: '#484555' }}>Holding</th>
                  <th style={{ padding: '10px 12px', color: '#484555' }}>Sector</th>
                  <th style={{ padding: '10px 12px', color: '#484555' }}>Verdict</th>
                  <th style={{ padding: '10px 12px', color: '#484555' }}>P&L Summary</th>
                  <th style={{ padding: '10px 12px', color: '#484555' }}>FinBERT Sentiment</th>
                  <th style={{ padding: '10px 12px', color: '#484555' }}>Risk</th>
                  <th style={{ padding: '10px 12px', color: '#484555' }}>Actionable Insight</th>
                </tr>
              </thead>
              <tbody>
                {p2.map((s, idx) => {
                  const isHigh = s.risk_rating === 'HIGH';
                  const isMod = s.risk_rating === 'MODERATE';
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid #F1F3FF' }}>
                      <td style={{ padding: '10px 12px', fontWeight: '700', color: '#141B2B' }}>
                        <div>{s.ticker}</div>
                        <div style={{ fontSize: '11px', fontWeight: '400', color: '#6B7280' }}>{s.company_name}</div>
                      </td>
                      <td style={{ padding: '10px 12px', color: '#484555' }}>{s.sector}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: '700',
                          background: s.performance_verdict === 'OUTPERFORM' ? '#DCFCE7' : (s.performance_verdict === 'UNDERPERFORM' ? '#FEE2E2' : '#F1F3FF'),
                          color: s.performance_verdict === 'OUTPERFORM' ? '#15803D' : (s.performance_verdict === 'UNDERPERFORM' ? '#DC2626' : '#484555')
                        }}>
                          {s.performance_verdict}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: '600' }}>{s.pnl_summary}</td>
                      <td style={{ padding: '10px 12px', fontSize: '12px', color: '#484555' }}>{s.sentiment_impact}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: '700',
                          background: isHigh ? '#FEE2E2' : (isMod ? '#FEF3C7' : '#DCFCE7'),
                          color: isHigh ? '#DC2626' : (isMod ? '#B45309' : '#15803D')
                        }}>
                          {s.risk_rating}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: '12px', color: '#141B2B' }}>{s.actionable_insight}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ================================================================== */}
        {/* PART 3: PORTFOLIO RISK ANALYSIS */}
        {/* ================================================================== */}
        <div>
          <div style={{ marginBottom: '12px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              background: '#FEE2E2',
              color: '#DC2626',
              fontSize: '12px',
              fontWeight: '700'
            }}>
              Part 3 • Portfolio Risk & Concentration Audit
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            {/* Sector Concentration */}
            <div style={{ background: '#FAFBFD', padding: '16px', borderRadius: '16px', border: '1px solid #E9EDFF' }}>
              <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#141B2B', margin: '0 0 10px' }}>
                Sector Concentration
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(p3.sector_concentration || []).map((sec, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12.5px' }}>
                    <span style={{ color: '#484555' }}>{sec.sector}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontWeight: '700', color: '#141B2B' }}>{sec.weight_pct}%</span>
                      {sec.risk_level === 'Overconcentrated' && (
                        <span style={{ fontSize: '10px', background: '#FEE2E2', color: '#DC2626', padding: '1px 6px', borderRadius: '8px', fontWeight: '700' }}>
                          Overweight
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct & Ripple Warnings */}
            <div style={{ background: '#FAFBFD', padding: '16px', borderRadius: '16px', border: '1px solid #E9EDFF' }}>
              <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#141B2B', margin: '0 0 10px' }}>
                Active Headline & Ripple Shocks
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(p3.direct_headline_shocks || []).length > 0 ? (
                  p3.direct_headline_shocks.map((sh, idx) => (
                    <div key={idx} style={{ fontSize: '12px', color: '#DC2626', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                      <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{sh}</span>
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: '12px', color: '#15803D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={14} /> No direct headline impairment active.
                  </div>
                )}

                {(p3.ripple_contagion_risks || []).map((rip, idx) => (
                  <div key={idx} style={{ fontSize: '12px', color: '#B45309', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                    <Layers size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{rip}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================== */}
        {/* PART 4: AI PORTFOLIO SUGGESTIONS */}
        {/* ================================================================== */}
        <div style={{
          background: '#F0FDF4',
          borderRadius: '18px',
          border: '1px solid #BBF7D0',
          padding: '20px'
        }}>
          <div style={{ marginBottom: '14px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              background: '#DCFCE7',
              color: '#15803D',
              fontSize: '12px',
              fontWeight: '700'
            }}>
              Part 4 • AI Tactical Suggestions & Diversification
            </span>
          </div>

          <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#141B2B', margin: '0 0 10px' }}>
            Defensive Stocks to Research:
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px', marginBottom: '16px' }}>
            {(p4.suggested_stocks_to_research || []).map((item, idx) => (
              <div key={idx} style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #DCFCE7' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontWeight: '700', color: '#141B2B', fontSize: '14px' }}>
                    {item.company_name} ({item.ticker})
                  </span>
                  <span style={{ fontSize: '12px', color: '#15803D', fontWeight: '700' }}>
                    ₹{item.current_price}
                  </span>
                </div>
                <p style={{ fontSize: '12px', color: '#484555', margin: '0 0 6px', lineHeight: '1.4' }}>
                  {item.rationale}
                </p>
                <div style={{ fontSize: '11px', color: '#B45309' }}>
                  <strong>Monitor:</strong> {item.risks_to_monitor}
                </div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: '13px', color: '#15803D', background: '#FFFFFF', padding: '12px 16px', borderRadius: '12px', border: '1px solid #DCFCE7' }}>
            <strong>Diversification Rationale:</strong> {p4.diversification_rationale}
          </div>
        </div>

        {/* ================================================================== */}
        {/* PART 5: PORTFOLIO DEFENCE REPORT */}
        {/* ================================================================== */}
        <div style={{
          background: 'linear-gradient(135deg, #FAFBFD 0%, #FFFFFF 100%)',
          borderRadius: '18px',
          border: '1px solid #E9EDFF',
          padding: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              background: '#5E3BDB',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: '700'
            }}>
              Part 5 • Executive Portfolio Defence Report
            </span>

            <span style={{
              padding: '4px 12px',
              borderRadius: '14px',
              fontSize: '12px',
              fontWeight: '700',
              background: p5.risk_level === 'LOW' ? '#DCFCE7' : '#FEF3C7',
              color: p5.risk_level === 'LOW' ? '#15803D' : '#B45309'
            }}>
              Risk Tier: {p5.risk_level} ({p5.risk_score}%)
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E9EDFF' }}>
              <h5 style={{ fontSize: '12.5px', fontWeight: '700', color: '#15803D', margin: '0 0 8px' }}>
                Key Strengths
              </h5>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#484555' }}>
                {(p5.strengths || []).map((str, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>{str}</li>
                ))}
              </ul>
            </div>

            <div style={{ background: '#FFFFFF', padding: '14px', borderRadius: '12px', border: '1px solid #E9EDFF' }}>
              <h5 style={{ fontSize: '12.5px', fontWeight: '700', color: '#DC2626', margin: '0 0 8px' }}>
                Vulnerabilities & Weaknesses
              </h5>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#484555' }}>
                {(p5.weaknesses || []).map((wk, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>{wk}</li>
                ))}
              </ul>
            </div>
          </div>

          <div style={{ background: '#F1F3FF', padding: '14px 18px', borderRadius: '12px', marginBottom: '14px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#5E3BDB', marginBottom: '4px' }}>
              Options Hedging Strategy:
            </div>
            <div style={{ fontSize: '13px', color: '#141B2B', lineHeight: '1.5' }}>
              {p5.hedging_tactics}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: '#6B7280', marginBottom: '6px' }}>
              Executive Action Plan:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {(p5.executive_action_plan || []).map((step, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#141B2B' }}>
                  <span style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: '#5E3BDB',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: '700',
                    flexShrink: 0
                  }}>
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
