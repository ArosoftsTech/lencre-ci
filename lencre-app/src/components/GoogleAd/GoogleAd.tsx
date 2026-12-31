'use client';

import { useEffect, useRef } from 'react';

type AdFormat = 'auto' | 'rectangle' | 'vertical' | 'horizontal';

interface GoogleAdProps {
  slot: string;
  format?: AdFormat;
  className?: string;
  style?: React.CSSProperties;
}

const formatStyles: Record<AdFormat, React.CSSProperties> = {
  auto: { display: 'block' },
  rectangle: { display: 'block', width: 300, height: 250 },
  vertical: { display: 'block', width: 300, height: 600 },
  horizontal: { display: 'block', width: 728, height: 90 },
};

export default function GoogleAd({
  slot,
  format = 'auto',
  className = '',
  style,
}: GoogleAdProps) {
  const adRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;

    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      pushed.current = true;
    } catch (e) {
      console.error('AdSense error:', e);
    }
  }, []);

  return (
    <div className={`google-ad ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ ...formatStyles[format], ...style }}
        data-ad-client="ca-pub-8553988787983705"
        data-ad-slot={slot}
        data-ad-format={format === 'auto' ? 'auto' : 'rectangle'}
        data-full-width-responsive="true"
      />
    </div>
  );
}
