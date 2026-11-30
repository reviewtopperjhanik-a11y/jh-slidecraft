import { useI18n } from '@/i18n/useI18n';
import { BrandLockup } from '@/components/brand/BrandLockup';
import { Button } from '@/components/ui/Button';

export function HomeHub({
  onCreateAI,
  onCreateManual,
  onUseTemplate,
  onOpenSettings,
}: {
  onCreateAI: () => void;
  onCreateManual: () => void;
  onUseTemplate: () => void;
  onOpenSettings: () => void;
}) {
  const { t } = useI18n();

  return (
    <main className="pt-6 sm:pt-9">
      <div className="mx-auto w-full max-w-6xl px-4 pb-8">
        {/* Top bar: brand, language toggle, settings */}
        <header className="glass-header sticky top-0 z-40 backdrop-blur-[30px] border-b border-slate-200/50" style={{ paddingTop: 'var(--safe-top)' }}>
          <div className="mx-auto flex h-[58px] w-full max-w-6xl items-center justify-between gap-2 px-3 sm:h-[64px] sm:px-6">
            <Button variant="ghost" size="sm" aria-label={t.common.back} onClick={() => undefined}>
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </Button>
            <BrandLockup markSize={31} wordmarkClassName="text-[16.5px] sm:text-[17.5px]" />
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                aria-label="English"
                onClick={() => {}}
                className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-ink"
              >
                EN
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Bangla"
                onClick={() => {}}
                className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-white"
              >
                BN
              </Button>
            </div>
            <Button variant="ghost" size="sm" aria-label={t.header.openSettings} onClick={onOpenSettings}>
              <svg className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </Button>
          </div>
        </header>

        {/* Three primary action cards */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Card 1: Create with AI */}
          <Button
            variant="primary"
            size="lg"
            onClick={onCreateAI}
            aria-label={t.home.hub.createAI}
          >
            <svg
              className="size-5 shrink-0 text-iris"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <circle cx="9" cy="9" r="2" />
              <circle cx="20" cy="20" r="2" />
              <path d="M1 12s4-8 11-8 11 8-11 8" />
              <path d="M21 16l-5-5l5-5" />
            </svg>
            <span className="ml-3 text-[15px] font-semibold text-ink">{t.home.hub.createAI}</span>
          </Button>

          {/* Card 2: Create Manually */}
          <Button
            variant="secondary"
            size="lg"
            onClick={onCreateManual}
            aria-label={t.home.hub.createManual}
          >
            <svg
              className="size-5 shrink-0 text-slate-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="ml-3 text-[15px] font-semibold text-ink">{t.home.hub.createManual}</span>
          </Button>

          {/* Card 3: Use a Template */}
          <Button
            variant="ghost"
            size="lg"
            onClick={onUseTemplate}
            aria-label={t.home.hub.useTemplate}
          >
            <svg
              className="size-5 shrink-0 text-slate-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="21" x2="9" y2="9" />
            </svg>
            <span className="ml-3 text-[15px] font-semibold text-ink">{t.home.hub.useTemplate}</span>
          </Button>
        </section>
      </div>
    </main>
  );
}