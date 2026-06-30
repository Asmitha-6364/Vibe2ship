import React, { useState, useEffect } from 'react';
import { X, Upload, MapPin, Sparkles, AlertTriangle, CheckCircle, ShieldAlert, FileText, Camera, WifiOff, Mic, MicOff } from 'lucide-react';
import { saveOfflineReport, getOfflineReports, removeOfflineReport } from '../services/offlineStorage.js';

export default function ReportModal({ onClose, onSuccess, user }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Pothole');
  const [urgency, setUrgency] = useState('Medium');
  const [lat, setLat] = useState(37.7749);
  const [lng, setLng] = useState(-122.4194);
  const [approxAddress, setApproxAddress] = useState('Oak St & 4th Ave Crossing');
  const [files, setFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [offlineNotice, setOfflineNotice] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const [clientNonce] = useState(() => 'nonce-' + Math.random().toString(36).substring(2) + Date.now().toString(36));

  useEffect(() => {
    fetchCurrentLocation();

    const handleOnline = () => { syncOfflineQueue(); };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  const startVoiceRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg('Web Speech Recognition API is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (err) => {
      setIsListening(false);
      setErrorMsg(`Voice dictation error: ${err.error}`);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (!title) setTitle(transcript.slice(0, 100));
      setDescription(prev => (prev ? prev + ' ' + transcript : transcript));
    };

    recognition.start();
  };

  const fetchCurrentLocation = () => {
    setGpsLoading(true);
    setGpsError(null);

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      setGpsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(Number(position.coords.latitude.toFixed(5)));
        setLng(Number(position.coords.longitude.toFixed(5)));
        setApproxAddress(`GPS Lock: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
        setGpsLoading(false);
      },
      (err) => {
        setGpsError(`GPS resolution failed (${err.message}). Using manual fallback location picker.`);
        setGpsLoading(false);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const syncOfflineQueue = async () => {
    try {
      const queue = await getOfflineReports();
      if (queue.length === 0) return;

      const token = localStorage.getItem('token');
      for (const item of queue) {
        try {
          const formData = new FormData();
          Object.keys(item).forEach(k => {
            if (k !== 'id' && k !== 'client_timestamp') formData.append(k, item[k]);
          });
          const res = await fetch('/api/issues', {
            method: 'POST',
            headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) },
            body: formData
          });
          if (res.ok) {
            await removeOfflineReport(item.id);
          }
        } catch (e) {
          console.error('Offline sync item failed', e);
        }
      }
      if (onSuccess) onSuccess();
    } catch (e) {}
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files);
    setErrorMsg(null);

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];
    const validFiles = [];
    const previews = [];

    for (const file of selected) {
      if (!allowed.includes(file.type)) {
        setErrorMsg(`Security Rejection: File "${file.name}" is not a permitted image or video format.`);
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setErrorMsg(`File "${file.name}" exceeds maximum size limit of 15MB.`);
        return;
      }
      validFiles.push(file);
      previews.push(URL.createObjectURL(file));
    }

    setFiles(validFiles);
    setFilePreviews(previews);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Authentication Required: Please log in to submit a community issue.');
      return;
    }
    if (!title || !description) {
      setErrorMsg('Please provide a title and detailed description.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setDuplicateWarning(null);

    // OFFLINE INDEXEDDB PERSISTENCE
    if (!navigator.onLine) {
      try {
        await saveOfflineReport({ title, description, category, urgency, lat, lng, approx_address: approxAddress, client_nonce: clientNonce });
        setOfflineNotice(true);
        setSubmitting(false);
        setTimeout(() => { onClose(); }, 2500);
      } catch (storageErr) {
        setErrorMsg(storageErr.message);
        setSubmitting(false);
      }
      return;
    }

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('urgency', urgency);
      formData.append('lat', lat);
      formData.append('lng', lng);
      formData.append('approx_address', approxAddress);
      formData.append('client_nonce', clientNonce);

      files.forEach(f => formData.append('media', f));

      const token = localStorage.getItem('token');
      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData
      });

      const data = await res.json();

      if (res.status === 409) {
        setDuplicateWarning(data);
        setSubmitting(false);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit report');
      }

      onSuccess(data);
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="glass-panel" style={{ width: '100%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', position: 'relative' }}>
        
        <button onClick={onClose} style={{ position: 'absolute', right: '1.5rem', top: '1.5rem', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
          <X style={{ width: '24px', height: '24px' }} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ background: 'rgba(6, 182, 212, 0.15)', padding: '0.6rem', borderRadius: '12px', color: '#06b6d4' }}>
              <Camera style={{ width: '24px', height: '24px' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'white' }}>Report Community Issue</h2>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>AI-Assisted Voice & Visual Reporting</span>
            </div>
          </div>

          <button 
            type="button"
            onClick={startVoiceRecognition}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '20px',
              border: 'none',
              background: isListening ? '#f43f5e' : 'rgba(168, 85, 247, 0.2)',
              color: isListening ? 'white' : '#c084fc',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            {isListening ? <MicOff style={{ width: '16px', height: '16px' }} /> : <Mic style={{ width: '16px', height: '16px' }} />}
            {isListening ? 'Listening...' : '🎙️ Voice Report'}
          </button>
        </div>

        {offlineNotice && (
          <div style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#fbbf24', padding: '1rem', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <WifiOff style={{ width: '20px', height: '20px' }} />
            <span>You are currently offline. Report saved securely to IndexedDB and will auto-sync upon reconnecting!</span>
          </div>
        )}

        {errorMsg && (
          <div style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)', color: '#fb7185', padding: '0.85rem', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert style={{ width: '20px', height: '20px', flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {duplicateWarning && (
          <div style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#fbbf24', padding: '1rem', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, marginBottom: '0.3rem' }}>
              <AlertTriangle style={{ width: '20px', height: '20px' }} /> Duplicate Ticket Alert
            </div>
            <p>{duplicateWarning.message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '100%', padding: '0.7rem', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }}>
                <option value="Pothole">Pothole / Road Hazard</option>
                <option value="Water Leak">Water Leak / Utility</option>
                <option value="Streetlight">Streetlight / Lighting</option>
                <option value="Waste Management">Waste Management / Sanitation</option>
                <option value="Public Infra">Public Infrastructure</option>
                <option value="Traffic Hazard">Traffic Hazard</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>Perceived Urgency</label>
              <select value={urgency} onChange={(e) => setUrgency(e.target.value)} style={{ width: '100%', padding: '0.7rem', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }}>
                <option value="Low">Low (Routine)</option>
                <option value="Medium">Medium (Standard)</option>
                <option value="High">High (High Risk)</option>
                <option value="Critical">Critical (Immediate Safety Danger)</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>Issue Title</label>
            <input type="text" placeholder="e.g. Deep pothole near school crossing" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} style={{ width: '100%', padding: '0.7rem', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }} />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Description</label>
              <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{description.length} / 2000 chars</span>
            </div>
            <textarea rows={4} placeholder="Provide details or tap Voice Report to dictate..." value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} style={{ width: '100%', padding: '0.7rem', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none', resize: 'vertical' }} />
          </div>

          <div style={{ background: 'rgba(30, 41, 59, 0.5)', padding: '1rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <MapPin style={{ width: '16px', height: '16px' }} /> Geo-Location Resolution
              </span>
              <button type="button" onClick={fetchCurrentLocation} style={{ background: 'transparent', border: 'none', color: '#06b6d4', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}>
                {gpsLoading ? 'Acquiring GPS...' : '🔄 Refresh GPS'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Latitude</span>
                <input type="number" step="0.0001" value={lat} onChange={(e) => setLat(parseFloat(e.target.value))} style={{ width: '100%', padding: '0.4rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: 'white', fontSize: '0.8rem' }} />
              </div>
              <div>
                <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Longitude</span>
                <input type="number" step="0.0001" value={lng} onChange={(e) => setLng(parseFloat(e.target.value))} style={{ width: '100%', padding: '0.4rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: 'white', fontSize: '0.8rem' }} />
              </div>
            </div>

            <input type="text" placeholder="Approximate street address" value={approxAddress} onChange={(e) => setApproxAddress(e.target.value)} style={{ width: '100%', padding: '0.5rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: 'white', fontSize: '0.8rem' }} />
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>Photo / Video Evidence</label>
            <div style={{ border: '2px dashed rgba(255,255,255,0.15)', borderRadius: '10px', padding: '1.25rem', textAlign: 'center', background: 'rgba(15, 23, 42, 0.4)', cursor: 'pointer' }}>
              <input type="file" multiple accept="image/*,video/*" onChange={handleFileChange} id="media-upload" style={{ display: 'none' }} />
              <label htmlFor="media-upload" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <Upload style={{ width: '28px', height: '28px', color: '#06b6d4' }} />
                <span style={{ fontSize: '0.85rem', color: '#cbd5e1', fontWeight: 600 }}>Click to upload images or video files</span>
              </label>
            </div>

            {filePreviews.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                {filePreviews.map((src, i) => (
                  <div key={i} style={{ width: '60px', height: '60px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #06b6d4' }}>
                    <img src={src} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '0.85rem', marginTop: '0.5rem' }}>
            <Sparkles style={{ width: '18px', height: '18px' }} />
            {submitting ? 'Analyzing & Submitting...' : 'Submit Report (+10 Karma)'}
          </button>

        </form>
      </div>
    </div>
  );
}
