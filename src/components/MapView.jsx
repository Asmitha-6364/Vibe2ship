import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Filter, AlertTriangle, CheckCircle2, Clock, MapPin } from 'lucide-react';

export default function MapView({ issues, onSelectIssue, selectedCategory, setSelectedCategory }) {
  const mapRef = useRef(null);
  const leafletMapInstance = useRef(null);
  const markersGroupRef = useRef(null);

  useEffect(() => {
    if (!mapRef.current) return;

    if (!leafletMapInstance.current) {
      // Initialize Leaflet map centered at Metro City Coords
      const map = L.map(mapRef.current, {
        center: [37.7749, -122.4194],
        zoom: 13,
        zoomControl: false
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Dark theme map tile layer (CartoDB Dark Matter)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://carto.com/">CartoDB</a>',
        maxZoom: 19
      }).addTo(map);

      markersGroupRef.current = L.layerGroup().addTo(map);
      leafletMapInstance.current = map;
    }
  }, []);

  // Update Markers whenever issues or filter changes
  useEffect(() => {
    if (!leafletMapInstance.current || !markersGroupRef.current) return;

    markersGroupRef.current.clearLayers();

    const filtered = selectedCategory 
      ? issues.filter(i => i.category === selectedCategory) 
      : issues;

    filtered.forEach(issue => {
      const lat = issue.public_lat || issue.lat;
      const lng = issue.public_lng || issue.lng;

      // Determine marker color based on status / urgency
      let markerColor = '#06b6d4'; // default primary cyan
      if (issue.status === 'Resolved') markerColor = '#10b981';
      else if (issue.status === 'In Progress') markerColor = '#a855f7';
      else if (issue.status === 'Disputed') markerColor = '#f43f5e';
      else if (issue.urgency === 'Critical' || issue.urgency === 'High') markerColor = '#f59e0b';

      // Create Custom HTML Icon with pulsing animation for active issues
      const customIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="
            background: ${markerColor};
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 0 16px ${markerColor};
            border: 2px solid #ffffff;
            cursor: pointer;
            transition: transform 0.2s;
          ">
            <div style="width: 10px; height: 10px; background: white; border-radius: 50%;"></div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      // Popup Content
      const popupHtml = `
        <div style="padding: 0.5rem; color: #0f172a; font-family: sans-serif; max-width: 220px;">
          <span style="font-size: 0.7rem; font-weight: 700; text-transform: uppercase; color: #0891b2; display: block;">${issue.category}</span>
          <h4 style="font-size: 0.95rem; font-weight: 700; margin: 0.2rem 0 0.4rem 0; line-height: 1.2;">${issue.title}</h4>
          <p style="font-size: 0.75rem; color: #475569; margin-bottom: 0.5rem;">${issue.approx_address}</p>
          <button id="view-ticket-${issue.id}" style="
            background: #06b6d4;
            color: white;
            border: none;
            width: 100%;
            padding: 0.4rem;
            border-radius: 6px;
            font-weight: 600;
            font-size: 0.75rem;
            cursor: pointer;
          ">Inspect Ticket & Verify</button>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('popupopen', () => {
        const btn = document.getElementById(`view-ticket-${issue.id}`);
        if (btn) {
          btn.onclick = () => onSelectIssue(issue);
        }
      });

      markersGroupRef.current.addLayer(marker);
    });

    if (filtered.length > 0 && leafletMapInstance.current) {
      try {
        const bounds = L.latLngBounds(filtered.map(i => [i.public_lat || i.lat, i.public_lng || i.lng]));
        leafletMapInstance.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      } catch (e) {}
    }
  }, [issues, selectedCategory, onSelectIssue]);

  const categories = ['Pothole', 'Water Leak', 'Streetlight', 'Waste Management', 'Public Infra', 'Traffic Hazard'];

  return (
    <div style={{ position: 'relative', width: '100%', height: 'calc(100vh - 80px)', padding: '1rem', display: 'flex', gap: '1rem' }}>
      
      {/* Map Sidebar Filters Panel */}
      <div className="glass-panel" style={{ width: '320px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter style={{ color: '#06b6d4', width: '20px', height: '20px' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white' }}>Geospatial Radar</h3>
        </div>

        <p style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.4 }}>
          Live interactive map displaying community reports with privacy-shielded coordinates. Select a category to isolate problem zones.
        </p>

        {/* Category Filters */}
        <div>
          <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '0.5rem' }}>
            Filter Category
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <button 
              onClick={() => setSelectedCategory(null)}
              style={{
                textAlign: 'left',
                padding: '0.6rem 0.8rem',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: selectedCategory === null ? 'rgba(6, 182, 212, 0.2)' : 'rgba(30, 41, 59, 0.4)',
                borderColor: selectedCategory === null ? '#06b6d4' : 'transparent',
                color: selectedCategory === null ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600
              }}
            >
              🌐 All Categories ({issues.length})
            </button>
            {categories.map(cat => {
              const count = issues.filter(i => i.category === cat).length;
              return (
                <button 
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    textAlign: 'left',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    background: selectedCategory === cat ? 'rgba(6, 182, 212, 0.2)' : 'rgba(30, 41, 59, 0.4)',
                    borderColor: selectedCategory === cat ? '#06b6d4' : 'transparent',
                    color: selectedCategory === cat ? '#ffffff' : '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>{cat}</span>
                  <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.1)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div style={{ marginTop: 'auto', background: 'rgba(15, 23, 42, 0.6)', padding: '0.85rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>Status Legend</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', fontSize: '0.75rem', color: '#cbd5e1' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#06b6d4' }}></span> Reported</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }}></span> Urgent</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#a855f7' }}></span> In Progress</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></span> Resolved</div>
          </div>
        </div>

      </div>

      {/* Main Map Container */}
      <div style={{ flex: 1, position: 'relative', borderRadius: '16px', overflow: 'hidden' }}>
        <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      </div>

    </div>
  );
}
