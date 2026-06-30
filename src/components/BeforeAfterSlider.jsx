import React, { useState } from 'react';
import { Sparkles, CheckCircle, ImageOff } from 'lucide-react';

export default function BeforeAfterSlider({ beforeImg, afterImg }) {
  const [sliderPos, setSliderPos] = useState(50);

  // Fallback Case: Missing before or after image
  if (!beforeImg && !afterImg) {
    return (
      <div style={{ background: 'rgba(30, 41, 59, 0.4)', padding: '1.5rem', borderRadius: '12px', textAlign: 'center', color: '#94a3b8', marginBottom: '1.25rem' }}>
        <ImageOff style={{ width: '32px', height: '32px', margin: '0 auto 0.5rem auto' }} />
        <p style={{ fontSize: '0.85rem' }}>No photo evidence uploaded for this ticket.</p>
      </div>
    );
  }

  if (!beforeImg && afterImg) {
    return (
      <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)', marginBottom: '1.25rem' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#34d399', display: 'block', marginBottom: '0.5rem' }}>✓ Official Repair Proof Photo</span>
        <div style={{ aspectRatio: '16/9', width: '100%', borderRadius: '8px', overflow: 'hidden' }}>
          <img src={afterImg} alt="Resolved Fix Proof" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      </div>
    );
  }

  if (beforeImg && !afterImg) {
    return (
      <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)', marginBottom: '1.25rem' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: '0.5rem' }}>Reported Problem Evidence (No repair proof uploaded by authority)</span>
        <div style={{ aspectRatio: '16/9', width: '100%', borderRadius: '8px', overflow: 'hidden' }}>
          <img src={beforeImg} alt="Original Reported Issue" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)', marginBottom: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <CheckCircle style={{ width: '18px', height: '18px' }} /> Official Repair Verification Proof
        </span>
        <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Drag slider to compare Before vs After</span>
      </div>

      {/* Enforce 16/9 Aspect Ratio to align images perfectly */}
      <div 
        style={{ position: 'relative', width: '100%', aspectRatio: '16/9', borderRadius: '10px', overflow: 'hidden', userSelect: 'none' }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
          setSliderPos((x / rect.width) * 100);
        }}
        onTouchMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const touch = e.touches[0];
          const x = Math.max(0, Math.min(touch.clientX - rect.left, rect.width));
          setSliderPos((x / rect.width) * 100);
        }}
      >
        <img 
          src={afterImg} 
          alt="After Repair" 
          style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }}
        />
        <span style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(16, 185, 129, 0.85)', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
          AFTER (RESOLVED)
        </span>

        <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${sliderPos}%`, overflow: 'hidden', borderRight: '3px solid #ffffff' }}>
          <img 
            src={beforeImg} 
            alt="Before Repair" 
            style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0, minWidth: '100%' }}
          />
          <span style={{ position: 'absolute', bottom: '10px', left: '10px', background: 'rgba(244, 63, 94, 0.85)', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
            BEFORE (REPORTED)
          </span>
        </div>

        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `calc(${sliderPos}% - 12px)`, width: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'ew-resize' }}>
          <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'white', boxShadow: '0 0 10px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', color: '#0f172a', fontWeight: 900 }}>
            ↔
          </div>
        </div>
      </div>
    </div>
  );
}
