import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/format';
import { generatePDF } from '../utils/pdfExport';

const DEFAULT_INPUTS = {
  currentAge: 30,
  retirementAge: 60,
  monthlyInvestment: 10000,
  stepUpRate: 10,
  annualReturn: 12,
  expenseRatio: 1,
  inflation: 6,
  withdrawalType: 'amount',
  withdrawalValue: 40000,
  withdrawalFrequency: 'monthly',
};

const SCENARIOS = {
  conservative: { 
    label: 'Conservative', 
    return: 8, 
    ratio: 0.5,
    hint: 'Safe like Bank FDs & Gold. Low risk, steady growth.'
  },
  moderate: { 
    label: 'Moderate', 
    return: 10, 
    ratio: 1,
    hint: 'Mix of safety & growth. Good balance for 10+ years.'
  },
  aggressive: { 
    label: 'Aggressive', 
    return: 13, 
    ratio: 1.5,
    hint: 'High risk (Equity/Stocks). Can build massive wealth but has ups & downs.'
  },
};

const DEFINITIONS = {
  currentAge: "Your age today.",
  retirementAge: "The age when you want to stop working and live off savings.",
  monthlyInvestment: "How much you save every month (SIP).",
  stepUpRate: "Badhat - Increasing your savings by this % every year as your salary grows.",
  annualReturn: "The interest your money earns every year.",
  expenseRatio: "The small fee you pay to brokers or banks to manage your money.",
  inflation: "Mehngai - The rate at which prices of milk, petrol, and rent increase every year.",
  withdrawalStrategy: "How you plan to take money out to live your life after retirement.",
  nominalCorpus: "Total cash in hand at retirement. This is the actual number you see in your bank account.",
  realCorpus: "What your savings are worth in today's money. This tells you if you can still buy the same lifestyle.",
  longevity: "The estimated number of years your money will last before hitting zero.",
};

export default function Calculator() {
  const { user, token } = useAuth();
  const [inputs, setInputs] = useState(DEFAULT_INPUTS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailMsg, setEmailMsg] = useState('');

  useEffect(() => {
    const fetchDefaults = async () => {
      try {
        const { data } = await axios.get('/api/market/defaults');
        if (data) {
          setInputs(prev => ({
            ...prev,
            inflation: data.inflation ?? prev.inflation,
            annualReturn: data.annualReturn ?? prev.annualReturn,
            stepUpRate: data.stepUpRate ?? prev.stepUpRate,
            withdrawalValue: prev.withdrawalType === 'percent' ? (data.withdrawalRate || 4) : prev.withdrawalValue
          }));
        }
      } catch (err) {
        console.error('Failed to fetch market defaults:', err);
      }
    };
    fetchDefaults();
  }, []);

  const years = (parseInt(inputs.retirementAge) || 0) - (parseInt(inputs.currentAge) || 0);
  const netReturn = (parseFloat(inputs.annualReturn) || 0) - (parseFloat(inputs.expenseRatio) || 0);

  const getFutureMonthlyValue = () => {
    const val = parseFloat(inputs.withdrawalValue) || 0;
    const monthlyVal = inputs.withdrawalFrequency === 'monthly' ? val : val / 12;
    if (inputs.withdrawalType === 'percent') return null;
    const futureVal = monthlyVal * Math.pow(1 + (parseFloat(inputs.inflation)/100), years);
    return Math.round(futureVal);
  };

  const handleScenario = (s) => {
    setInputs(prev => ({
      ...prev,
      annualReturn: SCENARIOS[s].return,
      expenseRatio: SCENARIOS[s].ratio
    }));
    setResult(null);
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setInputs(prev => {
      const next = { ...prev, [name]: value };
      if (name === 'withdrawalType') {
        next.withdrawalValue = value === 'percent' ? 4 : 40000;
      }
      return next;
    });
    setResult(null);
    setError('');
  };

  const handleCalculate = async e => {
    if (e) e.preventDefault();
    setError('');
    if (years <= 0) { setError('Retirement age must be greater than current age.'); return; }
    setLoading(true);
    try {
      const payload = {
        ...inputs,
        monthlyInvestment: Number(inputs.monthlyInvestment),
        stepUpRate: Number(inputs.stepUpRate),
        annualReturn: Number(inputs.annualReturn),
        expenseRatio: Number(inputs.expenseRatio),
        inflation: Number(inputs.inflation),
        withdrawalValue: Number(inputs.withdrawalValue),
        years: Number(years),
      };

      const { data } = await axios.post('/api/calculate', payload);
      data.yearlyData = data.yearlyData.map(row => ({
        ...row,
        age: (parseInt(inputs.currentAge) || 0) + (row.year || 0),
      }));
      setResult(data);
      setTimeout(() => {
        const el = document.getElementById('results-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      setError(err.response?.data?.message || 'Calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePDF = () => {
    if (!result) return;
    generatePDF(result, inputs, user?.name || 'Valued User');
  };

  const handleEmail = async () => {
    if (!result) return;
    setEmailLoading(true);
    try {
      await axios.post('/api/email/send',
        { results: result.results, inputs: result.inputs, yearlyData: result.yearlyData },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEmailMsg(`✅ Report sent to ${user?.email}`);
    } catch (err) {
      setEmailMsg('❌ Failed to send email');
    } finally {
      setEmailLoading(false);
    }
  };

  const chartData = result?.yearlyData?.map(row => ({
    year: `Age ${row.age}`,
    'Nominal Corpus': row.nominalCorpus,
    'Real Corpus': row.realCorpus,
  })) || [];

  const formatYAxis = (val) => {
    if (val >= 1e7) return (val / 1e7).toFixed(1) + 'Cr';
    if (val >= 1e5) return (val / 1e5).toFixed(0) + 'L';
    if (val >= 1e3) return (val / 1e3).toFixed(0) + 'K';
    return val;
  };

  const InfoLabel = ({ text, tooltip, required = false }) => (
    <label className="form-label" title={tooltip} style={{ cursor: 'help', display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ opacity: 0.6, fontSize: 14 }}>ⓘ</span>
      <span>{text}{required && <span style={{color: 'red'}}>*</span>}</span>
    </label>
  );

  return (
    <div className="animate-in">
      <div className="page-hero">
        <h1>Professional <span>Retirement</span> Visualizer</h1>
        <p>Start your journey to financial freedom. Hover over the ⓘ icons to learn more.</p>
      </div>

      <div className="page">
        <div className="card">
          <div style={{ marginBottom: 32, textAlign: 'center' }}>
            <InfoLabel text="Select Your Investment Style" tooltip="Pick a plan based on how much risk you want to take." />
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 12 }}>
              {Object.keys(SCENARIOS).map(s => (
                <button 
                  key={s}
                  type="button"
                  title={SCENARIOS[s].hint}
                  className={`btn btn-sm ${Number(inputs.annualReturn) === SCENARIOS[s].return ? 'btn-primary' : 'btn-outline'}`}
                  style={{ borderRadius: 12, boxShadow: 'none', border: '1.5px solid #e2e8f0', color: Number(inputs.annualReturn) === SCENARIOS[s].return ? '#fff' : '#64748b' }}
                  onClick={() => handleScenario(s)}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700 }}>{SCENARIOS[s].label}</span>
                    <span style={{ fontSize: 10, opacity: 0.8 }}>{SCENARIOS[s].return}% Return</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCalculate}>
            <div className="form-grid">
              <div className="input-section">
                <div className="input-section-title">Timeline</div>
                <div className="form-group">
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{flex: 1}}>
                      <InfoLabel text="Current Age" tooltip={DEFINITIONS.currentAge} />
                      <input className="form-input" type="number" name="currentAge" value={inputs.currentAge} onChange={handleChange} required />
                    </div>
                    <div style={{flex: 1}}>
                      <InfoLabel text="Retiring At" tooltip={DEFINITIONS.retirementAge} />
                      <input className="form-input" type="number" name="retirementAge" value={inputs.retirementAge} onChange={handleChange} required />
                    </div>
                  </div>
                </div>
                <div className="form-group" style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{flex: 1}}>
                      <InfoLabel text="Monthly SIP (₹)" tooltip={DEFINITIONS.monthlyInvestment} />
                      <input className="form-input" type="number" name="monthlyInvestment" value={inputs.monthlyInvestment} onChange={handleChange} required />
                    </div>
                    <div style={{flex: 1}}>
                      <InfoLabel text="Step-Up SIP (%)" tooltip={DEFINITIONS.stepUpRate} />
                      <input className="form-input" type="number" name="stepUpRate" value={inputs.stepUpRate} onChange={handleChange} required />
                    </div>
                  </div>
                </div>
              </div>

              <div className="input-section">
                <div className="input-section-title">Market Assumptions</div>
                <div className="form-group">
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{flex: 1}}>
                      <InfoLabel text="Profit (Return %)" tooltip={DEFINITIONS.annualReturn} />
                      <input className="form-input" type="number" name="annualReturn" value={inputs.annualReturn} onChange={handleChange} required />
                    </div>
                    <div style={{flex: 1}}>
                      <InfoLabel text="Fees (Cost %)" tooltip={DEFINITIONS.expenseRatio} />
                      <input className="form-input" type="number" name="expenseRatio" value={inputs.expenseRatio} onChange={handleChange} required />
                    </div>
                  </div>
                  <span className="form-hint">Final growth after fees: <strong>{netReturn.toFixed(1)}%</strong></span>
                </div>
                <div className="form-group" style={{ marginTop: 16 }}>
                  <InfoLabel text="Mehngai (Inflation %)" tooltip={DEFINITIONS.inflation} />
                  <input className="form-input" type="number" name="inflation" value={inputs.inflation} onChange={handleChange} required />
                </div>
              </div>
            </div>

            <div className="input-section" style={{ marginTop: 24, background: '#f8fafc', border: '2px dashed #e2e8f0' }}>
              <div className="input-section-title" style={{ color: '#7c3aed' }}>
                <InfoLabel text="Withdrawal Strategy (Life After Work)" tooltip={DEFINITIONS.withdrawalStrategy} />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <InfoLabel text="How to take money?" tooltip="Choose between a fixed Monthly Salary or a % of your wealth." />
                  <div style={{ display: 'flex', gap: 12 }}>
                    <select className="form-input" name="withdrawalType" value={inputs.withdrawalType} onChange={handleChange}>
                      <option value="amount">Fixed Monthly Salary</option>
                      <option value="percent">Percentage (%)</option>
                    </select>
                    <select className="form-input" name="withdrawalFrequency" value={inputs.withdrawalFrequency} onChange={handleChange}>
                      <option value="monthly">Monthly</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <InfoLabel text={`Amount you want ${inputs.withdrawalFrequency}`} tooltip="Enter the amount you need to live comfortably in today's terms." />
                  <input className="form-input" type="number" name="withdrawalValue" value={inputs.withdrawalValue} onChange={handleChange} required />
                  {inputs.withdrawalType === 'amount' && (
                    <div className="animate-in" style={{ marginTop: 8, padding: '8px 12px', background: '#eff6ff', borderRadius: 8, border: '1px solid #dbeafe' }}>
                      <span style={{ fontSize: 12, color: '#1e40af', lineHeight: 1.4 }}>
                        💡 <strong>Inflation Check:</strong> ₹{Number(inputs.withdrawalValue).toLocaleString('en-IN')} today is equal to <strong>₹{Number(getFutureMonthlyValue()).toLocaleString('en-IN')}</strong> per month in {years} years.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ marginTop: 32, display: 'flex', gap: 16, justifyContent: 'center' }}>
              <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ minWidth: 260 }}>
                {loading ? '⏳ Generating Scenarios...' : '🔢 Analyze My Strategy'}
              </button>
            </div>
          </form>
          
          <p style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', marginTop: 24, padding: '0 20px' }}>
            ⚠️ <strong>Note:</strong> Share market returns and inflation change every year. This is an estimate to help you plan, not a guarantee of future wealth.
          </p>
        </div>

        {result && (
          <div id="results-section" className="animate-in" style={{ marginTop: 64 }}>
            <div className="section-title">📊 Your Strategic Retirement Report</div>
            
            <div className="result-grid">
              <div className="result-card blue" title={DEFINITIONS.nominalCorpus} style={{ cursor: 'help' }}>
                <div className="result-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ opacity: 0.6 }}>ⓘ</span>
                  <span>Total Cash in Hand</span>
                </div>
                <div className="result-value blue">{formatINR(result.results.nominalCorpus)}</div>
                <div className="result-sub">Actual amount in {years} years</div>
              </div>
              <div className="result-card green" title={DEFINITIONS.realCorpus} style={{ cursor: 'help' }}>
                <div className="result-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ opacity: 0.6 }}>ⓘ</span>
                  <span>Value in Today's Terms</span>
                </div>
                <div className="result-value green">{formatINR(result.results.realCorpus)}</div>
                <div className="result-sub">Accounts for rising prices</div>
              </div>
              <div className="result-card amber" title={DEFINITIONS.longevity} style={{ cursor: 'help' }}>
                <div className="result-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ opacity: 0.6 }}>ⓘ</span>
                  <span>Pocket Stays Full For</span>
                </div>
                <div className="result-value amber">{result.results.longevityYears} Years</div>
                <div className="result-sub">Safety Level: <strong>{result.results.confidence}</strong></div>
              </div>
            </div>

            {inputs.withdrawalType === 'amount' && (
              <div className="card" style={{ marginTop: 24, background: '#f0fdf4', border: '1.5px solid #dcfce7', textAlign: 'center' }}>
                <div style={{ color: '#166534', fontWeight: 600, fontSize: 15 }}>
                  🎯 <strong>Inflation Check:</strong> To maintain a lifestyle of {formatINR(inputs.withdrawalValue)} today, you will withdraw <strong>{formatINR(result.results.monthlyIncomeFuture)} per month</strong> at age {inputs.retirementAge}.
                </div>
              </div>
            )}

            <div className="card" style={{ marginTop: 48 }}>
              <div className="card-title">Wealth Growth Trajectory</div>
              <p style={{ fontSize: 14, color: '#64748b', marginBottom: 24 }}>The blue area shows your bank balance growing. The green line shows your real "purchasing power" after inflation.</p>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="nominal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="year" tick={{fontSize: 12, fill: '#94a3b8'}} axisLine={false} />
                  <YAxis 
                    tick={{fontSize: 12, fill: '#94a3b8'}} 
                    axisLine={false} 
                    tickFormatter={formatYAxis} 
                  />
                  <Tooltip 
                    formatter={(val) => formatINR(val)}
                    contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  />
                  <Area type="monotone" dataKey="Nominal Corpus" stroke="#2563eb" strokeWidth={3} fill="url(#nominal)" />
                  <Area type="monotone" dataKey="Real Corpus" stroke="#10b981" strokeWidth={3} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
              
              <div style={{ marginTop: 32, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn btn-ghost" type="button" onClick={handlePDF}>📄 Download Full Report</button>
                {user && <button className="btn btn-green" type="button" onClick={handleEmail} disabled={emailLoading}>📧 Send to My Email</button>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
