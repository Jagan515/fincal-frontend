import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  return (
    <div>
      <div className="page-hero" style={{ padding: '80px 24px 72px' }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>📈</div>
        <h1>Plan Your <span>Retirement</span> Today</h1>
        <p style={{ marginBottom: 32 }}>
          Step-up SIP calculator with inflation adjustment, real corpus projection, year-by-year breakdown, PDF export, and email report.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/calculator" className="btn btn-primary btn-lg">🔢 Start Calculating</Link>
          {!user && <Link to="/register" className="btn btn-outline btn-lg">📧 Sign Up for Email Reports</Link>}
        </div>
      </div>

      <div className="page" style={{ maxWidth: 900 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20 }}>
          {[
            { icon: '📊', title: 'Nominal Corpus', desc: 'Actual rupees using the growing annuity formula: P×12×[(1+r)^N−(1+g)^N]/(r−g)' },
            { icon: '💰', title: 'Real Corpus', desc: 'Inflation-adjusted value in today\'s purchasing power: Nominal ÷ (1+i)^N' },
            { icon: '🏖️', title: 'Monthly Income', desc: 'Estimated monthly retirement income using safe withdrawal rate on real corpus' },
            { icon: '📅', title: 'Year-by-Year Table', desc: 'Complete breakdown of corpus, investment, and wealth gained every year' },
            { icon: '📄', title: 'PDF Export', desc: 'Download a detailed professional report of your retirement plan' },
            { icon: '📧', title: 'Email Report', desc: 'Login and get your full report delivered to your inbox instantly' },
          ].map(f => (
            <div className="card" key={f.title} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>{f.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8, color: '#0f2544' }}>{f.title}</div>
              <div style={{ fontSize: 14, color: '#64748b', lineHeight: 1.6 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
