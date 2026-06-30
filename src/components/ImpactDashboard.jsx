import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Award, AlertOctagon, CheckCircle, Clock, Zap, ShieldCheck, Users, Gift } from 'lucide-react';

export default function ImpactDashboard() {
  const [data, setData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [squads, setSquads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res1 = await fetch('/api/analytics/dashboard');
      const d1 = await res1.json();
      setData(d1);

      const res2 = await fetch('/api/analytics/leaderboard');
      const d2 = await res2.json();
      setLeaderboard(d2);

      const res3 = await fetch('/api/analytics/squads');
      const d3 = await res3.json();
      setSquads(d3);

      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '1200px', margin: '3rem auto', textAlign: 'center', color: 'white' }}>
        Loading Impact Metrics & Predictive Intelligence...
      </div>
    );
  }

  const summary = data?.summary || { total: 0, resolved: 0, inProgress: 0, resolutionRate: 0 };
  const hotSpotZones = data?.hotSpotZones || [];

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      
      {/* Top Banner */}
      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(30, 41, 59, 0.9) 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <BarChart3 style={{ color: '#06b6d4', width: '28px', height: '28px' }} />
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white' }}>Impact Dashboard & Predictive Insights</h2>
        </div>
        <p style={{ color: '#94a3b8', fontSize: '0.95rem' }}>
          Real-time civic performance analytics, AI hazard forecasts, and neighborhood squad leaderboards.
        </p>
      </div>

      {/* Metric Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="glass-card" style={{ padding: '1.5rem', borderLeft: '4px solid #06b6d4' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Total Issues Logged</span>
          <h3 style={{ fontSize: '2rem', fontWeight: 800, color: 'white', marginTop: '0.2rem' }}>{summary.total}</h3>
          <span style={{ fontSize: '0.75rem', color: '#06b6d4' }}>Across Metro Region</span>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem', borderLeft: '4px solid #10b981' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Resolution Success Rate</span>
          <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#34d399', marginTop: '0.2rem' }}>{summary.resolutionRate}%</h3>
          <span style={{ fontSize: '0.75rem', color: '#34d399' }}>{summary.resolved} Verified Resolves</span>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem', borderLeft: '4px solid #a855f7' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Active Operations</span>
          <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#c084fc', marginTop: '0.2rem' }}>{summary.inProgress}</h3>
          <span style={{ fontSize: '0.75rem', color: '#c084fc' }}>Crews Dispatched</span>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem', borderLeft: '4px solid #f59e0b' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Avg Resolution Time</span>
          <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#fbbf24', marginTop: '0.2rem' }}>{summary.avgResponseHours}h</h3>
          <span style={{ fontSize: '0.75rem', color: '#fbbf24' }}>From Verification to Closure</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem' }}>
        
        {/* Left: Predictive AI Insights & Neighborhood Guild Squads */}
        <div>
          <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Zap style={{ color: '#f59e0b', width: '22px', height: '22px' }} />
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white' }}>Predictive Problem Zone Heatmap</h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.25rem' }}>
              Machine learning models analyze spatial issue clustering to forecast infrastructure failures before critical breakdowns occur.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {hotSpotZones.map((zone, idx) => (
                <div key={idx} style={{ background: 'rgba(30, 41, 59, 0.6)', padding: '1rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'white' }}>{zone.approx_address}</span>
                    <span style={{ fontSize: '0.7rem', background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: 700 }}>
                      {zone.risk_level} ({zone.issue_density} reports)
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.4 }}>
                    🤖 <strong>AI Recommendation:</strong> {zone.predictive_recommendation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Neighborhood Guilds & Squad Leaderboards */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Users style={{ color: '#a855f7', width: '22px', height: '22px' }} />
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white' }}>Neighborhood Guilds & Squad Rankings</h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.25rem' }}>
              Community squads compete monthly for civic supremacy and municipal sponsor discount perks!
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {squads.map((sq, sIdx) => (
                <div key={sIdx} style={{ background: 'rgba(30, 41, 59, 0.6)', padding: '1rem', borderRadius: '10px', border: '1px solid rgba(168, 85, 247, 0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: '#a855f7', fontWeight: 800, textTransform: 'uppercase' }}>Rank #{sq.rank} Squad</span>
                    <h4 style={{ fontSize: '1rem', color: 'white', fontWeight: 700 }}>{sq.squad_name}</h4>
                    <span style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.2rem' }}>
                      <Gift style={{ width: '13px', height: '13px', color: '#fbbf24' }} /> {sq.unlocked_coupon}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fbbf24' }}>{sq.total_karma} KP</span>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'block' }}>{sq.member_count} Members</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right: Individual Citizen Leaderboard */}
        <div>
          <div className="glass-panel" style={{ padding: '1.5rem', position: 'sticky', top: '100px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Award style={{ color: '#fbbf24', width: '22px', height: '22px' }} />
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white' }}>Individual Citizen Heroes</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {leaderboard.map((citizen, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: 'rgba(30,41,59,0.4)', borderRadius: '8px', border: idx === 0 ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: idx === 0 ? '#f59e0b' : idx === 1 ? '#94a3b8' : '#b45309', color: 'white', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem' }}>
                      {idx + 1}
                    </div>
                    <div>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white' }}>{citizen.username}</h4>
                      <div style={{ display: 'flex', gap: '0.2rem', marginTop: '0.1rem' }}>
                        {citizen.badges.slice(0, 2).map((b, bIdx) => (
                          <span key={bIdx} style={{ fontSize: '0.65rem', background: 'rgba(6, 182, 212, 0.15)', color: '#38bdf8', padding: '0.05rem 0.3rem', borderRadius: '3px' }}>{b}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#fbbf24' }}>{citizen.karma_points} KP</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
