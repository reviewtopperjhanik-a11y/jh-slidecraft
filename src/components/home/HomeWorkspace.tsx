import { EngineCard } from '@/components/home/EngineCard';
import { FeatureGrid } from '@/components/home/FeatureGrid';
import { Hero } from '@/components/home/Hero';
import { DeckOutline, type DeckOutlineSlide } from '@/components/home/DeckOutline';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/components/ui/Button';

export function HomeWorkspace({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useI18n();

  const defaultSlides: DeckOutlineSlide[] = [
    { id: 1, title: 'Title Slide', type: 'title' },
    { id: 2, title: 'Agenda', type: 'section', bulletCount: 3 },
    { id: 3, title: 'Key Priority 1', type: 'content', bulletCount: 3 },
    { id: 4, title: 'Key Priority 2', type: 'content', bulletCount: 3 },
    { id: 5, title: 'Key Priority 3', type: 'content', bulletCount: 3 },
    { id: 6, title: 'Conclusion', type: 'conclusion' },
  ];

  return (
    <main className="app-content">
      <Hero onOpenSettings={onOpenSettings} />
      <EngineCard onOpenSettings={onOpenSettings} />
      <FeatureGrid />
      <DeckOutline slides={defaultSlides} />

      {/* Generation Section */}
      <section className="mx-auto w-full max-w-5xl px-5 pt-14 sm:px-6 sm:pt-20">
        <div className="max-w-2xl">
          <p className="eyebrow">{t.home.features.kicker}</p>
          <h2 className="mt-2 text-[1.85rem] font-semibold leading-[1.1] tracking-[-0.04em] text-ink sm:text-[2.25rem]">
            {t.home.features.title}
          </h2>
        </div>

        <div className="mt-6 space-y-4">
          <Button
            variant="primary"
            onClick={() => window.alert('Generate Deck (PptxGenJS integration coming in Phase 3)')}
            disabled
            className="w-full py-3 rounded-2xl bg-iris text-white font-semibold transition-colors hover:bg-violet-600"
          >
            Generate Deck
          </Button>
        </div>
      </section>
    </main>
  );
}