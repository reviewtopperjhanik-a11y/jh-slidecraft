import { ChevronRight, Code2, Copy, FileText, GitBranch, ShieldCheck, Sparkles, Download, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { BrandLockup } from '@/components/brand/BrandLockup';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/useToast';
import { APP, APP_VERSION } from '@/config/app';
import { useI18n } from '@/i18n/useI18n';
import { copyText } from '@/lib/clipboard';
import { openExternal } from '@/lib/external';
import { checkForUpdates } from '@/lib/update-checker';
import { useDiagnostics } from './useDiagnostics';

function InfoRow({
  icon,
  title,
  body,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition-colors hover:bg-white/60"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/90 bg-white/70 text-ink-soft">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">{body}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
    </button>
  );
}

export function AboutPanel({ onOpenDeveloper }: { onOpenDeveloper: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const collectDiagnostics = useDiagnostics();

  const [updateState, setUpdateState] = useState<{
    status: 'idle' | 'checking' | 'uptodate' | 'available' | 'error';
    latestVersion: string | null;
    releaseNotes: string | null;
    apkUrl: string | null;
    error: string | null;
  }>({ status: 'idle', latestVersion: null, releaseNotes: null, apkUrl: null, error: null });

  async function handleCheckUpdates() {
    setUpdateState({ status: 'checking', latestVersion: null, releaseNotes: null, apkUrl: null, error: null });
    const result = await checkForUpdates();
    if (result.error) {
      setUpdateState({ status: 'error', latestVersion: null, releaseNotes: null, apkUrl: null, error: result.error });
      return;
    }
    if (result.hasUpdate && result.latestVersion) {
      setUpdateState({
        status: 'available',
        latestVersion: result.latestVersion,
        releaseNotes: result.releaseNotes,
        apkUrl: result.apkUrl,
        error: null,
      });
    } else {
      setUpdateState({
        status: 'uptodate',
        latestVersion: null,
        releaseNotes: null,
        apkUrl: null,
        error: null,
      });
    }
  }

  async function handleDownloadApk() {
    if (updateState.apkUrl) {
      await openExternal(updateState.apkUrl);
    }
  }

  async function handleDiagnostics() {
    const report = await collectDiagnostics();
    const copied = await copyText(report);
    toast.show(
      copied ? t.settings.about.diagnosticsCopied : t.common.copyFailed,
      copied ? 'success' : 'error',
    );
  }

  // Silent update check on mount
  useEffect(() => {
    let cancelled = false;
    async function check() {
      const result = await checkForUpdates();
      if (cancelled) return;
      if (result.error) {
        setUpdateState({ status: 'error', latestVersion: null, releaseNotes: null, apkUrl: null, error: result.error });
        return;
      }
      if (result.hasUpdate && result.latestVersion) {
        setUpdateState({
          status: 'available',
          latestVersion: result.latestVersion,
          releaseNotes: result.releaseNotes,
          apkUrl: result.apkUrl,
          error: null,
        });
      } else {
        setUpdateState({
          status: 'uptodate',
          latestVersion: null,
          releaseNotes: null,
          apkUrl: null,
          error: null,
        });
      }
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{t.settings.about.title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">{t.settings.about.body}</p>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-white/90 bg-white/60 p-3.5 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset]">
        <BrandLockup markSize={46} wordmarkClassName="text-[20px]" />
        <div className="ml-auto text-right">
          <p className="text-[11px] font-semibold text-ink">{APP.company}</p>
          <p className="text-[11px] font-semibold text-ink-soft">{t.settings.about.version} · v{APP_VERSION}</p>
          <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-muted">
            <Sparkles className="size-2.5 text-iris" aria-hidden="true" />
            {t.settings.about.channelValue}
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-900/5 overflow-hidden rounded-2xl border border-slate-900/8 bg-white/40">
        <InfoRow
          icon={<Code2 className="size-4" aria-hidden="true" />}
          title={t.settings.about.developer}
          body={t.settings.about.developerBody}
          onClick={onOpenDeveloper}
        />
        <InfoRow
          icon={<GitBranch className="size-4" aria-hidden="true" />}
          title={t.settings.about.releases}
          body={t.settings.about.releasesBody}
          onClick={() => void openExternal(APP.releasesUrl)}
        />
      </div>

      {/* Update status card */}
      <div
        className={[
          'rounded-2xl border p-3.5',
          updateState.status === 'available'
            ? 'border-emerald-900/20 bg-emerald-900/10'
            : updateState.status === 'error'
              ? 'border-rose-900/20 bg-rose-900/10'
              : 'border-slate-900/8 bg-white/40',
        ].join(' ')}
      >
        <div className="flex items-start gap-2.5">
          {updateState.status === 'checking' ? (
            <RefreshCw className="mt-0.5 size-4 shrink-0 animate-spin text-iris" aria-hidden="true" />
          ) : updateState.status === 'available' ? (
            <Download className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          ) : updateState.status === 'error' ? (
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="block text-[12.5px] font-semibold text-ink">
              {updateState.status === 'checking'
                ? t.settings.about.updateChecking
                : updateState.status === 'available'
                  ? t.settings.about.updateAvailable.replace('{version}', updateState.latestVersion ?? '')
                  : updateState.status === 'error'
                    ? t.settings.about.updateError
                    : t.settings.about.updateUpToDate.replace('{version}', APP_VERSION)}
            </p>
            {updateState.status === 'available' && updateState.releaseNotes ? (
              <p className="mt-1 text-[11px] leading-relaxed text-muted max-w-[40ch]">
                {updateState.releaseNotes.length > 120 ? `${updateState.releaseNotes.slice(0, 120)}…` : updateState.releaseNotes}
              </p>
            ) : null}
          </div>
          {updateState.status === 'available' && updateState.apkUrl ? (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Download className="size-3.5" aria-hidden="true" />}
              onClick={handleDownloadApk}
            >
              {t.settings.about.updateDownload}
            </Button>
          ) : updateState.status === 'idle' || updateState.status === 'uptodate' || updateState.status === 'error' ? (
            <Button
              variant="ghost"
              size="sm"
              leadingIcon={<RefreshCw className="size-3.5" aria-hidden="true" />}
              onClick={handleCheckUpdates}
            >
              {t.settings.about.update}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-900/8 bg-white/50 p-3.5">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <div>
            <p className="text-[12.5px] font-semibold text-ink">{t.settings.about.privacy}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{t.settings.about.privacyBody}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-900/8 bg-white/50 p-3.5">
          <FileText className="mt-0.5 size-4 shrink-0 text-iris" aria-hidden="true" />
          <div>
            <p className="text-[12.5px] font-semibold text-ink">{t.settings.about.licenses}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{t.settings.about.licensesBody}</p>
          </div>
        </div>
      </div>

      <Button
        variant="secondary"
        fullWidth
        leadingIcon={<Copy className="size-4" />}
        onClick={() => void handleDiagnostics()}
      >
        {t.settings.about.diagnostics}
      </Button>

      <p className="text-center text-[11px] leading-relaxed text-muted">{t.settings.about.footer}</p>
    </div>
  );
}
