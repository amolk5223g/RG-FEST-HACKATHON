import React from 'react';
import { Newspaper, AlertOctagon, TrendingDown, Eye } from 'lucide-react';

export default function KPIRow({ kpis }) {
  const totalNews = kpis?.total_news_analyzed ?? 30;
  const highRisk = kpis?.high_risk_signals ?? 10;
  const vulnerableSector = kpis?.most_vulnerable_sector ?? 'Aviation';
  const watchlistCount = kpis?.watchlist_coverage ?? 5;

  return (
    <div className="kpi-grid">
      <div className="kpi-card blue">
        <div className="kpi-top">
          <span className="kpi-label">Total News Analyzed</span>
          <div className="kpi-icon-wrap">
            <Newspaper size={16} />
          </div>
        </div>
        <div className="kpi-value">{totalNews}</div>
        <div className="kpi-subtext">FinBERT real-time inference stream</div>
      </div>

      <div className="kpi-card crimson">
        <div className="kpi-top">
          <span className="kpi-label">High-Risk Signals</span>
          <div className="kpi-icon-wrap">
            <AlertOctagon size={16} />
          </div>
        </div>
        <div className="kpi-value">{highRisk}</div>
        <div className="kpi-subtext">Severity score ≥ 6.0 with Negative sentiment</div>
      </div>

      <div className="kpi-card amber">
        <div className="kpi-top">
          <span className="kpi-label">Most Vulnerable Sector</span>
          <div className="kpi-icon-wrap">
            <TrendingDown size={16} />
          </div>
        </div>
        <div className="kpi-value" style={{ fontSize: '20px' }}>{vulnerableSector}</div>
        <div className="kpi-subtext">Highest aggregate supply & cost contagion</div>
      </div>

      <div className="kpi-card emerald">
        <div className="kpi-top">
          <span className="kpi-label">Watchlist Coverage</span>
          <div className="kpi-icon-wrap">
            <Eye size={16} />
          </div>
        </div>
        <div className="kpi-value">{watchlistCount}</div>
        <div className="kpi-subtext">Active stocks with calibrated alert sliders</div>
      </div>
    </div>
  );
}
