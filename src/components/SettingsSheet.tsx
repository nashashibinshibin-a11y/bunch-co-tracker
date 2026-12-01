import React, { useState } from 'react';
import { Check, Cloud, Copy, Database, KeyRound, RotateCcw, Trash2, Users } from 'lucide-react';
import schemaSql from '../../supabase/schema.sql?raw';
import { useTracker } from '../context/TrackerContext';
import { DEFAULT_WORKSPACE_ID } from '../lib/supabase';
import { BottomSheet, FieldLabel, TextInput } from './ui';

const Card: React.FC<{ icon: React.ReactNode; title: string; right?: React.ReactNode; children: React.ReactNode }> = ({
  icon,
  title,
  right,
  children,
}) => (
  <section className="rounded-2xl bg-card border border-line shadow-soft p-4 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="w-7 h-7 rounded-lg bg-[#FFF1EA] text-brand flex items-center justify-center">{icon}</span>
        <h3 className="text-sm font-bold text-navy">{title}</h3>
      </div>
      {right}
    </div>
    {children}
  </section>
);

const primaryBtn =
  'w-full h-11 rounded-xl bg-brand text-white text-sm font-bold active:scale-[0.98] transition shadow-cta';
const ghostBtn =
  'h-11 px-4 rounded-xl bg-card border border-line text-xs font-bold text-navy active:scale-[0.98] transition';

export const SettingsSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    settings,
    updateSettings,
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

  const [p1, setP1] = useState(settings.partner1Name);
  const [p2, setP2] = useState(settings.partner2Name);
  const [pin, setPin] = useState('');
  const [sbUrl, setSbUrl] = useState(supabaseConfig?.url ?? '');
  const [sbKey, setSbKey] = useState(supabaseConfig?.anonKey ?? '');
  const [sbWs, setSbWs] = useState(supabaseConfig?.workspaceId ?? DEFAULT_WORKSPACE_ID);
  const [copied, setCopied] = useState(false);

  const syncBadge = {
    live: ['Connected', 'bg-profit-bg text-[#047857]'],
    connecting: ['Connecting…', 'bg-pending-bg text-[#B45309]'],
    error: ['Sync error', 'bg-loss-bg text-[#B91C1C]'],
    local: ['Local only', 'bg-app text-muted'],
  }[syncStatus];

  return (
    <BottomSheet title="Settings & Sync" subtitle="Partners, PIN, sample data and cloud sync" onClose={onClose}>
      <div className="space-y-3.5">
        <Card
          icon={<Database className="w-4 h-4" />}
          title="Sample Data"
          right={<span className="text-[11px] text-muted">{hasSampleData ? 'Demo campaigns loaded' : 'Cleared'}</span>}
        >
          {hasSampleData ? (
            <button
              type="button"
              onClick={clearSampleData}
              className="w-full h-11 rounded-xl bg-loss-bg border border-[#FECACA] text-loss text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <Trash2 className="w-4 h-4" /> Clear Sample Data
            </button>
          ) : (
            <button type="button" onClick={restoreSampleData} className={`${ghostBtn} w-full flex items-center justify-center gap-1.5`}>
              <RotateCcw className="w-3.5 h-3.5" /> Load sample campaigns again
            </button>
          )}
        </Card>

        <Card icon={<Users className="w-4 h-4" />} title="Partner Names">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>Partner 1</FieldLabel>
              <TextInput value={p1} maxLength={18} onChange={(e) => setP1(e.target.value)} placeholder="Partner 1" />
            </div>
            <div>
              <FieldLabel>Partner 2</FieldLabel>
              <TextInput value={p2} maxLength={18} onChange={(e) => setP2(e.target.value)} placeholder="Partner 2" />
            </div>
          </div>
          <button
            type="button"
            className={primaryBtn}
            onClick={() => {
              updateSettings({ partner1Name: p1.trim() || 'Partner 1', partner2Name: p2.trim() || 'Partner 2' });
              showToast('Partner names saved', 'success');
            }}
          >
            Save Names
          </button>
        </Card>

        <Card
          icon={<KeyRound className="w-4 h-4" />}
          title="4-Digit Lock PIN"
          right={<span className="text-[11px] text-muted">{settings.isDefaultPin ? 'Default (1234)' : 'Custom PIN'}</span>}
        >
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^\d{4}$/.test(pin)) {
                showToast('PIN must be exactly 4 digits', 'danger');
                return;
              }
              updateSettings({ pin, isDefaultPin: false });
              setPin('');
              showToast('PIN updated', 'success');
            }}
          >
            <TextInput
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="New PIN"
              className="tracking-[0.3em] font-bold num"
            />
            <button type="submit" className={`${ghostBtn} shrink-0`}>
              Update
            </button>
          </form>
        </Card>

        <Card
          icon={<Cloud className="w-4 h-4" />}
          title="Supabase Real-Time Sync"
          right={<span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${syncBadge[1]}`}>{syncBadge[0]}</span>}
        >
          <p className="text-xs text-muted leading-relaxed">
            Sync products, results and expenses live across both phones. Run the SQL once in Supabase, then paste your
            project URL and anon key on each phone (same Workspace ID).
          </p>
          {syncError && (
            <div className="p-2.5 rounded-xl bg-loss-bg border border-[#FECACA] text-xs text-[#B91C1C]">{syncError}</div>
          )}
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(schemaSql);
                setCopied(true);
                showToast('SQL schema copied', 'success');
                window.setTimeout(() => setCopied(false), 2000);
              } catch {
                showToast('Copy failed — open supabase/schema.sql', 'warning');
              }
            }}
            className={`${ghostBtn} w-full flex items-center justify-center gap-1.5`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-profit" /> : <Copy className="w-3.5 h-3.5" />}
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
            <TextInput type="url" value={sbUrl} onChange={(e) => setSbUrl(e.target.value)} placeholder="https://xxxx.supabase.co" className="text-xs" />
            <TextInput type="password" value={sbKey} onChange={(e) => setSbKey(e.target.value)} placeholder="Supabase anon public key" className="text-xs" />
            <TextInput value={sbWs} onChange={(e) => setSbWs(e.target.value)} placeholder="Workspace ID" className="text-xs" />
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
      </div>
    </BottomSheet>
  );
};
