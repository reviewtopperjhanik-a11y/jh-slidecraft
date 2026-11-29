import { useEffect, useState } from 'react';
import { AmbientBackdrop } from '@/components/layout/AmbientBackdrop';
import { AppFooter } from '@/components/layout/AppFooter';
import { AppHeader } from '@/components/layout/AppHeader';
import { HomeWorkspace } from '@/components/home/HomeWorkspace';
import { SplashScreen } from '@/components/splash/SplashScreen';
import { DeveloperModal } from '@/features/developer/DeveloperModal';
import { SettingsModal } from '@/features/settings/SettingsModal';
import type { SettingsTab } from '@/features/settings/settings-context';
import { useSettings } from '@/features/settings/useSettings';
import { useByok } from '@/features/byok/useByok';

type SplashPhase = 'splash' | 'leaving' | 'ready';
type Overlay = 'settings' | 'developer' | null;

const SKIP_SPLASH =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('skipSplash');

export default function App() {
  const { ready: settingsReady } = useSettings();
  const { ready: byokReady } = useByok();
  const [phase, setPhase] = useState<SplashPhase>(SKIP_SPLASH ? 'ready' : 'splash');
  const [minElapsed, setMinElapsed] = useState(SKIP_SPLASH);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('ai');
  const [developerReturnsToSettings, setDeveloperReturnsToSettings] = useState(false);

  useEffect(() => {
    if (SKIP_SPLASH) return;
    const timer = window.setTimeout(() => setMinElapsed(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phase === 'splash' && minElapsed && settingsReady && byokReady) {
      setPhase('leaving');
    }
  }, [phase, minElapsed, settingsReady, byokReady]);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const timer = window.setTimeout(() => setPhase('ready'), 560);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function openSettings(tab: SettingsTab = 'ai') {
    setSettingsTab(tab);
    setDeveloperReturnsToSettings(false);
    setOverlay('settings');
  }

  function openDeveloper(fromSettings: boolean) {
    setDeveloperReturnsToSettings(fromSettings);
    setOverlay('developer');
  }

  return (
    <div data-entered={phase !== 'splash' ? 'true' : 'false'}>
      <AmbientBackdrop />
      <div
        className="app-shell flex min-h-dvh flex-col"
        aria-hidden={phase === 'splash' || undefined}
        inert={phase === 'splash'}
      >
        <AppHeader onOpenSettings={() => openSettings('ai')} />
        <div className="flex-1">
          <HomeWorkspace onOpenSettings={() => openSettings('ai')} />
        </div>
        <AppFooter onOpenDeveloper={() => openDeveloper(false)} />
      </div>

      {phase !== 'ready' ? <SplashScreen leaving={phase === 'leaving'} /> : null}

      {overlay === 'settings' ? (
        <SettingsModal
          open
          onClose={() => setOverlay(null)}
          initialTab={settingsTab}
          onOpenDeveloper={() => openDeveloper(true)}
        />
      ) : null}

      {overlay === 'developer' ? (
        <DeveloperModal
          open
          onClose={() => setOverlay(null)}
          onBackToSettings={
            developerReturnsToSettings ? () => openSettings('about') : undefined
          }
        />
      ) : null}
    </div>
  );
}
