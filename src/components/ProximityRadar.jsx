import React, { useState, useEffect } from 'react';
import { ShieldAlert, Bell, X, MapPin, Settings } from 'lucide-react';

function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function ProximityRadar({ issues }) {
  const [nearbyHazard, setNearbyHazard] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [radarEnabled, setRadarEnabled] = useState(() => localStorage.getItem('safety_radar_enabled') === 'true');

  const toggleRadar = () => {
    const next = !radarEnabled;
    setRadarEnabled(next);
    localStorage.setItem('safety_radar_enabled', String(next));
  };

  useEffect(() => {
    if (!radarEnabled || !navigator.geolocation) return;

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;

        // Filter active hazards strictly
        const activeHazards = issues.filter(i => (i.urgency === 'Critical' || i.urgency === 'High') && i.status !== 'Resolved');

        for (const hazard of activeHazards) {
          const dist = getDistanceMeters(userLat, userLng, hazard.lat, hazard.lng);
          if (dist <= 150) {
            // Check 30-minute cooldown per hazard
            const cooldownKey = `radar_cooldown_${hazard.id}`;
            const lastAlert = localStorage.getItem(cooldownKey);
            const now = Date.now();

            if (!lastAlert || (now - parseInt(lastAlert)) > 30 * 60 * 1000) {
              localStorage.setItem(cooldownKey, String(now));
              setNearbyHazard({ ...hazard, distance: Math.round(dist) });

              if ('Notification' in window && Notification.permission === 'granted' && !dismissed) {
                new Notification(`🚨 Safety Radar Warning`, {
                  body: `Caution: ${hazard.category} (${hazard.title}) reported ${Math.round(dist)}m away at ${hazard.approx_address}.`,
                  icon: '/favicon.ico'
                });
              }
            }
            break;
          }
        }
      },
      (err) => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [issues, radarEnabled, dismissed]);

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
      
      {/* Settings Radar Toggle Pill */}
      <button 
        onClick={toggleRadar}
        style={{
          background: radarEnabled ? 'rgba(16, 185, 129, 0.2)' : 'rgba(30, 41, 59, 0.8)',
          border: `1px solid ${radarEnabled ? '#10b981' : 'rgba(255,255,255,0.1)'}`,
          color: radarEnabled ? '#34d399' : '#94a3b8',
          padding: '0.4rem 0.8rem',
          borderRadius: '20px',
          fontSize: '0.75rem',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}
      >
        <Bell style={{ width: '13px', height: '13px' }} /> Safety Radar: {radarEnabled ? 'ON (100m Guard)' : 'OFF'}
      </button>

      {/* Hazard Alert Widget */}
      {radarEnabled && nearbyHazard && !dismissed && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(244, 63, 94, 0.5)',
          borderRadius: '16px',
          padding: '1.2rem',
          maxWidth: '360px',
          color: 'white',
          boxShadow: '0 12px 32px rgba(244, 63, 94, 0.4)'
        }}>
          <button onClick={() => setDismissed(true)} style={{ position: 'absolute', right: '1rem', top: '1rem', background: 'transparent', border: 'none', color: '#fda4af', cursor: 'pointer' }}>
            <X style={{ width: '18px', height: '18px' }} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
            <ShieldAlert style={{ width: '22px', height: '22px', color: '#fb7185' }} />
            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#ffe4e6' }}>Safety Radar Alert</span>
          </div>
          <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: '0.2rem 0 0.4rem 0' }}>{nearbyHazard.title}</h4>
          <p style={{ fontSize: '0.8rem', color: '#fecdd3', marginBottom: '0.6rem' }}>📍 Approaching {nearbyHazard.distance}m from {nearbyHazard.approx_address}</p>
        </div>
      )}

    </div>
  );
}
