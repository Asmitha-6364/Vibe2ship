import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import MapView from './components/MapView.jsx';
import IssueFeed from './components/IssueFeed.jsx';
import MunicipalDashboard from './components/MunicipalDashboard.jsx';
import ImpactDashboard from './components/ImpactDashboard.jsx';
import ReportModal from './components/ReportModal.jsx';
import IssueDetailModal from './components/IssueDetailModal.jsx';
import AuthModal from './components/AuthModal.jsx';
import ProximityRadar from './components/ProximityRadar.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('map');
  const [issues, setIssues] = useState([]);
  const [loadingIssues, setLoadingIssues] = useState(true);
  const [user, setUser] = useState(null);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    fetchIssues();
    checkCurrentUser();
  }, []);

  const fetchIssues = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/issues', {
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });
      const data = await res.json();
      setIssues(data);
      setLoadingIssues(false);
    } catch (err) {
      console.error('Error fetching issues:', err);
      setLoadingIssues(false);
    }
  };

  const checkCurrentUser = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        localStorage.removeItem('token');
      }
    } catch (err) {
      console.error('Error checking session:', err);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('token');
    setUser(null);
    if (activeTab === 'municipal') setActiveTab('map');
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to permanently delete your account? Your personal data will be erased and your reported issues will be anonymized.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/auth/account', {
        method: 'DELETE',
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      alert(data.message);
      localStorage.removeItem('token');
      setUser(null);
      if (activeTab === 'municipal') setActiveTab('map');
      fetchIssues();
    } catch (err) {
      alert(`Account Deletion Failed: ${err.message}`);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Navigation Bar */}
      <Navbar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onOpenAuth={() => setShowAuthModal(true)}
        onLogout={handleLogout}
        onDeleteAccount={handleDeleteAccount}
        onOpenReport={() => setShowReportModal(true)}
      />

      {/* Main Content View Switcher */}
      <main style={{ flex: 1 }}>
        {activeTab === 'map' && (
          <MapView 
            issues={issues} 
            onSelectIssue={(issue) => setSelectedIssue(issue)}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
          />
        )}

        {activeTab === 'feed' && (
          <IssueFeed 
            issues={issues} 
            onSelectIssue={(issue) => setSelectedIssue(issue)}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
          />
        )}

        {activeTab === 'municipal' && (
          <MunicipalDashboard 
            issues={issues}
            onRefresh={fetchIssues}
            user={user}
          />
        )}

        {activeTab === 'analytics' && (
          <ImpactDashboard />
        )}
      </main>

      {/* Geofenced Safety Proximity Radar */}
      <ProximityRadar issues={issues} />

      {/* Modals */}
      {showReportModal && (
        <ReportModal 
          onClose={() => setShowReportModal(false)}
          onSuccess={() => { fetchIssues(); }}
          user={user}
        />
      )}

      {selectedIssue && (
        <IssueDetailModal 
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          user={user}
          onRefresh={fetchIssues}
        />
      )}

      {showAuthModal && (
        <AuthModal 
          onClose={() => setShowAuthModal(false)}
          onLoginSuccess={(u) => { setUser(u); checkCurrentUser(); }}
        />
      )}

    </div>
  );
}
