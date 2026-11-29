import React, { useState } from 'react';
import { 
  ShieldCheck, Lock, User, Mail, AlertTriangle, 
  Eye, EyeOff, TrendingUp, Radio, Scan, ArrowRight,
  CheckCircle2, Sparkles
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

export default function LoginPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Status state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // --------------------------------------------------------------------------
  // Direct Email + Password Login Handler
  // --------------------------------------------------------------------------
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg("Please enter both email and password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: password
        })
      });

      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        const msg = typeof json.detail === 'string' 
          ? json.detail 
          : (json.detail?.[0]?.msg || "Invalid email or password.");
        throw new Error(msg);
      }

      setSuccessMsg("Signed in successfully. Launching MarketPulse Risk Radar...");
      localStorage.setItem('marketpulse_token', json.token);
      localStorage.setItem('marketpulse_user', JSON.stringify(json.user));

      setTimeout(() => {
        if (onAuthSuccess) {
          onAuthSuccess(json.user, json.token);
        }
      }, 500);
    } catch (err) {
      setErrorMsg(err.message || "Login failed. Please check your credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Direct Email + Password Registration Handler
  // --------------------------------------------------------------------------
  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg("Please provide your email and a password.");
      return;
    }
    if (password.length < 4) {
      setErrorMsg("Password must be at least 4 characters long.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: password,
          name: fullName.trim() || cleanEmail.split('@')[0],
          full_name: fullName.trim() || cleanEmail.split('@')[0]
        })
      });

      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        const msg = typeof json.detail === 'string' 
          ? json.detail 
          : (json.detail?.[0]?.msg || "Registration failed.");
        throw new Error(msg);
      }

      setSuccessMsg("Account created successfully! Launching Terminal...");
      localStorage.setItem('marketpulse_token', json.token);
      localStorage.setItem('marketpulse_user', JSON.stringify(json.user));

      setTimeout(() => {
        if (onAuthSuccess) {
          onAuthSuccess(json.user, json.token);
        }
      }, 600);
    } catch (err) {
      setErrorMsg(err.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Evaluator Quick Autofill
  // --------------------------------------------------------------------------
  const fillDemoAccount = () => {
    setEmail('amol@fintech.in');
    setPassword('Amol@12345');
    setErrorMsg('');
    setSuccessMsg('Demo credentials filled: amol@fintech.in');
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 50% 20%, #161233 0%, #080B14 70%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      color: '#F8FAFC',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      position: 'relative',
      overflowX: 'hidden'
    }}>
      {/* Subtle background ambient grid */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: 'linear-gradient(rgba(94, 59, 219, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(94, 59, 219, 0.04) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
        pointerEvents: 'none'
      }} />

      {/* Main 2-Column Split Container */}
      <div style={{
        maxWidth: '1080px',
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '40px',
        alignItems: 'center',
        zIndex: 1
      }}>
        
        {/* ================================================================== */}
        {/* LEFT COLUMN: Institutional Branding & Feature Highlights */}
        {/* ================================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Brand Header */}
          <div>
            <div style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '8px', 
              background: 'rgba(94, 59, 219, 0.15)', 
              border: '1px solid rgba(94, 59, 219, 0.35)', 
              padding: '6px 14px', 
              borderRadius: '30px', 
              marginBottom: '16px' 
            }}>
              <Radio size={14} color="#8B5CF6" className="animate-pulse" />
              <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#C4B5FD', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Institutional Equities Surveillance
              </span>
            </div>

            <h1 style={{ 
              fontSize: '38px', 
              fontWeight: 900, 
              lineHeight: 1.15, 
              margin: '0 0 12px 0', 
              letterSpacing: '-0.03em', 
              background: 'linear-gradient(135deg, #FFFFFF 30%, #C4B5FD 100%)', 
              WebkitBackgroundClip: 'text', 
              WebkitTextFillColor: 'transparent' 
            }}>
              MarketPulse <br />Risk Radar Terminal
            </h1>

            <p style={{ fontSize: '15px', color: '#94A3B8', lineHeight: 1.6, margin: 0, maxWidth: '480px' }}>
              Real-time Indian equities intelligence, 2nd-order sector contagion mapping, FinBERT sentiment scoring, and RAG-powered portfolio defense.
            </p>
          </div>

          {/* Core Feature Showcase Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '14px', marginTop: '6px' }}>
            {/* Feature 1 */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: '14px', 
              background: 'rgba(20, 27, 43, 0.6)', 
              border: '1px solid rgba(255, 255, 255, 0.07)', 
              padding: '14px 16px', 
              borderRadius: '12px', 
              backdropFilter: 'blur(8px)' 
            }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '10px', borderRadius: '10px', color: '#34D399' }}>
                <TrendingUp size={20} />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#F1F5F9', marginBottom: '2px' }}>
                  Live Yahoo Finance & FinBERT Sentiment
                </div>
                <div style={{ fontSize: '12.5px', color: '#94A3B8', lineHeight: 1.45 }}>
                  Real-time Indian indices (NIFTY 50, SENSEX, BANK NIFTY) paired with institutional financial NLP scoring.
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: '14px', 
              background: 'rgba(20, 27, 43, 0.6)', 
              border: '1px solid rgba(255, 255, 255, 0.07)', 
              padding: '14px 16px', 
              borderRadius: '12px', 
              backdropFilter: 'blur(8px)' 
            }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', padding: '10px', borderRadius: '10px', color: '#F87171' }}>
                <Scan size={20} />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#F1F5F9', marginBottom: '2px' }}>
                  AI Fake News & Disinformation Scanner
                </div>
                <div style={{ fontSize: '12.5px', color: '#94A3B8', lineHeight: 1.45 }}>
                  Real-time Tavily search & Groq LLM forensic fact-checking to detect pump-and-dump rumors and hoaxes.
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: '14px', 
              background: 'rgba(20, 27, 43, 0.6)', 
              border: '1px solid rgba(255, 255, 255, 0.07)', 
              padding: '14px 16px', 
              borderRadius: '12px', 
              backdropFilter: 'blur(8px)' 
            }}>
              <div style={{ background: 'rgba(94, 59, 219, 0.2)', padding: '10px', borderRadius: '10px', color: '#A78BFA' }}>
                <ShieldCheck size={20} />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#F1F5F9', marginBottom: '2px' }}>
                  RAG-Based Portfolio Defense
                </div>
                <div style={{ fontSize: '12.5px', color: '#94A3B8', lineHeight: 1.45 }}>
                  Upload CSV holdings to simulate market shocks, calculate VaR exposure, and consult the AI defense advisor.
                </div>
              </div>
            </div>
          </div>

          {/* Quick Demo Access Box for Hackathon Reviewers */}
          <div style={{
            background: 'rgba(94, 59, 219, 0.08)',
            border: '1px dashed rgba(139, 92, 246, 0.4)',
            padding: '12px 16px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#A78BFA', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Hackathon Evaluator Quick Access
              </div>
              <div style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '2px' }}>
                Email: <code style={{ color: '#38BDF8', background: 'rgba(56, 189, 248, 0.1)', padding: '2px 4px', borderRadius: '4px' }}>amol@fintech.in</code> | Pass: <code style={{ color: '#38BDF8', background: 'rgba(56, 189, 248, 0.1)', padding: '2px 4px', borderRadius: '4px' }}>Amol@12345</code>
              </div>
            </div>
            <button
              type="button"
              onClick={fillDemoAccount}
              style={{
                background: 'rgba(94, 59, 219, 0.3)',
                color: '#E9D5FF',
                border: '1px solid rgba(139, 92, 246, 0.5)',
                padding: '7px 14px',
                borderRadius: '6px',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(94, 59, 219, 0.5)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(94, 59, 219, 0.3)'}
            >
              Autofill Demo
            </button>
          </div>
        </div>

        {/* ================================================================== */}
        {/* RIGHT COLUMN: Interactive Email + Password Authentication Form */}
        {/* ================================================================== */}
        <div style={{
          background: 'rgba(17, 24, 39, 0.85)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '24px',
          padding: '36px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 30px rgba(94, 59, 219, 0.15)',
          backdropFilter: 'blur(16px)',
          position: 'relative'
        }}>
          {/* Mode Switcher Tabs */}
          <div style={{ 
            display: 'flex', 
            gap: '8px', 
            background: 'rgba(15, 23, 42, 0.7)', 
            padding: '5px', 
            borderRadius: '12px', 
            marginBottom: '26px' 
          }}>
            <button
              type="button"
              onClick={() => { setMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
              style={{
                flex: 1,
                padding: '10px 0',
                borderRadius: '8px',
                border: 'none',
                background: mode === 'login' ? 'linear-gradient(135deg, #5E3BDB 0%, #432BB3 100%)' : 'transparent',
                color: mode === 'login' ? '#FFFFFF' : '#94A3B8',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Lock size={15} /> Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setErrorMsg(''); setSuccessMsg(''); }}
              style={{
                flex: 1,
                padding: '10px 0',
                borderRadius: '8px',
                border: 'none',
                background: mode === 'register' ? 'linear-gradient(135deg, #5E3BDB 0%, #432BB3 100%)' : 'transparent',
                color: mode === 'register' ? '#FFFFFF' : '#94A3B8',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <User size={15} /> Register Account
            </button>
          </div>

          {/* Feedback Alerts */}
          {errorMsg && (
            <div style={{ 
              background: 'rgba(239, 68, 68, 0.15)', 
              border: '1px solid rgba(239, 68, 68, 0.4)', 
              borderRadius: '10px', 
              padding: '10px 14px', 
              marginBottom: '18px', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px', 
              color: '#FCA5A5', 
              fontSize: '13px' 
            }}>
              <AlertTriangle size={16} color="#EF4444" style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div style={{ 
              background: 'rgba(16, 185, 129, 0.15)', 
              border: '1px solid rgba(16, 185, 129, 0.4)', 
              borderRadius: '10px', 
              padding: '10px 14px', 
              marginBottom: '18px', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px', 
              color: '#6EE7B7', 
              fontSize: '13px' 
            }}>
              <CheckCircle2 size={16} color="#10B981" style={{ flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ================================================================ */}
          {/* LOGIN FORM */}
          {/* ================================================================ */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#94A3B8', marginBottom: '6px' }}>
                  Email Address or User ID
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. amol@fintech.in"
                    required
                    style={{
                      width: '100%',
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '10px',
                      padding: '12px 14px 12px 42px',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#94A3B8', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    style={{
                      width: '100%',
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '10px',
                      padding: '12px 42px 12px 42px',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#64748B',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                style={{
                  background: 'linear-gradient(135deg, #5E3BDB 0%, #432BB3 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '13px',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  opacity: isLoading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '8px',
                  boxShadow: '0 4px 14px rgba(94, 59, 219, 0.4)',
                  transition: 'all 0.15s ease'
                }}
              >
                {isLoading ? (
                  <span>Verifying Credentials...</span>
                ) : (
                  <>
                    <span>Sign In to Terminal</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* ================================================================ */}
          {/* REGISTRATION FORM */}
          {/* ================================================================ */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#94A3B8', marginBottom: '6px' }}>
                  Full Name
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Amol Patil"
                    style={{
                      width: '100%',
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '10px',
                      padding: '12px 14px 12px 42px',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#94A3B8', marginBottom: '6px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. amol@fintech.in"
                    required
                    style={{
                      width: '100%',
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '10px',
                      padding: '12px 14px 12px 42px',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#94A3B8', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a password (min. 4 chars)"
                    required
                    minLength={4}
                    style={{
                      width: '100%',
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '10px',
                      padding: '12px 42px 12px 42px',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#64748B',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                style={{
                  background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '13px',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  opacity: isLoading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '8px',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
                  transition: 'all 0.15s ease'
                }}
              >
                {isLoading ? (
                  <span>Creating Account...</span>
                ) : (
                  <>
                    <span>Create Account & Sign In</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Privacy & Security Note */}
          <div style={{ marginTop: '22px', textAlign: 'center', fontSize: '11px', color: '#64748B' }}>
            Protected with bcrypt password hashing & Supabase cloud persistence.
          </div>
        </div>

      </div>
    </div>
  );
}
