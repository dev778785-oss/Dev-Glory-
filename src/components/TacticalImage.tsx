import { useState } from 'react';
import { Flame } from 'lucide-react';

interface TacticalImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function TacticalImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'dev Glory',
}: TacticalImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1B1F29] via-[#12161F] to-[#1F1711] text-amber-400/80 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Flame className="h-8 w-8 mb-2 opacity-80" />
        <span className="font-display text-sm font-semibold tracking-wider text-slate-300">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
