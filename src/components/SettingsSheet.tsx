import React, { useState } from 'react';
import { Check, Cloud, Copy, Database, RotateCcw, Smartphone, Trash2, Users } from 'lucide-react';
import schemaSql from '../../supabase/schema.sql?raw';
import { useTracker } from '../context/TrackerContext';
import { DEFAULT_WORKSPACE_ID } from '../lib/supabase';
import { BrandLogo } from './BrandLogo';
import { BottomSheet, TextInput } from './ui';

const Card: React.FC<{ icon: React.ReactNode; title: string; right?: React.ReactNode; children: React.ReactNode }> = ({
  icon,
  title,
  right,
  children,
}) => (
  <section className="rounded-2xl bg-card border border-line shadow-soft p-4 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-7 h-7 rounded-lg bg-[#FFF1EA] text-brand flex items-center justify-center shrink-0">{icon}</span>
        <h3 className="text-sm font-bold text-navy truncate">{title}</h3>
      </div>
      {right}
    </div>
    {children}
  </section>
);

const primaryBtn = 'w-full h-12 rounded-xl bg-brand text-white text-sm font-bold active:scale-[0.98] transition shadow-cta';
const ghostBtn = 'h-12 px-4 rounded-xl bg-card border border-line text-[13px] font-bold text-navy active:scale-[0.98] transition';

export const SettingsSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    clearSampleData,
    restoreSampleData,
    hasSampleData,
    syncStatus,
    syncError,
    supabaseConfig,
    saveSupabaseConfig,
    disconnectSupabase,
    showToast,
  } = useTracker();

  const [sbUrl, setSbUrl] = useState(supabaseConfig?.url ?? '');
  const [sbKey, setSbKey] = useState(supabaseConfig?.anonKey ?? '');
  const [sbWs, setSbWs] = useState(supabaseConfig?.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const [copied, setCopied] = useState(false);

  const syncBadge = {
    live: ['Live', 'bg-profit-bg text-[#047857]'],
    connecting: ['Connecting…', 'bg-pending-bg text-[#B45309]'],
    error: ['Sync error', 'bg-loss-bg text-[#B91C1C]'],
    local: ['This device only', 'bg-app text-muted'],
  }[syncStatus];

  return (
    <BottomSheet title="Settings" subtitle="Sync, sample data & about" onClose={onClose}>
      <div className="space-y-3.5">
        <Card
          icon={<Cloud className="w-4 h-4" />}
          title="Live Sync (Shibin & Shamil)"
          right={<span className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${syncBadge[1]}`}>{syncBadge[0]}</span>}
        >
          <p className="text-[12.5px] text-muted leading-relaxed">
            Connect Supabase so both phones see the exact same products and logs in real time. Run the SQL script once
            in Supabase, then enter the same URL, key and Workspace ID on both phones.
          </p>
          {syncError && (
            <div className="p-2.5 rounded-xl bg-loss-bg border border-[#FECACA] text-xs text-[#B91C1C] break-words">{syncError}</div>
          )}
          <button
            type="button"
            onClick={async () => {
              let ok = false;
              try {
                if (navigator.clipboard && window.isSecureContext) {
                  await navigator.clipboard.writeText(schemaSql);
                  ok = true;
                }
              } catch {
                ok = false;
              }
              if (!ok) {
                try {
                  const ta = document.createElement('textarea');
                  ta.value = schemaSql;
                  ta.style.position = 'fixed';
                  ta.style.opacity = '0';
                  document.body.appendChild(ta);
                  ta.focus();
                  ta.select();
                  ok = document.execCommand('copy');
                  document.body.removeChild(ta);
                } catch {
                  ok = false;
                }
              }
              if (ok) {
                setCopied(true);
                showToast('SQL script copied', 'success');
                window.setTimeout(() => setCopied(false), 2000);
              } else {
                showToast('Copy failed — open supabase/schema.sql', 'warning');
              }
            }}
            className={`${ghostBtn} w-full flex items-center justify-center gap-1.5 cursor-pointer`}
          >
            {copied ? <Check className="w-4 h-4 text-profit" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Supabase SQL setup script'}
          </button>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!sbUrl.trim() || !sbKey.trim()) {
                showToast('Enter both Project URL and anon key', 'danger');
                return;
              }
              saveSupabaseConfig({ url: sbUrl, anonKey: sbKey, workspaceId: sbWs });
            }}
          >
            <TextInput type="url" value={sbUrl} onChange={(e) => setSbUrl(e.target.value)} placeholder="https://xxxx.supabase.co" />
            <TextInput type="password" value={sbKey} onChange={(e) => setSbKey(e.target.value)} placeholder="Supabase anon public key" />
            <TextInput value={sbWs} onChange={(e) => setSbWs(e.target.value)} placeholder="Workspace ID" />
            <div className="flex gap-2 pt-1">
              <button type="submit" className={primaryBtn}>
                {supabaseConfig ? 'Update Connection' : 'Connect Sync'}
              </button>
              {supabaseConfig && (
                <button type="button" onClick={disconnectSupabase} className={`${ghostBtn} shrink-0`}>
                  Disconnect
                </button>
              )}
            </div>
          </form>
        </Card>

        <Card
          icon={<Database className="w-4 h-4" />}
          title="Sample Data"
          right={<span className="text-[11px] text-muted shrink-0">{hasSampleData ? 'Loaded' : 'Cleared'}</span>}
        >
          {hasSampleData ? (
            <button
              type="button"
              onClick={clearSampleData}
              className="w-full h-12 rounded-xl bg-loss-bg border border-[#FECACA] text-loss text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <Trash2 className="w-4 h-4" /> Clear Sample Data
            </button>
          ) : (
            <button type="button" onClick={restoreSampleData} className={`${ghostBtn} w-full flex items-center justify-center gap-1.5`}>
              <RotateCcw className="w-4 h-4" /> Load sample products again
            </button>
          )}
        </Card>

        <Card icon={<Smartphone className="w-4 h-4" />} title="Install on your phone">
          <ul className="text-[12.5px] text-muted space-y-1 leading-relaxed">
            <li>
              <span className="font-semibold text-navy">iPhone (Safari):</span> Share → Add to Home Screen
            </li>
            <li>
              <span className="font-semibold text-navy">Android (Chrome):</span> ⋮ menu → Install app
            </li>
          </ul>
        </Card>

        <Card icon={<Users className="w-4 h-4" />} title="About">
          <div className="flex flex-col items-center text-center py-2">
            <BrandLogo height={24} />
            <p className="text-[12px] text-muted mt-2">Campaign & product tracker</p>
            <p className="text-[13px] text-navy mt-3">
              Founders: <span className="font-bold">Shibin &amp; Shamil</span>
            </p>
          </div>
        </Card>
      </div>
    </BottomSheet>
  );
};
