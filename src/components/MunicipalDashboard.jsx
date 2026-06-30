import React, { useState, useEffect } from 'react';
import { Building2, CheckCircle2, AlertTriangle, Clock, ShieldAlert, FileText, Sparkles, Eye, Check, Upload, Camera, MapPin, Navigation, UserCheck, UserPlus, Compass, RefreshCw } from 'lucide-react';

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function MunicipalDashboard({ issues, onRefresh, user }) {
  const [activeTab, setActiveTab] = useState('tickets');
  const [dispatchFilter, setDispatchFilter] = useState('all'); // 'all' | 'nearby' | 'assigned'
  const [selectedRadius, setSelectedRadius] = useState(50);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [loadingQueue, setLoadingQueue] = useState(false);

  const [staffCoords, setStaffCoords] = useState({ lat: 37.7749, lng: -122.4194 });
  const [gpsAcquired, setGpsAcquired] = useState(false);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [newStatus, setNewStatus] = useState('In Progress');
  const [reason, setReason] = useState('');
  const [proofFiles, setProofFiles] = useState([]);
  const [approvedCat, setApprovedCat] = useState('Public Infra');

  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    if (activeTab === 'reviewQueue') {
      fetchReviewQueue();
    }
    fetchStaffGps();
  }, [activeTab]);

  const fetchStaffGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStaffCoords({ lat: Number(pos.coords.latitude.toFixed(5)), lng: Number(pos.coords.longitude.toFixed(5)) });
        setGpsAcquired(true);
      },
      (err) => console.log('Staff GPS fallback used:', err.message),
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const fetchReviewQueue = async () => {
    setLoadingQueue(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/issues/review-queue', {
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });
      const data = await res.json();
      setReviewQueue(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingQueue(false);
    }
  };

  if (!user || user.role !== 'municipal_staff') {
    return (
      <div style={{ maxWidth: '1200px', margin: '3rem auto', padding: '2rem' }}>
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: '#fb7185' }}>
          <ShieldAlert style={{ width: '48px', height: '48px', margin: '0 auto 1rem auto' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'white' }}>Restricted Access</h2>
          <p style={{ marginTop: '0.5rem', color: '#cbd5e1' }}>This command dashboard is exclusively reserved for authenticated municipal staff authorities.</p>
        </div>
      </div>
    );
  }

  const handleClaimTicket = async (issue) => {
    setUpdating(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('new_status', 'In Progress');
      formData.append('reason', `Claimed and assigned to ${user.username}'s dispatch unit.`);

      const res = await fetch(`/api/issues/${issue.id}/status`, {
        method: 'PATCH',
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccessMsg(`Ticket #${issue.id} assigned to your unit (${user.username}).`);
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedIssue) return;

    setUpdating(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('new_status', newStatus);
      formData.append('reason', reason);

      if (newStatus === 'Resolved' && proofFiles.length > 0) {
        proofFiles.forEach(f => formData.append('resolved_media', f));
      }

      const res = await fetch(`/api/issues/${selectedIssue.id}/status`, {
        method: 'PATCH',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');

      setSuccessMsg(`Status for Ticket #${selectedIssue.id} updated to ${newStatus}`);
      setSelectedIssue(null);
      setReason('');
      setProofFiles([]);
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handlePublishQueueItem = async (issueId) => {
    setUpdating(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/issues/${issueId}/publish`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ approved_category: approvedCat })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSuccessMsg(data.message);
      fetchReviewQueue();
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const allPendingOrActive = issues.filter(i => i.status !== 'Resolved');

  const pendingOrActive = allPendingOrActive.filter(issue => {
    if (dispatchFilter === 'assigned') {
      return issue.assigned_staff_id === user.id;
    }
    if (dispatchFilter === 'nearby') {
      if (selectedRadius >= 999) return true;
      const dist = getDistanceKm(staffCoords.lat, staffCoords.lng, issue.lat, issue.lng);
      return dist <= selectedRadius;
    }
    return true;
  });

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      
      {/* Top Banner */}
      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.15) 0%, rgba(30, 41, 59, 0.9) 100%)', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Building2 style={{ color: '#c084fc', width: '28px', height: '28px' }} />
            <div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white' }}>Municipal Operations Command</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Dispatch crews, upload repair proof photos, and inspect AI review queues.</span>
                <span style={{ fontSize: '0.75rem', background: gpsAcquired ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: gpsAcquired ? '#34d399' : '#fbbf24', padding: '0.2rem 0.6rem', borderRadius: '6px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <MapPin style={{ width: '12px', height: '12px' }} /> Base Station GPS: {staffCoords.lat}, {staffCoords.lng}
                </span>
                <button type="button" onClick={fetchStaffGps} style={{ background: 'transparent', border: 'none', color: '#38bdf8', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                  <RefreshCw style={{ width: '12px', height: '12px' }} /> Refresh GPS
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(15, 23, 42, 0.6)', padding: '0.3rem', borderRadius: '10px' }}>
            <button 
              onClick={() => setActiveTab('tickets')}
              style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', background: activeTab === 'tickets' ? '#a855f7' : 'transparent', color: 'white', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}
            >
              Actionable Tickets ({allPendingOrActive.length})
            </button>
            <button 
              onClick={() => setActiveTab('reviewQueue')}
              style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', background: activeTab === 'reviewQueue' ? '#a855f7' : 'transparent', color: 'white', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Sparkles style={{ width: '15px', height: '15px', color: '#fbbf24' }} /> AI Review Queue
            </button>
          </div>
        </div>
      </div>

      {successMsg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1rem', borderRadius: '10px', marginBottom: '1.5rem' }}>
          {successMsg}
        </div>
      )}

      {activeTab === 'tickets' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem' }}>
          
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white' }}>
                Active Civic Tickets ({pendingOrActive.length})
              </h3>

              {/* Dynamic Dispatch Radius Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(30, 41, 59, 0.7)', padding: '0.25rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <button 
                  onClick={() => setDispatchFilter('all')} 
                  style={{ padding: '0.35rem 0.7rem', borderRadius: '6px', border: 'none', background: dispatchFilter === 'all' ? '#06b6d4' : 'transparent', color: 'white', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  🌐 All Regions
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: dispatchFilter === 'nearby' ? '#06b6d4' : 'transparent', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>
                  <button 
                    onClick={() => setDispatchFilter('nearby')} 
                    style={{ border: 'none', background: 'transparent', color: 'white', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                  >
                    <Navigation style={{ width: '12px', height: '12px' }} /> Radius:
                  </button>
                  <select 
                    value={selectedRadius} 
                    onChange={(e) => { setSelectedRadius(Number(e.target.value)); setDispatchFilter('nearby'); }}
                    style={{ background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', fontSize: '0.75rem', padding: '0.15rem 0.3rem', outline: 'none', cursor: 'pointer' }}
                  >
                    <option value={5}>&lt; 5 km</option>
                    <option value={10}>&lt; 10 km</option>
                    <option value={25}>&lt; 25 km</option>
                    <option value={50}>&lt; 50 km</option>
                    <option value={100}>&lt; 100 km</option>
                    <option value={500}>&lt; 500 km</option>
                    <option value={999}>🌐 Unlimited</option>
                  </select>
                </div>

                <button 
                  onClick={() => setDispatchFilter('assigned')} 
                  style={{ padding: '0.35rem 0.7rem', borderRadius: '6px', border: 'none', background: dispatchFilter === 'assigned' ? '#06b6d4' : 'transparent', color: 'white', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <UserCheck style={{ width: '12px', height: '12px' }} /> Assigned to Me
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {pendingOrActive.map(issue => {
                const calculatedDist = getDistanceKm(staffCoords.lat, staffCoords.lng, issue.lat, issue.lng).toFixed(1);
                return (
                  <div 
                    key={issue.id} 
                    className="glass-card"
                    onClick={() => { setSelectedIssue(issue); setNewStatus('In Progress'); setProofFiles([]); }}
                    style={{
                      padding: '1.25rem',
                      borderLeft: `4px solid ${issue.status === 'Disputed' ? '#f43f5e' : issue.status === 'Verified' ? '#38bdf8' : '#a855f7'}`,
                      cursor: 'pointer',
                      background: selectedIssue?.id === issue.id ? 'rgba(51, 65, 85, 0.9)' : 'rgba(30, 41, 59, 0.6)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#06b6d4' }}>{issue.category} • Ticket #{issue.id}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className={`badge badge-${issue.status.toLowerCase().replace(' ', '-')}`}>{issue.status}</span>
                        {issue.assigned_staff_id === user.id ? (
                          <span style={{ fontSize: '0.7rem', background: 'rgba(6, 182, 212, 0.15)', color: '#38bdf8', padding: '0.15rem 0.4rem', borderRadius: '4px', fontWeight: 700 }}>Assigned to You</span>
                        ) : (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleClaimTicket(issue); }}
                            style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#c084fc', border: 'none', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                          >
                            <UserPlus style={{ width: '11px', height: '11px' }} /> Claim Work
                          </button>
                        )}
                      </div>
                    </div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'white', marginBottom: '0.3rem' }}>{issue.title}</h4>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{issue.approx_address}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.2rem', background: 'rgba(56, 189, 248, 0.1)', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                          <Compass style={{ width: '12px', height: '12px' }} /> {calculatedDist} km away
                        </span>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setStaffCoords({ lat: issue.lat, lng: issue.lng }); setGpsAcquired(true); }}
                          style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', padding: '0.15rem 0.4rem', borderRadius: '4px', fontSize: '0.7rem', cursor: 'pointer' }}
                        >
                          Align Station Here
                        </button>
                      </div>
                    </div>

                    {issue.dispute_count > 0 && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, marginTop: '0.5rem' }}>
                        <AlertTriangle style={{ width: '12px', height: '12px' }} /> Active Dispute Flag ({issue.dispute_count})
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="glass-panel" style={{ padding: '1.5rem', position: 'sticky', top: '100px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white', marginBottom: '1rem' }}>
                Dispatch & State Control
              </h3>

              {selectedIssue ? (
                <form onSubmit={handleStatusUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '0.85rem', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Selected Ticket</span>
                      {selectedIssue.assigned_staff_id !== user.id && (
                        <button 
                          type="button"
                          onClick={() => handleClaimTicket(selectedIssue)}
                          style={{ background: '#a855f7', color: 'white', border: 'none', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Assign to My Unit
                        </button>
                      )}
                    </div>
                    <h4 style={{ fontSize: '0.95rem', color: 'white', fontWeight: 700, marginTop: '0.2rem' }}>{selectedIssue.title}</h4>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Current Status: {selectedIssue.status}</span>
                  </div>

                  {error && (
                    <div style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', padding: '0.75rem', borderRadius: '8px', fontSize: '0.8rem' }}>
                      {error}
                    </div>
                  )}

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                      Authorized Status
                    </label>
                    <select 
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      style={{ width: '100%', padding: '0.7rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }}
                    >
                      <option value="In Progress">In Progress (Dispatch Crew)</option>
                      <option value="Resolved">Resolved (Work Completed)</option>
                      <option value="Rejected">Rejected / Out of Scope</option>
                    </select>
                  </div>

                  {newStatus === 'Resolved' && (
                    <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '0.85rem', borderRadius: '8px', border: '1px dashed rgba(16, 185, 129, 0.3)' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#34d399', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                        Upload Official Repair Proof Photo
                      </label>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => setProofFiles(Array.from(e.target.files))}
                        style={{ color: '#cbd5e1', fontSize: '0.8rem' }} 
                      />
                      <span style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'block', marginTop: '0.3rem' }}>
                        Enables interactive Before/After comparison slider on the public ticket view!
                      </span>
                    </div>
                  )}

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                      Official Reason Note
                    </label>
                    <textarea 
                      rows={3}
                      placeholder="Details on crew deployment or resolution verification..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      style={{ width: '100%', padding: '0.7rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>

                  <button type="submit" disabled={updating} className="btn-accent" style={{ width: '100%', justifyContent: 'center', padding: '0.8rem' }}>
                    {updating ? 'Updating...' : 'Commit Authorized State Transition'}
                  </button>
                </form>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b' }}>
                  <FileText style={{ width: '36px', height: '36px', margin: '0 auto 0.5rem auto' }} />
                  <p style={{ fontSize: '0.85rem' }}>Select a ticket from the list to update status.</p>
                </div>
              )}
            </div>
          </div>

        </div>
      ) : (
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white', marginBottom: '1rem' }}>
            Unpublished Reports Held for Manual Review ({reviewQueue.length})
          </h3>

          {loadingQueue ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'white' }}>Loading review queue...</div>
          ) : reviewQueue.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: '#34d399' }}>
              <CheckCircle2 style={{ width: '48px', height: '48px', margin: '0 auto 1rem auto' }} />
              <h4 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Review Queue Clear</h4>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.5rem' }}>
              {reviewQueue.map(item => (
                <div key={item.id} className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f59e0b', background: 'rgba(245, 158, 11, 0.15)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                      Flag: {item.category}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Ticket #{item.id}</span>
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'white' }}>{item.title}</h4>
                  <p style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>{item.description}</p>

                  <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <button 
                      onClick={() => handlePublishQueueItem(item.id)}
                      className="btn-accent"
                      style={{ justifyContent: 'center', padding: '0.6rem' }}
                    >
                      <Check style={{ width: '16px', height: '16px' }} /> Approve & Publish to Map
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
