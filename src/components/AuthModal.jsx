import React, { useState } from 'react';
import { X, Lock, Mail, User, Shield, Building2 } from 'lucide-react';

export default function AuthModal({ onClose, onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('citizen');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin ? { email, password } : { username, email, password, role };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      localStorage.setItem('token', data.token);
      onLoginSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="glass-panel" style={{ width: '100%', maxWidth: '440px', padding: '2rem', position: 'relative' }}>
        
        <button onClick={onClose} style={{ position: 'absolute', right: '1.5rem', top: '1.5rem', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
          <X style={{ width: '24px', height: '24px' }} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem auto' }}>
            <Shield style={{ color: 'white', width: '24px', height: '24px' }} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'white' }}>
            {isLogin ? 'Welcome Back Hero' : 'Join Community Hero'}
          </h2>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            {isLogin ? 'Sign in to access your karma portal' : 'Create an account to report & verify civic issues'}
          </p>
        </div>

        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)', color: '#fb7185', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem', textAlign: 'center' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {!isLogin && (
            <>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', uppercase: true, display: 'block', marginBottom: '0.3rem' }}>Username</label>
                <div style={{ position: 'relative' }}>
                  <User style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', width: '16px', height: '16px' }} />
                  <input type="text" required placeholder="john_doe" value={username} onChange={e => setUsername(e.target.value)} style={{ width: '100%', padding: '0.65rem 0.8rem 0.65rem 2.4rem', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', uppercase: true, display: 'block', marginBottom: '0.3rem' }}>Account Role</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button 
                    type="button" 
                    onClick={() => setRole('citizen')}
                    style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid', borderColor: role === 'citizen' ? '#06b6d4' : 'rgba(255,255,255,0.1)', background: role === 'citizen' ? 'rgba(6, 182, 212, 0.2)' : 'transparent', color: role === 'citizen' ? 'white' : '#94a3b8', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    👤 Citizen
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setRole('municipal_staff')}
                    style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid', borderColor: role === 'municipal_staff' ? '#a855f7' : 'rgba(255,255,255,0.1)', background: role === 'municipal_staff' ? 'rgba(168, 85, 247, 0.2)' : 'transparent', color: role === 'municipal_staff' ? 'white' : '#94a3b8', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    🏢 Municipal Staff
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', uppercase: true, display: 'block', marginBottom: '0.3rem' }}>Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', width: '16px', height: '16px' }} />
              <input type="email" required placeholder="alex@community.org" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%', padding: '0.65rem 0.8rem 0.65rem 2.4rem', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', uppercase: true, display: 'block', marginBottom: '0.3rem' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', width: '16px', height: '16px' }} />
              <input type="password" required placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} style={{ width: '100%', padding: '0.65rem 0.8rem 0.65rem 2.4rem', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }} />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary" style={{ justifyContent: 'center', padding: '0.75rem', marginTop: '0.5rem' }}>
            {loading ? 'Authenticating...' : (isLogin ? 'Log In' : 'Create Account')}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.8rem', color: '#94a3b8' }}>
          {isLogin ? "Don't have an account yet? " : "Already registered? "}
          <button onClick={() => setIsLogin(!isLogin)} style={{ background: 'transparent', border: 'none', color: '#06b6d4', fontWeight: 700, cursor: 'pointer' }}>
            {isLogin ? 'Register Here' : 'Log In Here'}
          </button>
        </div>

        {/* Quick Demo Logins helper */}
        <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', textTransform: 'none' }}>
          <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block', marginBottom: '0.4rem', textAlign: 'center' }}>⚡ Quick Demo Logins</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              type="button" 
              onClick={() => { setEmail('alex@community.org'); setPassword('citizen123'); setIsLogin(true); }}
              style={{ flex: 1, padding: '0.35rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#cbd5e1', fontSize: '0.7rem', cursor: 'pointer' }}
            >
              Demo Citizen
            </button>
            <button 
              type="button" 
              onClick={() => { setEmail('davis@metro.gov'); setPassword('staff123'); setIsLogin(true); }}
              style={{ flex: 1, padding: '0.35rem', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '6px', color: '#c084fc', fontSize: '0.7rem', cursor: 'pointer' }}
            >
              Demo Staff
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
