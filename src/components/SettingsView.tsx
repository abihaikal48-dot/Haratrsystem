import React, { useState, useEffect } from 'react';
import {
  Save, CheckCircle2, AlertTriangle, ShieldCheck,
  Building, Mail, Bell, Sliders, Cloud, RefreshCw,
  Key, Lock, Clock, Shield, Globe, ExternalLink,
  Copy, Check, Eye, EyeOff, FileText, ShieldAlert,
  Smartphone, Database, Download, Zap
} from 'lucide-react';
import { db } from '../lib/storage';
import { SystemSettings, LogAktivitas } from '../types';
import { pullAllFromSupabase, changePasswordWithSupabaseAuth } from '../lib/supabase';
import {
  getSavedGoogleSheetWebhook,
  saveGoogleSheetWebhook,
  syncAllDataToGoogleSheets,
  HARA_APPS_SCRIPT_TEMPLATE,
} from '../lib/googleSheetSync';
import { runAutoProvisionBackend, collectLocalManagedTables } from '../lib/serverSync';
import {
  runDataIntegrityRepair,
  getLastDataRepairSummary,
  DataRepairSummary,
} from '../lib/dataIntegrityRepair';
import { ModernOptionSelector } from './ModernOptionSelector';
import { PageHeaderBanner } from './PageHeaderBanner';

export const SettingsView: React.FC = () => {
  const currentUser = db.getCurrentUser();
  const [activeTab, setActiveTab] = useState<'parameter' | 'keamanan' | 'cloud_database' | 'audit_log'>('keamanan');

  const [settings, setSettings] = useState<SystemSettings>({
    email_penerima: 'haikal@harachicken.com',
    notif_prioritas_tinggi: 'Ya',
    ambang_pola_berulang: 3,
    hari_pola_berulang: 30,
    nama_perusahaan: 'HARA TRAINING & OPERATIONS',
    lead_trainer: 'Haikal Abi (Trainer Operasional)',
    inactivity_timeout_minutes: 15,
    supervisor_security_pin: '123456',
    enforce_pin_on_critical_actions: true,
  });

  const [saved, setSaved] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [isRepairingData, setIsRepairingData] = useState(false);
  const [repairSummary, setRepairSummary] = useState<DataRepairSummary | null>(() =>
    getLastDataRepairSummary()
  );
  const [repairMessage, setRepairMessage] = useState<string | null>(null);

  // Password change state
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passStatus, setPassStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // PIN change state
  const [pinValue, setPinValue] = useState('123456');
  const [pinSaved, setPinSaved] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  // Google Sheets Webhook state
  const [googleSheetsWebhookUrl, setGoogleSheetsWebhookUrl] = useState<string>(() => {
    return getSavedGoogleSheetWebhook() || 'https://script.google.com/macros/s/AKfycbyOdNACeBvN7gDxGPV0THoUDyYxTbr9CYm7aI8BtRAd4dV_Dz0gFmV4fjoEJDjkWWfPFg/exec';
  });
  const [webhookSaved, setWebhookSaved] = useState(false);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [isBulkSyncingSheets, setIsBulkSyncingSheets] = useState(false);
  const [copiedCodeGs, setCopiedCodeGs] = useState(false);
  const [webhookTestResult, setWebhookTestResult] = useState<string | null>(null);

  // Copy domain state
  const [copiedDomain, setCopiedDomain] = useState(false);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<LogAktivitas[]>([]);

  useEffect(() => {
    const syncLocal = () => {
      const data = db.getTable<SystemSettings>('settings');
      if (data.length) {
        setSettings(data[0]);
        if (data[0].supervisor_security_pin) {
          setPinValue(data[0].supervisor_security_pin);
        }
        if (data[0].google_sheets_webhook_url) {
          setGoogleSheetsWebhookUrl(data[0].google_sheets_webhook_url);
        }
      }

      const logs = db.getTable<LogAktivitas>('logs');
      setAuditLogs(logs);
    };

    syncLocal();
    const unsubSettings = db.subscribe('settings', syncLocal);
    const unsubLogs = db.subscribe('log_aktivitas', syncLocal);
    return () => {
      unsubSettings();
      unsubLogs();
    };
  }, []);

  const handleSave = () => {
    const list = db.getTable<SystemSettings>('settings');
    const updated = {
      ...settings,
      supervisor_security_pin: pinValue,
      google_sheets_webhook_url: googleSheetsWebhookUrl,
    };
    if (list.length) {
      db.updateRow('settings', (list[0] as any).id, updated);
    } else {
      db.insertRow('settings', updated);
    }
    saveGoogleSheetWebhook(googleSheetsWebhookUrl);
    db.addLog('UBAH', 'Pengaturan', 'Parameter sistem dan preferensi keamanan diperbarui.');
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleSaveWebhook = async () => {
    saveGoogleSheetWebhook(googleSheetsWebhookUrl);
    try {
      await fetch('/api/db/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleSheetsWebhookUrl: googleSheetsWebhookUrl.trim() }),
      });
    } catch {
      // ignore
    }
    setWebhookSaved(true);
    setTimeout(() => setWebhookSaved(false), 3000);
  };

  const handleTestWebhook = async () => {
    setIsTestingWebhook(true);
    setWebhookTestResult(null);
    try {
      const res = await fetch('/api/sync/spreadsheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: googleSheetsWebhookUrl.trim(),
          payload: {
            event: 'TEST_WEBHOOK_PING',
            timestamp: new Date().toISOString(),
            pengirim: currentUser?.nama || 'Trainer HARA',
            message: 'Tes koneksi webhook Google Sheets sukses terkirim dari pengaturan HARA TRAINER PRO.',
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setWebhookTestResult('Koneksi Webhook Google Sheets sukses terhubung!');
      } else {
        setWebhookTestResult('Gagal: ' + (data.message || 'Error'));
      }
    } catch (err: any) {
      setWebhookTestResult('Gagal kirim: ' + (err?.message || 'Koneksi error'));
    } finally {
      setIsTestingWebhook(false);
    }
  };

  const handlePushSupabase = async () => {
    setIsSyncing(true);
    setSyncStatusMsg(null);
    try {
      const provRes = await runAutoProvisionBackend(collectLocalManagedTables());
      const res = await pullAllFromSupabase();
      if (provRes.success || res.success) {
        setSyncStatusMsg(provRes.message || 'Berhasil menyinkronkan data dengan Cloud Supabase.');
      } else {
        setSyncStatusMsg('Gagal sinkronisasi Supabase.');
      }
    } catch (e: any) {
      setSyncStatusMsg('Gagal menyinkronkan: ' + (e?.message || 'Error'));
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRunDataRepair = async () => {
    setIsRepairingData(true);
    setRepairMessage(null);
    try {
      const summary = await runDataIntegrityRepair({ force: true, pushToCloud: true });
      setRepairSummary(summary);
      setRepairMessage(
        `Audit selesai: ${summary.recalculatedPracticeCount} skor praktik dihitung ulang (50/30/20), ${summary.removedEmptyBatchCount} batch kosong dibersihkan, ${summary.mergedDuplicateBatchCount} batch duplikat digabung, ${summary.normalizedOutletRecords} outlet dirapikan.`
      );
    } catch (err: any) {
      setRepairMessage(`Gagal menjalankan perbaikan data: ${err?.message || 'Error tidak diketahui'}`);
    } finally {
      setIsRepairingData(false);
    }
  };

  const handleBulkSyncSheets = async () => {
    setIsBulkSyncingSheets(true);
    setWebhookTestResult(null);
    try {
      saveGoogleSheetWebhook(googleSheetsWebhookUrl);
      await fetch('/api/db/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleSheetsWebhookUrl: googleSheetsWebhookUrl.trim() }),
      }).catch(() => {});
      const res = await syncAllDataToGoogleSheets(collectLocalManagedTables(), googleSheetsWebhookUrl.trim());
      setWebhookTestResult(res.message);
    } catch (err: any) {
      setWebhookTestResult('Gagal bulk sync: ' + (err?.message || 'Error'));
    } finally {
      setIsBulkSyncingSheets(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassStatus(null);
    if (!currentUser) return;

    if (!currentPass.trim()) {
      setPassStatus({ type: 'error', msg: 'Masukkan kata sandi saat ini terlebih dahulu.' });
      return;
    }

    if (newPass.trim().length < 6) {
      setPassStatus({ type: 'error', msg: 'Kata sandi baru minimal harus 6 karakter.' });
      return;
    }

    if (newPass !== confirmPass) {
      setPassStatus({ type: 'error', msg: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }

    const res = await changePasswordWithSupabaseAuth(
      currentUser.email || currentUser.id,
      currentPass,
      newPass
    );

    if (!res.success) {
      setPassStatus({ type: 'error', msg: res.message || 'Gagal memperbarui kata sandi.' });
      return;
    }

    db.addLog('UBAH', 'Keamanan', `User ${currentUser.nama} (${currentUser.role}) berhasil memperbarui kata sandi akun.`);
    setPassStatus({ type: 'success', msg: res.message || 'Kata sandi akun berhasil diperbarui dan tersinkron ke semua perangkat!' });
    setCurrentPass('');
    setNewPass('');
    setConfirmPass('');
  };

  const handleSavePin = () => {
    if (pinValue.length !== 6 || !/^\d+$/.test(pinValue)) {
      setPinError('PIN Keamanan harus terdiri dari tepat 6 digit angka.');
      return;
    }
    setPinError(null);
    const updated = { ...settings, supervisor_security_pin: pinValue };
    setSettings(updated);
    const list = db.getTable<SystemSettings>('settings');
    if (list.length) {
      db.updateRow('settings', (list[0] as any).id, updated);
    } else {
      db.insertRow('settings', updated);
    }
    db.addLog('UBAH', 'Keamanan', `PIN Keamanan Supervisor 6-digit diperbarui.`);
    setPinSaved(true);
    setTimeout(() => setPinSaved(false), 3000);
  };

  const handleCopyDomain = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.hostname);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2500);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in duration-300">
      {/* 1. UNIFIED PAGE HEADER */}
      <PageHeaderBanner
        category="PENGATURAN & KEAMANAN SISTEM"
        title="Pusat Keamanan, Parameter & Cloud"
        description="Kelola hak akses personil resmi, kata sandi, PIN tindakan kritis, batas inaktivitas layar, dan konfigurasi otorisasi domain Cloud Firebase."
        icon={<ShieldCheck size={22} className="text-[#96171B]" />}
        rightElement={
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#96171B] hover:bg-[#801216] text-white shadow-sm flex items-center gap-2 cursor-pointer transition-all active:scale-[0.99] whitespace-nowrap"
          >
            <Save size={15} />
            <span>Simpan Semua Pengaturan</span>
          </button>
        }
      />

      {saved && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2.5 shadow-sm animate-in fade-in">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>Seluruh preferensi keamanan dan konfigurasi parameter sistem berhasil diperbarui!</span>
        </div>
      )}

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex border-b border-stone-200 gap-1 overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('keamanan')}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'keamanan'
              ? 'bg-white border-t-2 border-[#96171B] text-[#96171B] shadow-2xs'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <Shield size={14} />
          <span>Pusat Keamanan & Kredensial</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cloud_database')}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'cloud_database'
              ? 'bg-white border-t-2 border-[#96171B] text-[#96171B] shadow-2xs'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <Database size={14} />
          <span>Cloud Supabase & Google Sheets</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('parameter')}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'parameter'
              ? 'bg-white border-t-2 border-[#96171B] text-[#96171B] shadow-2xs'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <Sliders size={14} />
          <span>Parameter SOP & Penandatangan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit_log')}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'audit_log'
              ? 'bg-white border-t-2 border-[#96171B] text-[#96171B] shadow-2xs'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <FileText size={14} />
          <span>Audit Log Keamanan</span>
        </button>
      </div>

      {/* TAB 1: PUSAT KEAMANAN & KREDENSIAL */}
      {activeTab === 'keamanan' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Card A: Ganti Kata Sandi Akun */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                <Key size={18} className="text-[#96171B]" />
                <span>Ganti Kata Sandi Akun Anda</span>
              </div>
              <span className="text-[11px] font-semibold text-stone-500">
                Akun aktif: <b>{currentUser?.email}</b> ({currentUser?.role})
              </span>
            </div>

            {passStatus && (
              <div
                className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in ${
                  passStatus.type === 'success'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border border-red-200 text-red-800'
                }`}
              >
                {passStatus.type === 'success' ? (
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle size={16} className="text-red-600 shrink-0" />
                )}
                <span>{passStatus.msg}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3.5 max-w-lg">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-stone-700">
                  Kata Sandi Saat Ini *
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPass}
                    onChange={(e) => setCurrentPass(e.target.value)}
                    placeholder="Masukkan sandi lama"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B] focus:outline-none text-xs font-medium text-stone-900 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    Kata Sandi Baru *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="Min. 6 karakter"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B] focus:outline-none text-xs font-medium text-stone-900 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                    >
                      {showNewPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    Konfirmasi Sandi Baru *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Ulangi sandi baru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B] focus:outline-none text-xs font-medium text-stone-900 bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-[0.99]"
              >
                <Key size={14} />
                <span>Perbarui Kata Sandi</span>
              </button>
            </form>
          </div>

          {/* Card B: Inactivity Auto-Lock & Session Guard */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-4">
              <div className="flex items-center gap-2 text-stone-900 font-bold text-sm border-b border-slate-100 pb-3">
                <Clock size={18} className="text-amber-600" />
                <span>Auto-Lock Sesi (Inactivity Timeout)</span>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                Jika laptop atau perangkat Anda ditinggalkan di area outlet tanpa aktivitas, layar sistem akan terkunci secara otomatis demi melindungi kerahasiaan data operasional.
              </p>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-stone-700">
                  Kunci Layar Otomatis Setelah:
                </label>
                <ModernOptionSelector
                  value={String(settings.inactivity_timeout_minutes ?? 15)}
                  onChange={(val) => setSettings({ ...settings, inactivity_timeout_minutes: Number(val) || 15 })}
                  options={[
                    { value: '5', label: '5 Menit' },
                    { value: '10', label: '10 Menit' },
                    { value: '15', label: '15 Menit (Standar)' },
                    { value: '30', label: '30 Menit' },
                    { value: '0', label: 'Nonaktif' },
                  ]}
                  inlineChips
                  size="sm"
                />
                <p className="text-[11px] text-stone-400">
                  Untuk membuka kembali layar yang terkunci, Anda cukup memasukkan kata sandi akun Anda tanpa kehilangan posisi tab aktif.
                </p>
              </div>
            </div>

            {/* Card C: PIN Keamanan Supervisor (2FA untuk Aksi Kritis) */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                  <ShieldCheck size={18} className="text-emerald-700" />
                  <span>PIN Otoritas Supervisor (6 Digit)</span>
                </div>
                {pinSaved && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    PIN Tersimpan!
                  </span>
                )}
              </div>

              {pinError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {pinError}
                </div>
              )}

              <p className="text-xs text-stone-600 leading-relaxed">
                PIN 6-digit digunakan sebagai lapis otorisasi kedua (2FA) ketika staf melakukan aksi berisiko tinggi seperti penghapusan outlet, reset nilai kru, atau perombakan hak akses peran.
              </p>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-stone-700">
                    PIN Keamanan 6 Digit Saat Ini:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      maxLength={6}
                      value={pinValue}
                      onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-36 px-3.5 py-2 rounded-xl border border-stone-200 focus:border-[#96171B] focus:outline-none text-center font-mono text-sm tracking-widest font-black text-stone-900 bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleSavePin}
                      className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                    >
                      Simpan PIN
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-stone-700 font-medium cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={settings.enforce_pin_on_critical_actions ?? true}
                    onChange={(e) => setSettings({ ...settings, enforce_pin_on_critical_actions: e.target.checked })}
                    className="rounded border-stone-300 text-[#96171B] focus:ring-[#96171B]"
                  />
                  <span>Wajibkan konfirmasi PIN untuk penghapusan data krusial</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CLOUD SUPABASE & GOOGLE SPREADSHEETS */}
      {activeTab === 'cloud_database' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Card 1: Google Sheets Webhook Relay System */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                  <Database size={18} className="text-emerald-700" />
                  <span>Koneksi Google Spreadsheets (Auto-Sync Webhook)</span>
                </div>
                <p className="text-xs text-stone-500 pt-0.5">
                  Setiap penilaian praktik produk onboarding, pembaruan kru, atau batch otomatis diteruskan ke Google Spreadsheet resmi melalui backend server proxy & webhook.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Auto-Sync Aktif
              </span>
            </div>

            {/* Input Webhook URL */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-stone-700">Google Sheets Webhook URL (Apps Script Exec):</span>
                {webhookSaved && (
                  <span className="text-emerald-700 font-bold flex items-center gap-1.5 text-[11px]">
                    <Check size={13} />
                    Tersimpan Terpusat di Server!
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={googleSheetsWebhookUrl}
                  onChange={(e) => setGoogleSheetsWebhookUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="flex-1 bg-white border border-stone-300 rounded-xl px-3.5 py-2 text-xs font-mono text-stone-900 focus:outline-none focus:border-[#96171B]"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveWebhook}
                    className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
                  >
                    <Save size={13} />
                    <span>Simpan URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTestWebhook}
                    disabled={isTestingWebhook}
                    className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
                  >
                    <RefreshCw size={13} className={isTestingWebhook ? 'animate-spin' : ''} />
                    <span>{isTestingWebhook ? 'Menguji...' : 'Tes Koneksi'}</span>
                  </button>
                </div>
              </div>
              {webhookTestResult && (
                <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  webhookTestResult.toLowerCase().includes('sukses') || webhookTestResult.toLowerCase().includes('selesai') || webhookTestResult.toLowerCase().includes('berhasil')
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border border-amber-200 text-amber-800'
                }`}>
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{webhookTestResult}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBulkSyncSheets}
                    disabled={isBulkSyncingSheets}
                    className="px-3.5 py-2 bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <Zap size={13} className={isBulkSyncingSheets ? 'animate-pulse' : ''} />
                    <span>{isBulkSyncingSheets ? 'Mengirim Semua Tabel...' : 'Sinkron Otomatis Seluruh Data ke Sheets'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(HARA_APPS_SCRIPT_TEMPLATE);
                      setCopiedCodeGs(true);
                      setTimeout(() => setCopiedCodeGs(false), 2500);
                    }}
                    className="px-3 py-2 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {copiedCodeGs ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    <span>{copiedCodeGs ? 'Code.gs Tersalin' : 'Salin Code.gs Otomatis'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([HARA_APPS_SCRIPT_TEMPLATE], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = 'HARA_AutoSync_Code.gs';
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      URL.revokeObjectURL(url);
                    }}
                    className="px-3 py-2 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download size={13} />
                    <span>Unduh Code.gs</span>
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-stone-500 leading-relaxed">
                *URL tersimpan terpusat di backend & Supabase agar seluruh perangkat trainer langsung terhubung ke Google Sheets multi-tab + Dashboard Analitik otomatis.
              </p>
            </div>
          </div>

          {/* Card 2: Cloud Supabase Database Status */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                  <Cloud size={18} className="text-[#96171B]" />
                  <span>Database Cloud Supabase (PostgreSQL)</span>
                </div>
                <p className="text-xs text-stone-500 pt-0.5">
                  Arsitektur database relasional PostgreSQL untuk penyimpanan terpusat dan anti-reset.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Terhubung
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200 font-mono text-[11px]">
              <div>
                <span className="text-slate-400 block text-[10px]">DATABASE ENGINE:</span>
                <span className="text-slate-900 font-bold">Supabase Cloud (PostgreSQL 15)</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">STRATEGI SINKRONISASI:</span>
                <span className="text-slate-900 font-bold text-emerald-700">Safe Merge by ID (Anti-Reset)</span>
              </div>
            </div>

            {syncStatusMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-bold flex items-center gap-2 text-xs">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                <span>{syncStatusMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-stone-500">
                Selaraskan data lokal perangkat dengan database Cloud Supabase kapan pun diperlukan.
              </span>
              <button
                type="button"
                onClick={handlePushSupabase}
                disabled={isSyncing}
                className="min-h-[42px] px-4 py-2 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all shrink-0"
              >
                <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
                <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang dengan Supabase'}</span>
              </button>
            </div>
          </div>

          {/* Card 3: Audit & Perbaikan Integritas Data (50/30/20 + Pembersihan Batch & Outlet) */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm font-['Outfit']">
                  <Database size={18} className="text-[#96171B]" />
                  <span>Audit &amp; Perbaikan Data Lama (Bobot 50/30/20)</span>
                </div>
                <p className="text-xs text-slate-500 pt-0.5">
                  Menghitung ulang skor praktik lama ke Prosedur 50% / Waktu 30% / Knowledge 20%, menghapus batch kosong/duplikat, dan merapikan nama outlet di lokal serta Supabase.
                </p>
              </div>
            </div>

            {repairMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-start gap-2">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>{repairMessage}</span>
              </div>
            )}

            {repairSummary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">Skor Dihitung Ulang</span>
                  <strong className="font-mono tabular-nums text-slate-900 text-sm">
                    {repairSummary.recalculatedPracticeCount}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Batch Kosong Dihapus</span>
                  <strong className="font-mono tabular-nums text-slate-900 text-sm">
                    {repairSummary.removedEmptyBatchCount}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Duplikat Digabung</span>
                  <strong className="font-mono tabular-nums text-slate-900 text-sm">
                    {repairSummary.mergedDuplicateBatchCount}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Outlet Dirapikan</span>
                  <strong className="font-mono tabular-nums text-slate-900 text-sm">
                    {repairSummary.normalizedOutletRecords}
                  </strong>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                Aman dijalankan berulang (idempoten) tanpa menghapus batch aktif maupun data peserta sah.
              </span>
              <button
                type="button"
                onClick={handleRunDataRepair}
                disabled={isRepairingData}
                className="min-h-[42px] px-4 py-2 bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-50 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
              >
                <RefreshCw size={14} className={isRepairingData ? 'animate-spin' : ''} />
                <span>{isRepairingData ? 'Memperbaiki Data...' : 'Jalankan Audit & Perbaikan Data'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PARAMETER SOP & ORGANISASI */}
      {activeTab === 'parameter' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Card 1: Branding & Certificate Legal Metadata */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-4">
              <div className="flex items-center gap-2.5 text-[#96171B] font-bold text-sm border-b border-slate-100 pb-3">
                <Building size={18} />
                <span>Entitas Organisasi & Penandatangan</span>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Nama Organisasi / Brand F&B *</label>
                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B] focus:outline-none text-xs font-medium text-slate-900 bg-white"
                    value={settings.nama_perusahaan}
                    onChange={(e) => setSettings({ ...settings, nama_perusahaan: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">
                    Nama & Jabatan Lead Trainer (Penandatangan Sertifikat) *
                  </label>
                  <input
                    type="text"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B] focus:outline-none text-xs font-medium text-slate-900 bg-white"
                    value={settings.lead_trainer}
                    onChange={(e) => setSettings({ ...settings, lead_trainer: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Notification & Alerting Engine */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-4">
              <div className="flex items-center gap-2.5 text-amber-700 font-bold text-sm border-b border-slate-100 pb-3">
                <Bell size={18} />
                <span>Notifikasi & Alert Eskalasi</span>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">
                    Email Penerima Notifikasi Eskalasi & Alert *
                  </label>
                  <input
                    type="email"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-1 focus:ring-[#96171B] focus:outline-none text-xs font-medium text-slate-900 bg-white"
                    value={settings.email_penerima}
                    onChange={(e) => setSettings({ ...settings, email_penerima: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">
                    Kirim Alert Cepat untuk Temuan Prioritas Tinggi?
                  </label>
                  <ModernOptionSelector
                    value={settings.notif_prioritas_tinggi}
                    onChange={(val) => setSettings({ ...settings, notif_prioritas_tinggi: (val as any) || 'Ya' })}
                    options={[
                      { value: 'Ya', label: 'Ya (Aktifkan Alert Merah & Push)' },
                      { value: 'Tidak', label: 'Tidak (Hanya Tampil di Log)' },
                    ]}
                    inlineChips
                    size="sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Recurring Issue Gap Engine */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-4">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
              <AlertTriangle className="text-amber-600" size={18} />
              <span>Parameter Deteksi Pola Masalah Berulang (Recurring Gap Engine)</span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Sistem secara otomatis akan memicu badge peringatan <span className="font-bold text-slate-700">"Pola Berulang / Recurring Gap"</span> jika kesalahan operasional yang sama terdeteksi melampaui ambang batas:
            </p>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
                <label className="font-bold text-slate-800">
                  Ambang Batas Frekuensi Kejadian
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:outline-none text-xs font-bold text-slate-900 bg-white"
                  value={settings.ambang_pola_berulang}
                  onChange={(e) =>
                    setSettings({ ...settings, ambang_pola_berulang: Number(e.target.value) || 3 })
                  }
                />
                <p className="text-[11px] text-slate-500">
                  Minimal {settings.ambang_pola_berulang} kali temuan SOP yang sama sebelum dinyatakan pola kritis.
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
                <label className="font-bold text-slate-800">
                  Jendela Waktu Analisis Data (Hari)
                </label>
                <input
                  type="number"
                  min={7}
                  max={90}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:outline-none text-xs font-bold text-slate-900 bg-white"
                  value={settings.hari_pola_berulang}
                  onChange={(e) =>
                    setSettings({ ...settings, hari_pola_berulang: Number(e.target.value) || 30 })
                  }
                />
                <p className="text-[11px] text-slate-500">
                  Memindai riwayat audit lapangan dalam {settings.hari_pola_berulang} hari terakhir.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOG KEAMANAN */}
      {activeTab === 'audit_log' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
              <FileText size={18} className="text-[#96171B]" />
              <span>Audit Trail Keamanan & Autentikasi Sistem</span>
            </div>
            <span className="text-xs text-stone-500">
              Total {auditLogs.length} Catatan Aktivitas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 font-semibold">
                  <th className="py-2.5 px-3">Waktu</th>
                  <th className="py-2.5 px-3">User / Inisiator</th>
                  <th className="py-2.5 px-3">Aksi</th>
                  <th className="py-2.5 px-3">Modul</th>
                  <th className="py-2.5 px-3">Detail Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {auditLogs.slice(0, 25).map((log) => {
                  const isSecurity = log.tabel === 'Keamanan' || log.tabel === 'Autentikasi';
                  return (
                    <tr key={log.id} className={isSecurity ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-stone-50/70'}>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-stone-500 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-stone-800 whitespace-nowrap">
                        {log.user_nama}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.aksi === 'TAMBAH'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.aksi === 'HAPUS'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {log.aksi}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-stone-600">
                        {log.tabel}
                      </td>
                      <td className="py-2.5 px-3 text-stone-700">
                        {log.detail}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
