import Image from 'next/image';
import { BRAND_IMAGES } from '@/assets/brand';
import { cn } from '@/utils/cn';

export function BrandLockup({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Image
        src={BRAND_IMAGES.brandMark}
        alt={compact ? 'ICFES Master' : ''}
        width={44}
        height={44}
        className="border-surface-border size-11 shrink-0 rounded-xl border object-cover"
        draggable={false}
      />
      {!compact && (
        <span className="text-on-surface text-lg font-extrabold tracking-tight whitespace-nowrap">ICFES Master</span>
      )}
    </span>
  );
}
