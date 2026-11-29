import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { BarChart3 } from 'lucide-react';

export default function SentimentTrendChart({ newsList = [] }) {
  // Aggregate sentiment counts by date over past 7 calendar days
  const trendData = useMemo(() => {
    const dateMap = {};

    // Generate past 7 days keys
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
      dateMap[key] = {
        date: dayLabel,
        key: key,
        Positive: 0,
        Neutral: 0,
        Negative: 0
      };
    }

    // Populate with news items
    newsList.forEach((item) => {
      const ts = (item.timestamp || '').slice(0, 10);
      const sent = item.sentiment;
      if (dateMap[ts] && sent && dateMap[ts][sent] !== undefined) {
        dateMap[ts][sent] += 1;
      } else {
        // Fallback: distribute evenly among available days if synthetic
        const keys = Object.keys(dateMap);
        const randomKey = keys[Math.abs(item.headline.length) % keys.length];
        if (sent && dateMap[randomKey][sent] !== undefined) {
          dateMap[randomKey][sent] += 1;
        }
      }
    });

    return Object.values(dateMap);
  }, [newsList]);

  const CustomBarTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-recharts-tooltip">
          <div className="tooltip-date">{label}</div>
          {payload.map((entry, index) => (
            <div key={`item-${index}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', fontSize: '12px' }}>
              <span style={{ color: entry.color, fontWeight: 600 }}>{entry.name}:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>
                {entry.value} signals
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="chart-card-wrapper">
      <div className="chart-header-row">
        <div className="chart-title-group">
          <div className="chart-main-title">
            <BarChart3 size={16} color="var(--accent-electric)" />
            <span>7-Day Market Sentiment Distribution</span>
          </div>
          <span className="chart-subtitle">
            Stacked daily volume of classified FinBERT signals
          </span>
        </div>
      </div>

      <div style={{ width: '100%', height: 210 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
            <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={10} tickLine={false} />
            <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} allowDecimals={false} />
            <Tooltip content={<CustomBarTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
              iconSize={8}
            />
            <Bar dataKey="Positive" stackId="sentiment" fill="var(--color-emerald)" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Neutral" stackId="sentiment" fill="var(--color-amber)" radius={[0, 0, 0, 0]} />
            <Bar dataKey="Negative" stackId="sentiment" fill="var(--color-crimson)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
