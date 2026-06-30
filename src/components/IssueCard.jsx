import React from 'react';
import { MapPin, AlertCircle, Sparkles, ThumbsUp, AlertTriangle, MessageSquare } from 'lucide-react';

export default function IssueCard({ issue, onSelect }) {
  const getBadgeClass = (status) => {
    switch (status) {
      case 'Reported': return 'badge-reported';
      case 'Verified': return 'badge-verified';
      case 'In Progress': return 'badge-in-progress';
      case 'Resolved': return 'badge-resolved';
      case 'Disputed': return 'badge-disputed';
      default: return 'badge-reported';
    }
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'Critical': return '#f43f5e';
      case 'High': return '#f59e0b';
      case 'Medium': return '#38bdf8';
      case 'Low': return '#10b981';
      default: return '#38bdf8';
    }
  };

  return (
    <div 
      className="glass-card" 
      onClick={() => onSelect(issue)}
      style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', cursor: 'pointer' }}
    >
      {/* Top Bar: Category & Status */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#06b6d4', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {issue.category}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: getUrgencyColor(issue.urgency), border: `1px solid ${getUrgencyColor(issue.urgency)}`, padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
            {issue.urgency}
          </span>
          <span className={`badge ${getBadgeClass(issue.status)}`}>
            {issue.status}
          </span>
        </div>
      </div>

      {/* Main Title & Description */}
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white', marginBottom: '0.4rem', lineHeight: 1.3 }}>
          {issue.title}
        </h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>
          {issue.description}
        </p>
      </div>

      {/* Media Thumbnail preview if available */}
      {issue.media_urls && issue.media_urls.length > 0 && (
        <div style={{ width: '100%', height: '140px', borderRadius: '8px', overflow: 'hidden', background: 'rgba(0,0,0,0.3)' }}>
          <img 
            src={issue.media_urls[0]} 
            alt={issue.title} 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </div>
      )}

      {/* AI Intelligence Tags */}
      {issue.ai_tags && issue.ai_tags.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <Sparkles style={{ width: '14px', height: '14px', color: '#a855f7' }} />
          {issue.ai_tags.map((tag, idx) => (
            <span key={idx} style={{ fontSize: '0.7rem', background: 'rgba(168, 85, 247, 0.12)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.2)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer Meta */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '0.78rem', color: '#64748b' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <MapPin style={{ width: '14px', height: '14px', color: '#06b6d4' }} />
          <span style={{ color: '#cbd5e1' }}>{issue.approx_address}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: '#38bdf8' }}>
            <ThumbsUp style={{ width: '13px', height: '13px' }} /> Verify
          </span>
          {issue.dispute_count > 0 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: '#fb7185' }}>
              <AlertTriangle style={{ width: '13px', height: '13px' }} /> {issue.dispute_count}
            </span>
          )}
        </div>
      </div>

    </div>
  );
}
