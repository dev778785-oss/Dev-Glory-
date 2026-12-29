import { ASSETS } from '../constants/maps';
import { TacticalImage } from './TacticalImage';

interface BrandLogoProps {
  sizeClass?: string;
  className?: string;
  showBarText?: boolean;
  alt?: string;
}

export function BrandLogo({
  sizeClass = 'h-12 w-12',
  className = '',
  showBarText = true,
  alt = 'Dev Glory app logo',
}: BrandLogoProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-cyan-400/25 bg-[#061D22] shrink-0 ${sizeClass} ${className}`}
      style={{ containerType: 'inline-size' }}
    >
      <TacticalImage
        src={ASSETS.appLogo}
        alt={alt}
        className="h-full w-full object-cover"
        fallbackLabel="DG"
      />
      {showBarText && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[22%] right-[17%] top-[67%] h-[15%] flex items-center justify-center"
          style={{ transform: 'rotate(-5.5deg)' }}
        >
          <span
            className="font-display font-bold uppercase tracking-[0.06em] text-white leading-none whitespace-nowrap"
            style={{ fontSize: '12cqw' }}
          >
            Dev Glory
          </span>
        </div>
      )}
    </div>
  );
}
