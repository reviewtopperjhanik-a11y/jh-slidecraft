import { useEffect, useState } from 'react';
import { AmbientBackdrop } from '@/components/layout/AmbientBackdrop';
import { AppHeader } from '@/components/layout/AppHeader';
import { SplashScreen } from '@/components/splash/SplashScreen';
import { HomeHub } from '@/features/studio/pages/HomeHub';
import { DeckStudio } from '@/features/studio/DeckStudio';
import { SettingsModal } from '@/features/settings/SettingsModal';
import { DeveloperModal } from '@/features/developer/DeveloperModal';
import { useSettings } from '@/features/settings/useSettings';
import { useByok } from '@/features/byok/useByok';
import { useBackHandler } from '@/lib/back-navigation';

const SKIP_SPLASH =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('skipSplash');

export default function App() {
  const { ready: settingsReady } = useSettings();
  const { ready: byokReady } = useByok();
  const [phase, setPhase] = useState(0); // 0=splash, 1=leaving, 2=ready
  const [minElapsed, setMinElapsed] = useState(false);
  const [view, setView] = useState<'hub' | 'studio' | 'settings' | 'developer'>('hub');

  useEffect(() => {
    if (SKIP_SPLASH) return;
    const timer = window.setTimeout(() => setMinElapsed(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phase === 0 && minElapsed && settingsReady && byokReady) {
      setPhase(1);
    }
  }, [phase, minElapsed, settingsReady, byokReady]);

  useEffect(() => {
    if (phase === 1) {
      const timer = window.setTimeout(() => setPhase(2), 560);
      return () => window.clearTimeout(timer);
    }
  }, [phase]);

  useBackHandler(100, () => {
    if (phase < 2) return true;
    if (view === 'hub') {
      setView('studio');
      return true;
    }
    return false;
  });

  return (
    <div data-entered={phase !== 0 ? 'true' : 'false'}>
      <AmbientBackdrop />
      <div
        className="app-shell flex min-h-dvh flex-col"
        aria-hidden={phase < 2 ? undefined : false}
        inert={phase < 2}
      >
        <AppHeader
          view="studio"
          onNavigate={() => setView('studio')}
          onOpenSettings={() => setView('settings')}
        />
        {view === 'hub' ? (
          <HomeHub
            onCreateAI={() => setView('studio')}
            onCreateManual={() => setView('studio')}
            onUseTemplate={() => setView('studio')}
            onOpenSettings={() => setView('settings')}
          />
        ) : null}
        {view === 'studio' ? (
          <DeckStudio onOpenSettings={() => setView('settings')} />
        ) : null}
      </div>

      {phase !== 2 ? <SplashScreen leaving={phase === 1} /> : null}

      {view === 'settings' ? (
        <SettingsModal
          open
          onClose={() => setView('hub')}
          initialTab="ai"
          onOpenDeveloper={() => {}}
        />
      ) : null}

      {view === 'developer' ? (
        <DeveloperModal open onClose={() => setView('hub')} onBackToSettings={() => setView('hub')} />
      ) : null}
    </div>
  );
}