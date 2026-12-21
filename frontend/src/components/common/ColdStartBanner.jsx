import React, { useEffect, useState } from 'react';
import { Loader2, Cloud } from 'lucide-react';

const ColdStartBanner = () => {
  const [isWaking, setIsWaking] = useState(false);

  useEffect(() => {
    const onColdStart = (e) => {
      setIsWaking(Boolean(e?.detail?.waking));
    };
    window.addEventListener('neuroml:cold-start', onColdStart);
    return () => window.removeEventListener('neuroml:cold-start', onColdStart);
  }, []);

  if (!isWaking) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4">
      <div
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-full border border-purple-500/40 shadow-lg backdrop-blur-md text-xs font-medium"
        style={{ backgroundColor: 'rgba(17, 24, 39, 0.96)', color: '#f8fafc' }}
      >
        <Loader2 className="w-3.5 h-3.5 text-purple-400 animate-spin shrink-0" />
        <Cloud className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span style={{ color: '#f8fafc' }}>
          Waking up Render cloud server (free-tier cold start, ~15–30s)...
        </span>
      </div>
    </div>
  );
};

export default ColdStartBanner;
