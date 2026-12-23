import React, { useEffect, useRef, useState } from 'react';
import { Compass } from 'lucide-react';

/**
 * Interactive 360° Room Tour using Pannellum (loaded cleanly via CDN).
 */
export default function PanoramaViewer({ imageUrl, title }) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!imageUrl) return;
    let cancelled = false;

    const loadScript = () =>
      new Promise((resolve, reject) => {
        if (window.pannellum) return resolve();
        const existingCss = document.querySelector('link[data-pannellum]');
        if (!existingCss) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css';
          link.setAttribute('data-pannellum', 'true');
          document.head.appendChild(link);
        }
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Pannellum'));
        document.body.appendChild(script);
      });

    loadScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.pannellum) return;
        try {
          viewerRef.current = window.pannellum.viewer(containerRef.current, {
            type: 'equirectangular',
            panorama: imageUrl,
            autoLoad: true,
            showZoomCtrl: true,
            showFullscreenCtrl: true,
            compass: false,
            title: title || 'Grand Royal 360° Tour',
            autoRotate: -2,
          });
        } catch {
          setError(true);
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
      try {
        viewerRef.current?.destroy?.();
      } catch {
        // ignore cleanup error
      }
    };
  }, [imageUrl, title]);

  if (!imageUrl || error) {
    return (
      <div className="bg-royal-deep text-white/80 border border-royal-gold/30 p-10 text-center space-y-2">
        <Compass className="w-8 h-8 text-royal-gold mx-auto" />
        <p className="text-sm font-light">360° Panoramic Tour Preview</p>
        <p className="text-xs text-white/55">
          Drag-and-explore Pannellum panorama requires an active internet connection to load the viewer library.
        </p>
      </div>
    );
  }

  return (
    <div className="relative border border-royal-gold/40 bg-royal-deep overflow-hidden">
      <div ref={containerRef} className="w-full h-[380px] sm:h-[440px]" />
      <div className="absolute top-3 right-3 bg-royal-green/90 text-royal-gold border border-royal-gold/40 px-3 py-1 text-[10px] uppercase tracking-[0.2em] pointer-events-none flex items-center gap-1.5">
        <Compass className="w-3.5 h-3.5" />
        Drag to Explore 360°
      </div>
    </div>
  );
}
