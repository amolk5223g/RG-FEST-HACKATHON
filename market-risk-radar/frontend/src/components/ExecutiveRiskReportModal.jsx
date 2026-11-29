import React from 'react';
import { Printer, X, ShieldAlert, ShieldCheck, AlertTriangle, FileSpreadsheet, Sparkles, Building2, Flame } from 'lucide-react';

export default function ExecutiveRiskReportModal({ isOpen, onClose, data, isStressed, stressResult }) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="report-modal-overlay">
      <div className="report-modal-container">
        {/* Modal Toolbar (hidden when printing) */}
        <div className="report-modal-toolbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Printer size={18} color="#5E3BDB" />
            <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Institutional CRO Executive Risk Dossier
            </span>
            <span style={{ fontSize: '11px', background: '#E9EDFF', color: '#5E3BDB', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
              Print & PDF Ready
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button className="report-print-btn" onClick={handlePrint}>
              <Printer size={15} />
              Print / Save as PDF
            </button>
            <button className="report-close-btn" onClick={onClose} aria-label="Close report">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div className="report-document-sheet" id="printable-cro-report">
          {/* Document Header */}
          <div className="report-doc-header">
            <div className="report-brand">
              <div className="report-logo-circle">
                <ShieldAlert size={24} color="#5E3BDB" />
              </div>
              <div>
                <h1 className="report-title">MARKETPULSE RISK RADAR</h1>
                <p className="report-subtitle">INSTITUTIONAL PORTFOLIO DEFENSE & CHIEF RISK OFFICER (CRO) DOSSIER</p>
              </div>
            </div>
            <div className="report-meta-box">
              <div><strong>Generated:</strong> {currentDate}</div>
              <div><strong>Account ID:</strong> AMOL-INST-01</div>
              <div><strong>Execution Mode:</strong> {isStressed ? 'SIMULATED STRESS TEST' : 'LIVE MARKET BASELINE'}</div>
              <div><strong>Classification:</strong> STRICTLY CONFIDENTIAL</div>
            </div>
          </div>

          {/* Executive KPI Summary Ribbon */}
          <div className="report-kpi-ribbon">
            <div className="report-kpi-tile">
              <span className="report-tile-label">Total Invested</span>
              <span className="report-tile-val">₹{data.total_invested?.toLocaleString()}</span>
              <span className="report-tile-sub">Across {data.total_holdings_count || 0} holdings</span>
            </div>

            <div className="report-kpi-tile">
              <span className="report-tile-label">Current Valuation</span>
              <span className="report-tile-val">₹{data.total_current_value?.toLocaleString()}</span>
              <span className={`report-tile-sub ${data.portfolio_pnl >= 0 ? 'color-green' : 'color-red'}`}>
                {data.portfolio_pnl >= 0 ? `+₹${data.portfolio_pnl.toLocaleString()}` : `-₹${Math.abs(data.portfolio_pnl).toLocaleString()}`} ({data.portfolio_pnl_pct}%)
              </span>
            </div>

            <div className="report-kpi-tile highlight">
              <span className="report-tile-label">Risk Exposure Score</span>
              <span className="report-tile-val" style={{ color: data.risk_exposure_score > 40 ? '#DC2626' : '#15803D' }}>
                {data.risk_exposure_score}%
              </span>
              <span className="report-tile-sub font-bold">{data.exposure_tier} EXPOSURE</span>
            </div>

            <div className="report-kpi-tile">
              <span className="report-tile-label">Capital At-Risk</span>
              <span className="report-tile-val" style={{ color: '#DC2626' }}>₹{data.at_risk_capital?.toLocaleString()}</span>
              <span className="report-tile-sub">Direct: ₹{data.direct_risk_capital?.toLocaleString()}</span>
            </div>

            <div className="report-kpi-tile">
              <span className="report-tile-label">Sheltered Capital</span>
              <span className="report-tile-val" style={{ color: '#15803D' }}>₹{data.safe_capital?.toLocaleString()}</span>
              <span className="report-tile-sub">Safe & Insulated</span>
            </div>
          </div>

          {/* Macro Shock Simulation Dossier (if active) */}
          {isStressed && stressResult && (
            <div className="report-stress-box">
              <div className="report-stress-title">
                <Flame size={16} color="#DC2626" />
                <span>ACTIVE STRESS SIMULATION: {stressResult.scenario_info?.title}</span>
              </div>
              <p style={{ margin: '4px 0 8px 0', fontSize: '11px', color: '#4B5563', lineHeight: 1.45 }}>
                <strong>Domino Transmission: </strong>{stressResult.scenario_info?.shock_narrative}
              </p>
              <div className="report-stress-metrics">
                <div>Score Delta: <strong>+{stressResult.delta_risk_score}%</strong></div>
                <div>Capital Vulnerability Delta: <strong>+₹{stressResult.delta_at_risk_capital?.toLocaleString()}</strong></div>
                <div>95% 1-Day VaR Shock: <strong>-{stressResult.estimated_drawdown_pct}% (₹{stressResult.estimated_drawdown_amount?.toLocaleString()})</strong></div>
              </div>
            </div>
          )}

          {/* CRO Tactical Directive */}
          <div className="report-cro-directive">
            <div className="report-directive-header">
              <Sparkles size={16} color="#5E3BDB" />
              <span>CHIEF RISK OFFICER (CRO) HEDGING & DEFENSE PROTOCOL (GEMINI AI)</span>
            </div>
            <p className="report-directive-body">
              {data.executive_hedging_advice || 'Maintain diversified portfolio allocations and monitor sector contagion alerts.'}
            </p>
          </div>

          {/* Holdings Audit Table */}
          <div className="report-table-wrapper">
            <h3 style={{ fontSize: '12.5px', fontWeight: 800, color: '#111827', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Holdings Defense & Capital Allocation Audit
            </h3>
            <table className="report-print-table">
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Company / Sector</th>
                  <th>Quantity</th>
                  <th>Avg Buy</th>
                  <th>Current</th>
                  <th>Invested</th>
                  <th>Valuation</th>
                  <th>P&L</th>
                  <th>Risk Status</th>
                  <th>At-Risk (₹)</th>
                </tr>
              </thead>
              <tbody>
                {(data.holdings || []).map((h, i) => (
                  <tr key={i}>
                    <td><strong>{h.ticker}</strong></td>
                    <td>{h.company_name} ({h.sector})</td>
                    <td>{h.quantity}</td>
                    <td>₹{h.buy_price.toLocaleString()}</td>
                    <td>₹{h.current_price.toLocaleString()}</td>
                    <td>₹{h.invested_amount.toLocaleString()}</td>
                    <td>₹{h.current_value.toLocaleString()}</td>
                    <td style={{ color: h.pnl >= 0 ? '#15803D' : '#DC2626', fontWeight: 600 }}>
                      {h.pnl >= 0 ? `+${h.pnl_pct}%` : `${h.pnl_pct}%`}
                    </td>
                    <td>
                      <span className={`print-badge ${h.exposure_status === 'DIRECT_HIGH_RISK' ? 'high' : h.exposure_status === 'RIPPLE_CONTAGION' ? 'ripple' : 'safe'}`}>
                        {h.exposure_status === 'DIRECT_HIGH_RISK' ? 'Direct Shock' : h.exposure_status === 'RIPPLE_CONTAGION' ? 'Ripple' : 'Safe'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: h.at_risk_capital > 0 ? '#DC2626' : '#15803D' }}>
                      {h.at_risk_capital > 0 ? `₹${h.at_risk_capital.toLocaleString()}` : '₹0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Signature & Disclaimer Footer */}
          <div className="report-footer">
            <div className="report-disclaimer">
              <strong>DISCLAIMER:</strong> This report is generated by MarketPulse AI Risk Radar for institutional informational and simulation purposes only. Past performance does not guarantee future results. Value-at-Risk (VaR) and correlation figures represent algorithmic estimates.
            </div>
            <div className="report-sign-row">
              <div className="sign-box">
                <div className="sign-line"></div>
                <span>Prepared by: MarketPulse AI Engine</span>
              </div>
              <div className="sign-box">
                <div className="sign-line"></div>
                <span>Approved by: Chief Risk Officer (CRO)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
