import { Settings2 } from 'lucide-react';
import { BrandLockup } from '@/components/brand/BrandLockup';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/i18n/useI18n';
import { LanguageToggle } from './LanguageToggle';

export function AppHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useI18n();

  return (
    <header className="glass-header sticky top-0 z-40" style={{ paddingTop: 'var(--safe-top)' }}>
      <div className="mx-auto flex h-[58px] w-full max-w-5xl items-center justify-between gap-2 px-3 sm:h-[64px] sm:px-6">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t.header.homeLabel}
          className="-ml-1 flex min-h-11 items-center rounded-2xl px-1 transition-transform duration-150 active:scale-[0.985]"
        >
          <BrandLockup markSize={31} wordmarkClassName="text-[16.5px] sm:text-[17.5px]" />
        </button>
        <div className="flex items-center gap-1.5">
          <LanguageToggle />
          <IconButton label={t.header.openSettings} onClick={onOpenSettings}>
            <Settings2 className="size-[18px]" aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </header>
  );
}
