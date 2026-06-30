import React, { useState } from 'react';
import IssueCard from './IssueCard.jsx';
import { Search, Filter, Layers, CheckCircle2 } from 'lucide-react';

export default function IssueFeed({ issues, onSelectIssue, selectedCategory, setSelectedCategory }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const filteredIssues = issues.filter(issue => {
    const matchesCategory = !selectedCategory || issue.category === selectedCategory;
    const matchesStatus = !statusFilter || issue.status === statusFilter;
    const matchesSearch = !searchTerm || 
      issue.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      issue.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      issue.approx_address.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesStatus && matchesSearch;
  });

  const categories = ['Pothole', 'Water Leak', 'Streetlight', 'Waste Management', 'Public Infra', 'Traffic Hazard'];
  const statuses = ['Reported', 'Verified', 'In Progress', 'Resolved', 'Disputed'];

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      
      {/* Header Banner */}
      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(30, 41, 59, 0.8) 100%)' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white', marginBottom: '0.5rem' }}>
          Community Issue Watchboard
        </h2>
        <p style={{ color: '#94a3b8', fontSize: '0.95rem', maxWidth: '700px' }}>
          Transparent, real-time community feed. Verify peer reports, track municipal progress, and safeguard neighborhood infrastructure together.
        </p>

        {/* Search and Filters bar */}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '280px', position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', width: '18px', height: '18px' }} />
            <input 
              type="text" 
              placeholder="Search reports by title, keyword, or address..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem 0.75rem 2.8rem',
                background: 'rgba(15, 23, 42, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '10px',
                color: 'white',
                fontSize: '0.9rem',
                outline: 'none'
              }}
            />
          </div>

          {/* Status Dropdown */}
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '0.75rem 1.2rem',
              background: 'rgba(15, 23, 42, 0.7)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '10px',
              color: 'white',
              fontSize: '0.9rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="">All Statuses</option>
            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Category Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>
          <button
            onClick={() => setSelectedCategory(null)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: 'none',
              background: selectedCategory === null ? '#06b6d4' : 'rgba(255,255,255,0.06)',
              color: selectedCategory === null ? 'white' : '#94a3b8',
              fontWeight: 600,
              fontSize: '0.825rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            All Categories
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: selectedCategory === cat ? '#06b6d4' : 'rgba(255,255,255,0.06)',
                color: selectedCategory === cat ? 'white' : '#94a3b8',
                fontWeight: 600,
                fontSize: '0.825rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid List */}
      {filteredIssues.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: '#94a3b8' }}>
          <Layers style={{ width: '48px', height: '48px', margin: '0 auto 1rem auto', color: '#64748b' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white', marginBottom: '0.5rem' }}>No Issues Matching Criteria</h3>
          <p style={{ fontSize: '0.9rem' }}>Try adjusting your search keywords or category filters.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {filteredIssues.map(issue => (
            <IssueCard key={issue.id} issue={issue} onSelect={onSelectIssue} />
          ))}
        </div>
      )}

    </div>
  );
}
