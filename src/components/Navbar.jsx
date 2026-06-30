import React from 'react';
import { Shield, MapPin, List, Award, BarChart3, Building2, LogIn, LogOut, PlusCircle, User, Trash2 } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, user, onOpenAuth, onLogout, onDeleteAccount, onOpenReport }) {
  return (
    <header style={{
      background: 'rgba(15, 23, 42, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      position: 'sticky',
      top: 0,
      zIndex: 1000,
      padding: '0.85rem 2rem'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        
        {/* Brand Logo */}
        <div 
          onClick={() => setActiveTab('map')} 
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
        >
          <div style={{
            background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
            padding: '0.6rem',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(6, 182, 212, 0.4)'
          }}>
            <Shield style={{ color: 'white', width: '24px', height: '24px' }} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', background: 'linear-gradient(90deg, #ffffff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              COMMUNITY HERO
            </h1>
            <span style={{ fontSize: '0.7rem', color: '#06b6d4', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', display: 'block', marginTop: '-2px' }}>
              Hyperlocal Problem Solver
            </span>
          </div>
        </div>

        {/* Center Navigation Tabs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(30, 41, 59, 0.6)', padding: '0.35rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <button 
            onClick={() => setActiveTab('map')} 
            className={`btn-tab ${activeTab === 'map' ? 'active' : ''}`}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: activeTab === 'map' ? '#ffffff' : '#94a3b8',
              background: activeTab === 'map' ? 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' : 'transparent',
              boxShadow: activeTab === 'map' ? '0 2px 8px rgba(6, 182, 212, 0.3)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <MapPin style={{ width: '16px', height: '16px' }} /> Map Hub
          </button>

          <button 
            onClick={() => setActiveTab('feed')} 
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: activeTab === 'feed' ? '#ffffff' : '#94a3b8',
              background: activeTab === 'feed' ? 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' : 'transparent',
              boxShadow: activeTab === 'feed' ? '0 2px 8px rgba(6, 182, 212, 0.3)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <List style={{ width: '16px', height: '16px' }} /> Issue Feed
          </button>

          <button 
            onClick={() => setActiveTab('analytics')} 
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: activeTab === 'analytics' ? '#ffffff' : '#94a3b8',
              background: activeTab === 'analytics' ? 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' : 'transparent',
              boxShadow: activeTab === 'analytics' ? '0 2px 8px rgba(6, 182, 212, 0.3)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <BarChart3 style={{ width: '16px', height: '16px' }} /> Impact & AI Insights
          </button>

          {user && user.role === 'municipal_staff' && (
            <button 
              onClick={() => setActiveTab('municipal')} 
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: activeTab === 'municipal' ? '#ffffff' : '#a855f7',
                background: activeTab === 'municipal' ? 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)' : 'rgba(168, 85, 247, 0.12)',
                boxShadow: activeTab === 'municipal' ? '0 2px 8px rgba(168, 85, 247, 0.4)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              <Building2 style={{ width: '16px', height: '16px' }} /> Municipal Command
            </button>
          )}
        </nav>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button 
            onClick={onOpenReport}
            className="btn-primary" 
            style={{ padding: '0.6rem 1.2rem', fontSize: '0.875rem' }}
          >
            <PlusCircle style={{ width: '18px', height: '18px' }} /> Report Issue
          </button>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(30, 41, 59, 0.8)', padding: '0.35rem 0.75rem', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Award style={{ width: '16px', height: '16px', color: '#f59e0b' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fbbf24' }}>{user.karma_points} KP</span>
              </div>
              <div style={{ width: '1px', height: '18px', background: 'rgba(255, 255, 255, 0.1)' }}></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <User style={{ width: '16px', height: '16px', color: '#06b6d4' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f8fafc' }}>{user.username}</span>
                <span style={{ fontSize: '0.65rem', background: user.role === 'municipal_staff' ? '#a855f7' : '#3b82f6', color: 'white', padding: '0.1rem 0.4rem', borderRadius: '4px', textTransform: 'capitalize' }}>
                  {user.role === 'municipal_staff' ? 'Staff' : 'Citizen'}
                </span>
              </div>

              <button 
                onClick={onDeleteAccount} 
                title="Delete Account (Anonymize Data)"
                style={{ background: 'transparent', border: 'none', color: '#fb7185', cursor: 'pointer', display: 'flex', alignItems: 'center', marginLeft: '0.2rem' }}
              >
                <Trash2 style={{ width: '15px', height: '15px' }} />
              </button>

              <button 
                onClick={onLogout} 
                title="Logout"
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', marginLeft: '0.1rem' }}
              >
                <LogOut style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          ) : (
            <button onClick={onOpenAuth} className="btn-secondary" style={{ padding: '0.6rem 1.2rem', fontSize: '0.875rem' }}>
              <LogIn style={{ width: '18px', height: '18px' }} /> Log In / Register
            </button>
          )}
        </div>

      </div>
    </header>
  );
}
