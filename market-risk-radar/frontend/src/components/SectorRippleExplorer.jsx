import React, { useState } from 'react';
import { Cpu, ArrowRight, AlertTriangle, Layers, Zap, Info } from 'lucide-react';

const SECTOR_DATA = [
  {
    name: 'Aviation',
    primaryTickers: ['INDIGO.NS', 'SPICEJET.BO'],
    riskRating: 'High Vulnerability',
    riskClass: 'crimson',
    description: 'Commercial passenger airlines and aviation infrastructure.',
    drivers: ['Aviation Turbine Fuel (ATF)', 'Crude Oil', 'Aircraft Lease Rates in USD', 'DGCA Regulatory Audits'],
    rippleMechanism: 'ATF accounts for 38-42% of airline operating costs. Crude spikes directly erode gross margins and cash flow even during peak load factors.'
  },
  {
    name: 'Energy & Retail',
    primaryTickers: ['RELIANCE.NS', 'ONGC.NS', 'BPCL.NS'],
    riskRating: 'Medium-High Volatility',
    riskClass: 'amber',
    description: 'Petroleum exploration, downstream refining, telecommunications, and organized retail.',
    drivers: ['Brent Crude Benchmark', 'Gross Refining Margins (GRM)', 'Windfall Taxes', 'Retail Footfall'],
    rippleMechanism: 'Upstream exploration (ONGC) gains from crude spikes, whereas OMC refiners face subsidy/marketing margin compressions.'
  },
  {
    name: 'IT Services',
    primaryTickers: ['TCS.NS', 'INFY.NS', 'WIPRO.NS', 'HCLTECH.NS', 'TECHM.NS'],
    riskRating: 'Moderate Vulnerability',
    riskClass: 'blue',
    description: 'Software exporters, cloud architects, and enterprise digital engineering consulting.',
    drivers: ['US Enterprise Tech Spend', 'BFSI Client Budgets', 'USD-INR Exchange Rate', 'AI Transformation Deals'],
    rippleMechanism: 'Over 50% of revenue originates from North American BFSI clients. US financial stress or rate freezes directly delay discretionary IT contract signings.'
  },
  {
    name: 'Auto & EV',
    primaryTickers: ['TATAMOTORS.NS', 'MARUTI.NS', 'M&M.NS'],
    riskRating: 'Medium Vulnerability',
    riskClass: 'amber',
    description: 'Passenger vehicles, commercial trucks, utility vehicles, and electric vehicle mobility.',
    drivers: ['Auto Loan Interest Rates', 'Semiconductor Supply', 'Steel & Aluminum Costs', 'Lithium Battery Pack Pricing'],
    rippleMechanism: 'Higher bank repo rates increase auto loan EMIs, depressing showroom footfalls, while chip shortages halt second-shift assembly lines.'
  },
  {
    name: 'Banking & Finance',
    primaryTickers: ['HDFCBANK.NS', 'ICICIBANK.NS', 'SBIN.NS', 'KOTAKBANK.NS'],
    riskRating: 'Systemic Pivot',
    riskClass: 'emerald',
    description: 'Scheduled commercial banks, retail mortgage lending, and institutional corporate credit.',
    drivers: ['RBI Repo Rate', 'Net Interest Margins (NIM)', 'Gross NPAs', 'Credit Growth Momentum'],
    rippleMechanism: 'Repo rate moves directly recalibrate deposit costs and loan yield spreads, rippling across consumer credit and corporate debt capacity.'
  }
];

const MACRO_DOMINO_CHAINS = [
  {
    theme: 'Crude Oil & Aviation Fuel Spikes',
    trigger: 'Geopolitical Tanker Stoppage / OPEC+ Output Cut',
    intermediary: 'Brent Crude Surges past $90 -> Domestic ATF revised up 12%',
    dominoTickers: ['INDIGO.NS', 'SPICEJET.BO', 'BPCL.NS'],
    beneficiaryTickers: ['ONGC.NS', 'RELIANCE.NS'],
    sampleHeadline: 'Brent crude surges 8% to $94 as Red Sea tanker attacks trigger global fuel supply shock'
  },
  {
    theme: 'Monetary Policy Rate Tightening',
    trigger: 'RBI Hikes Repo Rate by 25-50 bps due to Food/Fuel Inflation',
    intermediary: 'Commercial Loan Rates Rise -> Auto/Home EMIs Increase',
    dominoTickers: ['MARUTI.NS', 'TATAMOTORS.NS', 'HDFCBANK.NS'],
    beneficiaryTickers: [],
    sampleHeadline: 'RBI monetary committee signals extended high-rate regime to curb inflation pressures'
  },
  {
    theme: 'US Enterprise Tech Spend Freeze',
    trigger: 'Wall Street Banking Cutbacks & Tech Layoffs in North America',
    intermediary: 'Discretionary Cloud Consulting & IT Contracts Delayed',
    dominoTickers: ['TCS.NS', 'INFY.NS', 'WIPRO.NS', 'HCLTECH.NS'],
    beneficiaryTickers: [],
    sampleHeadline: 'US enterprise tech budget cuts lead to contract renegotiation requests for tier-1 Indian IT exporters'
  },
  {
    theme: 'Semiconductor Microchip & Battery Disruption',
    trigger: 'Global Wafer Fab Bottlenecks / Lithium Raw Material Export Bans',
    intermediary: 'Component Shortage Halts Production Lines & Extends Waiting Periods',
    dominoTickers: ['TATAMOTORS.NS', 'MARUTI.NS', 'M&M.NS'],
    beneficiaryTickers: [],
    sampleHeadline: 'Automakers face acute microchip shortage forcing second-shift assembly shutdown'
  }
];

export default function SectorRippleExplorer({ onSimulateScenario }) {
  const [selectedSector, setSelectedSector] = useState(SECTOR_DATA[0]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      {/* Intro Header */}
      <div className="card-elevated" style={{ padding: 'var(--space-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <Cpu size={20} color="var(--accent-electric)" />
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
            2nd-Order Sector Ripple & Domino Contagion Engine
          </h2>
        </div>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Traditional financial feeds only tag companies explicitly named in a headline.
          MarketPulse Risk Radar's <strong>Ripple Engine</strong> traverses cross-sector supply chains, input cost dependencies,
          and macroeconomic linkages to identify <strong>2nd-order collateral casualties</strong> before price shock transmission occurs.
        </p>
      </div>

      {/* Sector Cards Grid */}
      <div>
        <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 'var(--space-md)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
          Monitored Sectors & Structural Vulnerabilities
        </h3>
        <div className="ripple-explorer-grid">
          {SECTOR_DATA.map((s) => (
            <div
              key={s.name}
              className="ripple-sector-card"
              style={{
                cursor: 'pointer',
                borderColor: selectedSector.name === s.name ? 'var(--accent-electric)' : 'var(--border-subtle)',
                boxShadow: selectedSector.name === s.name ? 'var(--shadow-glow-blue)' : 'none'
              }}
              onClick={() => setSelectedSector(s)}
            >
              <div className="sector-card-top">
                <span className="sector-card-title">{s.name}</span>
                <span className={`severity-score-badge ${s.riskClass === 'crimson' ? 'high' : s.riskClass === 'amber' ? 'medium' : 'low'}`}>
                  {s.riskRating}
                </span>
              </div>

              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{s.description}</p>

              <div>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Primary Tickers: </span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                  {s.primaryTickers.map((t) => (
                    <span key={t} className="entity-pill">{t}</span>
                  ))}
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-electric)', display: 'block', marginBottom: '2px' }}>
                  Contagion Transmission:
                </span>
                <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {s.rippleMechanism}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Macro Domino Cascade Visualizer */}
      <div className="card-elevated" style={{ padding: 'var(--space-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="var(--accent-electric)" />
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Interactive Macro Domino Transmission Paths
            </h3>
          </div>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
            Click 'Simulate in Terminal' to run live FinBERT analysis
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          {MACRO_DOMINO_CHAINS.map((chain, idx) => (
            <div key={idx} className="macro-domino-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#93C5FD' }}>
                  {chain.theme}
                </span>
                {onSimulateScenario && (
                  <button
                    className="demo-chip-btn"
                    onClick={() => onSimulateScenario(chain.sampleHeadline)}
                    style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60A5FA', borderColor: 'rgba(59, 130, 246, 0.4)' }}
                  >
                    <Zap size={11} style={{ display: 'inline', marginRight: 4 }} />
                    Simulate in Terminal
                  </button>
                )}
              </div>

              {/* Visual Flow Row */}
              <div className="domino-flow-row">
                <div className="domino-step">
                  <span style={{ color: 'var(--text-muted)', fontSize: '10px', display: 'block' }}>Trigger</span>
                  {chain.trigger}
                </div>

                <ArrowRight size={16} className="domino-arrow" />

                <div className="domino-step">
                  <span style={{ color: 'var(--text-muted)', fontSize: '10px', display: 'block' }}>Transmission Channel</span>
                  {chain.intermediary}
                </div>

                <ArrowRight size={16} className="domino-arrow" />

                <div className="domino-step" style={{ borderColor: 'var(--color-crimson-border)', background: 'rgba(239, 68, 68, 0.1)' }}>
                  <span style={{ color: '#FCA5A5', fontSize: '10px', display: 'block' }}>Vulnerable Domino Tickers</span>
                  {chain.dominoTickers.join(', ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
