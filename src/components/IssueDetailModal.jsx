import React, { useState, useEffect } from 'react';
import { X, MapPin, ThumbsUp, AlertTriangle, Flag, Sparkles, Clock, CheckCircle2, Shield, MessageSquare, AlertOctagon, RotateCcw } from 'lucide-react';
import BeforeAfterSlider from './BeforeAfterSlider.jsx';

export default function IssueDetailModal({ issue, onClose, user, onRefresh }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeForm, setShowDisputeForm] = useState(false);

  useEffect(() => {
    fetchTicketDetails();
  }, [issue.id]);

  const fetchTicketDetails = async () => {
    try {
      const res = await fetch(`/api/issues/${issue.id}`);
      const data = await res.json();
      setDetails(data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load ticket history.');
      setLoading(false);
    }
  };

  const handleVerify = async (type) => {
    if (!user) {
      setError('Please log in to verify community issues.');
      return;
    }

    setVerifying(true);
    setMsg(null);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/issues/${issue.id}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ type, comment: commentText })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');

      setMsg(data.message);
      setCommentText('');
      fetchTicketDetails();
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleDisputeFix = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('Please log in to dispute a resolved fix.');
      return;
    }

    setVerifying(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/issues/${issue.id}/dispute-fix`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reason: disputeReason })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMsg(data.message);
      setShowDisputeForm(false);
      fetchTicketDetails();
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleFlag = async () => {
    if (!user) {
      setError('Please log in to report content.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/issues/${issue.id}/flag`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reason: 'Offensive or spam report' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="modal-overlay">
        <div className="glass-panel" style={{ padding: '3rem', color: 'white', textAlign: 'center' }}>
          Loading ticket details...
        </div>
      </div>
    );
  }

  const ticket = details ? details.issue : issue;
  const verifications = details ? details.verifications : [];

  const beforeImg = ticket.media_urls && ticket.media_urls.length > 0 ? ticket.media_urls[0] : null;
  const afterImg = ticket.resolved_media_urls && ticket.resolved_media_urls.length > 0 ? ticket.resolved_media_urls[0] : null;

  return (
    <div className="modal-overlay">
      <div className="glass-panel" style={{ width: '100%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', position: 'relative' }}>
        
        <button onClick={onClose} style={{ position: 'absolute', right: '1.5rem', top: '1.5rem', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
          <X style={{ width: '24px', height: '24px' }} />
        </button>

        {/* Header Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#06b6d4', textTransform: 'uppercase' }}>{ticket.category}</span>
          <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.08)', color: '#cbd5e1', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>Ticket #{ticket.id}</span>
          <span className={`badge badge-${ticket.status.toLowerCase().replace(' ', '-')}`}>{ticket.status}</span>
        </div>

        <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', marginBottom: '0.5rem' }}>{ticket.title}</h2>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <MapPin style={{ width: '15px', height: '15px', color: '#06b6d4' }} /> {ticket.approx_address}
          </div>
          <div>Reported by: <strong style={{ color: '#cbd5e1' }}>{ticket.reporter_name}</strong></div>
        </div>

        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        {msg && (
          <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
            {msg}
          </div>
        )}

        {/* Interactive Before vs After Slider */}
        <BeforeAfterSlider beforeImg={beforeImg} afterImg={afterImg} />

        {/* Description */}
        <div style={{ background: 'rgba(30, 41, 59, 0.5)', padding: '1.25rem', borderRadius: '12px', marginBottom: '1.5rem', border: '1px solid rgba(255,255,255,0.06)' }}>
          <p style={{ color: '#e2e8f0', fontSize: '0.95rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{ticket.description}</p>
        </div>

        {/* Dispute Resolved Fix Section for Citizens */}
        {ticket.status === 'Resolved' && (
          <div style={{ marginBottom: '1.5rem', padding: '1.25rem', background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.3)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fb7185' }}>Is this problem actually incomplete or broken again?</h4>
                <p style={{ fontSize: '0.8rem', color: '#fda4af' }}>Citizens can dispute a resolution if the repair was unsatisfactory or incomplete.</p>
              </div>
              <button 
                onClick={() => setShowDisputeForm(!showDisputeForm)}
                style={{ background: '#f43f5e', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <RotateCcw style={{ width: '15px', height: '15px' }} /> Dispute This Fix
              </button>
            </div>

            {showDisputeForm && (
              <form onSubmit={handleDisputeFix} style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <textarea 
                  required
                  rows={2}
                  placeholder="Explain why this resolution is incomplete or broken..."
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: 'white', fontSize: '0.85rem' }}
                />
                <button type="submit" disabled={verifying} className="btn-accent" style={{ background: '#f43f5e', justifyContent: 'center' }}>
                  {verifying ? 'Submitting Dispute...' : 'Reopen Ticket for Staff Audit'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Community Verification Actions */}
        {ticket.status !== 'Resolved' && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(15, 23, 42, 0.6)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white', marginBottom: '0.75rem' }}>Community Peer Verification</h4>
            <input 
              type="text" 
              placeholder="Optional verification note..." 
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              style={{ width: '100%', padding: '0.6rem', background: 'rgba(30, 41, 59, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: 'white', fontSize: '0.85rem', marginBottom: '0.75rem' }}
            />
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button disabled={verifying} onClick={() => handleVerify('confirm')} className="btn-accent" style={{ flex: 1, justifyContent: 'center' }}>
                <ThumbsUp style={{ width: '16px', height: '16px' }} /> Confirm Report (+5 Karma)
              </button>
              <button disabled={verifying} onClick={() => handleVerify('dispute')} style={{ flex: 1, justifyContent: 'center', background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', border: '1px solid rgba(244, 63, 94, 0.3)', borderRadius: '8px', padding: '0.6rem', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <AlertTriangle style={{ width: '16px', height: '16px' }} /> Dispute
              </button>
            </div>
          </div>
        )}

        {/* Logs */}
        <div>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white', marginBottom: '0.75rem' }}>Verification Audit Trail ({verifications.length})</h4>
          {verifications.map(v => (
            <div key={v.id} style={{ padding: '0.6rem 0.8rem', background: 'rgba(30,41,59,0.4)', borderRadius: '6px', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
              <div><strong>{v.verification_type === 'confirm' ? '✓ Confirmed' : '⚠ Disputed'}</strong> by {v.username} {v.comment ? `— "${v.comment}"` : ''}</div>
              <span style={{ color: '#64748b' }}>{new Date(v.created_at).toLocaleDateString()}</span>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
