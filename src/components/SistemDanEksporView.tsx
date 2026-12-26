import React, { useState, useEffect, useMemo } from 'react';
import {
  Settings, Download, Upload, RefreshCw, Database,
  FileSpreadsheet, FileText, CheckCircle2, AlertTriangle,
  ShieldCheck, HardDrive, Trash2, Copy, Check,
  Sliders, Shield, Mail, Building2, User, Award,
  CheckCheck, Search, Flame, Clock, CheckSquare,
  Terminal, Users, Timer, RotateCcw, Save, Activity,
  ArrowRight, UserCheck, MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { db } from '../lib/storage';
import { authFetch } from '../lib/authSession';
import {
  getSupabaseConfig,
  getSupabaseStatus,
  testSupabaseConnection,
  pullAllFromSupabase,
  pushAllLocalDataToSupabase,
  saveSupabaseCredentials,
  removeSupabaseCredentials,
  subscribeSupabaseStatus,
  syncRecordToSupabase,
  SUPABASE_SQL_SCHEMA_SCRIPT,
  SupabaseStatus,
} from '../lib/supabase';
import {
  HARA_APPS_SCRIPT_TEMPLATE,
  getSavedGoogleSheetWebhook,
  saveGoogleSheetWebhook,
  syncAllDataToGoogleSheets,
} from '../lib/googleSheetSync';
import { runAutoProvisionBackend, collectLocalManagedTables } from '../lib/serverSync';
import { getRolePermission, SettingsTabId } from '../lib/rbac';
import {
  auditDataIntegrity,
  runDataIntegrityRepair,
  getLastDataRepairSummary,
  DataIntegrityReport,
  DataRepairSummary,
} from '../lib/dataIntegrityRepair';
import { HARA_ONBOARDING_PRODUCTS_MASTER, OnboardingProductItem } from '../data/haraOnboardingProducts';
import { auditSopCatalogAlignment } from '../lib/sopProductCatalog';
import {
  SystemSettings, LogAktivitas, Outlet, TNA, CoachingLog, AppUser, BankSOP
} from '../types';
import { PageHeaderBanner } from './PageHeaderBanner';
import { HaraSelect } from './ui/HaraSelect';
import { ConfirmModal } from './ui/ConfirmModal';

export type SistemSubTab =
  | SettingsTabId
  | 'accounts'
  | 'export'
  | 'backup'
  | 'supabase'
  | 'settings'
  | 'diagnostics'
  | 'logs';

interface SistemDanEksporViewProps {
  initialSubTab?: SistemSubTab;
  onNavigateToTab?: (tab: string) => void;
  currentUser?: AppUser;
  onUserChanged?: () => void;
}

function mapLegacySubTab(tab: string | undefined, allowed: SettingsTabId[]): SettingsTabId {
  const mapped: SettingsTabId =
    tab === 'profil' || tab === 'standar' || tab === 'bobot' || tab === 'cloud' || tab === 'ekspor' || tab === 'integritas'
      ? tab
      : tab === 'supabase'
      ? 'cloud'
      : tab === 'export' || tab === 'backup'
      ? 'ekspor'
      : tab === 'diagnostics' || tab === 'logs'
      ? 'integritas'
      : tab === 'settings'
      ? 'bobot'
      : 'profil';

  if (allowed.includes(mapped)) return mapped;
  return allowed[0] || 'profil';
}

export const SistemDanEksporView: React.FC<SistemDanEksporViewProps> = ({
  initialSubTab = 'profil',
  onNavigateToTab,
  currentUser,
}) => {
  const activeUser = currentUser || db.getCurrentUser();
  const rolePerm = getRolePermission(activeUser?.role);
  const allowedTabs = rolePerm.allowedSettingsTabs;

  const [activeTab, setActiveTab] = useState<SettingsTabId>(() =>
    mapLegacySubTab(initialSubTab, allowedTabs)
  );

  // Sync active tab when user role changes
  useEffect(() => {
    if (!allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0] || 'profil');
    }
  }, [activeUser?.role, allowedTabs, activeTab]);

  // Modal & Confirm States
  const [confirmRestoreModal, setConfirmRestoreModal] = useState(false);
  const [confirmClearLogsModal, setConfirmClearLogsModal] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState('');

  // Admin Re-Auth Modal State (for Bobot/KKM & Full Backup JSON)
  const [reauthPending, setReauthPending] = useState<'UPDATE_STANDARDS' | 'BACKUP_EXPORT' | null>(null);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthError, setReauthError] = useState<string | null>(null);
  const [reauthLoading, setReauthLoading] = useState(false);

  // System Settings State
  const [settings, setSettings] = useState<SystemSettings>({
    email_penerima: 'management@harachicken.com',
    notif_prioritas_tinggi: 'Ya',
    ambang_pola_berulang: 3,
    hari_pola_berulang: 30,
    nama_perusahaan: 'Hara TROS — HARA Chicken',
    lead_trainer: 'Haikal Abi',
    jabatan_lead_trainer: 'Trainer Operasional Cabang',
    nik_trainer: 'HC-TRN-2024-001',
    alamat_kantor: 'Kantor Lempongsari, Sleman, Yogyakarta',
    telepon_kantor: '+62 812-3456-7890',
    bobot_teori: 20,
    bobot_praktik: 50,
    bobot_lisan: 30,
    passing_grade_lulus: 70,
    passing_grade_mahir: 85,
    inactivity_timeout_minutes: 15,
  });

  const [savedToast, setSavedToast] = useState<string | null>(null);

  // SOP Product Target Standards (for Admin, Trainer, RnD)
  const [customProducts, setCustomProducts] = useState<OnboardingProductItem[]>(() =>
    db.getTable<OnboardingProductItem>('bank_sop_products') || []
  );
  const [sopSearch, setSopSearch] = useState('');
  const [sopDayFilter, setSopDayFilter] = useState<'ALL' | 'Day 1' | 'Day 2'>('ALL');
  const [sopStationFilter, setSopStationFilter] = useState<'ALL' | 'Station 1' | 'Station 2'>('ALL');
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    stdDetik: number;
    persiapanDetik: number;
    prosesMasakDetik: number;
    finishingPlatingDetik: number;
    targetSuhuMinyak: number;
    targetGramatur: number;
  }>({
    stdDetik: 300,
    persiapanDetik: 60,
    prosesMasakDetik: 180,
    finishingPlatingDetik: 60,
    targetSuhuMinyak: 170,
    targetGramatur: 100,
  });

  // Diagnostics, Data Integrity & Logs
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [integrityReport, setIntegrityReport] = useState<DataIntegrityReport | null>(null);
  const [lastRepairSummary, setLastRepairSummary] = useState<DataRepairSummary | null>(() =>
    getLastDataRepairSummary()
  );
  const [isRepairingIntegrity, setIsRepairingIntegrity] = useState(false);
  const [logs, setLogs] = useState<LogAktivitas[]>([]);
  const [logSearch, setLogSearch] = useState('');
  const [logActionFilter, setLogActionFilter] = useState<'ALL' | 'TAMBAH' | 'UBAH' | 'HAPUS'>('ALL');

  // Backup & Restore State
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoreContent, setRestoreContent] = useState<string>('');
  const [restorePreview, setRestorePreview] = useState<any>(null);
  const [restoreMode, setRestoreMode] = useState<'overwrite' | 'merge'>('overwrite');

  // WhatsApp Blast State
  const isOutletLocked = !rolePerm.canSwitchGlobalOutlet && Boolean(activeUser?.kode_outlet);
  const [waSelectedOutlet, setWaSelectedOutlet] = useState<string>(() =>
    isOutletLocked ? activeUser?.kode_outlet || 'ALL' : 'ALL'
  );
  const [waCopied, setWaCopied] = useState(false);

  // Supabase State & Actions
  const [sbUrl, setSbUrl] = useState(() => getSupabaseConfig().url);
  const [sbAnonKey, setSbAnonKey] = useState(() => getSupabaseConfig().anonKey);
  const [sbStatus, setSbStatus] = useState<SupabaseStatus>(() => getSupabaseStatus());
  const [sbLoading, setSbLoading] = useState(false);
  const [sbMessage, setSbMessage] = useState<{ success: boolean; text: string } | null>(null);
  const [sbCopiedSql, setSbCopiedSql] = useState(false);
  const [sbShowSql, setSbShowSql] = useState(false);

  // Google Sheets Automation State
  const [copiedCodeGs, setCopiedCodeGs] = useState(false);
  const [showFullCodeGs, setShowFullCodeGs] = useState(false);
  const [isBulkSyncingSheets, setIsBulkSyncingSheets] = useState(false);
  const [sheetsSyncResult, setSheetsSyncResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isProvisioningBackend, setIsProvisioningBackend] = useState(false);
  const [provisionTableResults, setProvisionTableResults] = useState<
    Record<string, { count: number; cloudSynced: boolean }> | null
  >(null);

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 3500);
  };

  const loadData = () => {
    const s = db.getTable<SystemSettings>('settings')[0];
    if (s) {
      setSettings((prev) => ({
        ...prev,
        ...s,
        bobot_teori: s.bobot_teori ?? 20,
        bobot_praktik: s.bobot_praktik ?? 50,
        bobot_lisan: s.bobot_lisan ?? 30,
        passing_grade_lulus: s.passing_grade_lulus ?? 70,
        passing_grade_mahir: s.passing_grade_mahir ?? 85,
        jabatan_lead_trainer: s.jabatan_lead_trainer ?? 'Trainer Operasional Cabang',
      }));
    }
    setCustomProducts(db.getTable<OnboardingProductItem>('bank_sop_products') || []);
    setLogs(db.getLogs());
    setDiagnostics(db.getStorageDiagnostics());
    setIntegrityReport(auditDataIntegrity());
    setLastRepairSummary(getLastDataRepairSummary());
  };

  const handleRunIntegrityRepair = async () => {
    setIsRepairingIntegrity(true);
    try {
      const summary = await runDataIntegrityRepair({ force: true, pushToCloud: true });
      setLastRepairSummary(summary);
      loadData();
      const totalFixed =
        summary.normalizedKruOutletCount +
        summary.backfilledKruIdCount +
        summary.recoveredBatchIdCount +
        summary.removedDuplicatePracticeCount +
        summary.recalculatedPracticeCount +
        summary.removedEmptyBatchCount +
        summary.mergedDuplicateBatchCount;
      if (totalFixed > 0) {
        showToast(
          `Perbaikan selesai: ${summary.normalizedKruOutletCount} outlet kru dibakukan, ${summary.backfilledKruIdCount} kru_id ditautkan, ${summary.removedDuplicatePracticeCount} duplikat dibersihkan.`
        );
      } else {
        showToast('Seluruh data sudah konsisten — tidak ada anomali yang perlu diperbaiki.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal menjalankan perbaikan integritas data.');
    } finally {
      setIsRepairingIntegrity(false);
    }
  };

  useEffect(() => {
    loadData();
    if (!settings.google_sheets_webhook_url) {
      const savedHook = getSavedGoogleSheetWebhook();
      if (savedHook) {
        setSettings((prev) => ({ ...prev, google_sheets_webhook_url: savedHook }));
      }
    }
    const unsubDb = db.subscribe('*', loadData);
    const unsubSb = subscribeSupabaseStatus((newStatus) => {
      setSbStatus(newStatus);
      const cfg = getSupabaseConfig();
      setSbUrl(cfg.url);
      setSbAnonKey(cfg.anonKey);
    });
    return () => {
      unsubDb();
      unsubSb();
    };
  }, []);

  // Merged SOP Products
  const mergedSopProducts = useMemo(() => {
    const customMap: Record<string, OnboardingProductItem> = {};
    customProducts.forEach((cp) => {
      customMap[cp.id] = cp;
    });
    return HARA_ONBOARDING_PRODUCTS_MASTER.map((mp) => {
      const custom = customMap[mp.id];
      return custom ? { ...mp, ...custom, isCustomized: true } : { ...mp, isCustomized: false };
    });
  }, [customProducts]);

  const filteredSopProducts = useMemo(() => {
    const q = sopSearch.trim().toLowerCase();
    return mergedSopProducts.filter((p) => {
      if (sopDayFilter !== 'ALL' && p.day !== sopDayFilter) return false;
      if (sopStationFilter !== 'ALL' && p.station !== sopStationFilter) return false;
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.kode.toLowerCase().includes(q) ||
        p.divisi.toLowerCase().includes(q)
      );
    });
  }, [mergedSopProducts, sopSearch, sopDayFilter, sopStationFilter]);

  const startEditSopProduct = (prod: OnboardingProductItem) => {
    setEditingProdId(prod.id);
    setEditDraft({
      stdDetik: prod.stdDetik,
      persiapanDetik: prod.tahapanWaktu?.persiapanDetik ?? Math.round(prod.stdDetik * 0.2),
      prosesMasakDetik: prod.tahapanWaktu?.prosesMasakDetik ?? Math.round(prod.stdDetik * 0.65),
      finishingPlatingDetik: prod.tahapanWaktu?.finishingPlatingDetik ?? Math.round(prod.stdDetik * 0.15),
      targetSuhuMinyak: prod.targetSuhuMinyak ?? 170,
      targetGramatur: prod.targetGramatur ?? 100,
    });
  };

  const handleSaveSopProduct = (baseProd: OnboardingProductItem) => {
    const sumStages =
      Number(editDraft.persiapanDetik) +
      Number(editDraft.prosesMasakDetik) +
      Number(editDraft.finishingPlatingDetik);
    const finalTotal = Math.max(30, Number(editDraft.stdDetik) || sumStages);

    const updatedItem: OnboardingProductItem = {
      ...baseProd,
      stdDetik: finalTotal,
      targetWaktuMenit: Number((finalTotal / 60).toFixed(1)),
      targetSuhuMinyak: baseProd.requiresOilTemp ? Number(editDraft.targetSuhuMinyak) : baseProd.targetSuhuMinyak,
      targetGramatur: baseProd.requiresGramatur ? Number(editDraft.targetGramatur) : baseProd.targetGramatur,
      tahapanWaktu: {
        persiapanDetik: Number(editDraft.persiapanDetik),
        prosesMasakDetik: Number(editDraft.prosesMasakDetik),
        finishingPlatingDetik: Number(editDraft.finishingPlatingDetik),
        persiapanMenit: Number((Number(editDraft.persiapanDetik) / 60).toFixed(1)),
        prosesMasakMenit: Number((Number(editDraft.prosesMasakDetik) / 60).toFixed(1)),
        finishingPlatingMenit: Number((Number(editDraft.finishingPlatingDetik) / 60).toFixed(1)),
        keterangan: `Target ${Math.round(finalTotal / 60)} mnt (${finalTotal} dtk) — diubah oleh ${activeUser?.nama || 'Tim'}`,
      },
    };

    const existingIdx = customProducts.findIndex((p) => p.id === baseProd.id);
    const updatedList =
      existingIdx >= 0
        ? customProducts.map((p, idx) => (idx === existingIdx ? updatedItem : p))
        : [...customProducts, updatedItem];

    setCustomProducts(updatedList);
    db.setTable('bank_sop_products', updatedList);
    syncRecordToSupabase('bank_sop_products', updatedItem).catch(() => {});
    db.addLog(
      'UBAH',
      'Standar SOP',
      `Target waktu SOP "${baseProd.nama}" diperbarui menjadi ${finalTotal} detik (${(finalTotal / 60).toFixed(1)} menit).`
    );
    setEditingProdId(null);
    showToast(`Standar SOP "${baseProd.nama}" disimpan & langsung berlaku di Penilaian Praktik!`);
  };

  const handleResetSopProduct = (prodId: string, prodNama: string) => {
    const updatedList = customProducts.filter((p) => p.id !== prodId);
    setCustomProducts(updatedList);
    db.setTable('bank_sop_products', updatedList);
    db.addLog('UBAH', 'Standar SOP', `Target waktu SOP "${prodNama}" dikembalikan ke standar baku HARA.`);
    setEditingProdId(null);
    showToast(`"${prodNama}" dikembalikan ke standar baku HARA.`);
  };

  const executeSaveSettings = () => {
    const list = db.getTable<SystemSettings>('settings');
    if (list.length) {
      db.updateRow('settings', (list[0] as any).id || 'settings-1', settings);
    } else {
      db.insertRow('settings', settings);
    }
    void authFetch('/api/audit/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'UPDATE_STANDARDS',
        target_label: 'Bobot & KKM Nasional',
        metadata: {
          bobot_praktik: settings.bobot_praktik,
          bobot_lisan: settings.bobot_lisan,
          bobot_teori: settings.bobot_teori,
          passing_grade_lulus: settings.passing_grade_lulus,
          passing_grade_mahir: settings.passing_grade_mahir,
        },
      }),
    }).catch(() => {});
    confetti({ particleCount: 35, spread: 55, origin: { y: 0.8 } });
    showToast('Konfigurasi bobot evaluasi & KKM nasional berhasil disimpan dan dicatat di Audit Log!');
  };

  // Save System Settings (Bobot & Metadata) — wajib konfirmasi ulang sandi Admin
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const totalBobot =
      (settings.bobot_teori || 0) + (settings.bobot_praktik || 0) + (settings.bobot_lisan || 0);

    if (totalBobot !== 100) {
      showToast(`Total bobot asesmen harus tepat 100%! Saat ini: ${totalBobot}%`);
      return;
    }

    setReauthPassword('');
    setReauthError(null);
    setReauthPending('UPDATE_STANDARDS');
  };

  // Supabase handlers
  const handleTestSupabase = async () => {
    setSbLoading(true);
    setSbMessage(null);
    try {
      const res = await testSupabaseConnection(sbUrl.trim(), sbAnonKey.trim());
      setSbMessage({ success: res.success, text: res.message });
      if (res.success) showToast('Koneksi Supabase aktif & stabil!');
    } catch (err: any) {
      setSbMessage({ success: false, text: err.message || 'Gagal koneksi' });
    } finally {
      setSbLoading(false);
    }
  };

  const handleSaveSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSbLoading(true);
    setSbMessage(null);
    try {
      const res = await saveSupabaseCredentials(sbUrl.trim(), sbAnonKey.trim());
      setSbMessage({ success: res.success, text: res.message });
      if (res.success) {
        showToast('Kredensial Supabase berhasil disimpan!');
        confetti({ particleCount: 35, spread: 55 });
      }
    } catch (err: any) {
      setSbMessage({ success: false, text: err.message || 'Gagal menyimpan kredensial' });
    } finally {
      setSbLoading(false);
    }
  };

  const handleDisconnectSupabase = () => {
    if (!confirmDisconnect) {
      setConfirmDisconnect(true);
      return;
    }
    removeSupabaseCredentials();
    setConfirmDisconnect(false);
    setSbUrl('');
    setSbAnonKey('');
    setSbMessage({ success: true, text: 'Koneksi Supabase diputus dari sesi browser ini.' });
    showToast('Koneksi Supabase diputus.');
  };

  const handleMigrateToSupabase = async () => {
    setSbLoading(true);
    setSbMessage(null);
    try {
      const pushRes = await pushAllLocalDataToSupabase();
      const provRes = await runAutoProvisionBackend(collectLocalManagedTables()).catch(() => null);
      if (provRes?.tableResults) setProvisionTableResults(provRes.tableResults);
      const ok = pushRes.success || Boolean(provRes?.success);
      const tableCount = Object.keys(pushRes.details || {}).length;
      const summaryMsg = ok
        ? `Migrasi selesai! ${pushRes.totalPushed} baris pada ${tableCount} tabel diunggah ke Supabase.`
        : pushRes.message || 'Gagal mengunggah data lokal ke Supabase.';
      setSbMessage({ success: ok, text: summaryMsg });
      showToast(summaryMsg);
      if (ok) confetti({ particleCount: 40, spread: 60 });
    } catch (err: any) {
      setSbMessage({ success: false, text: err.message || 'Gagal migrasi data.' });
    } finally {
      setSbLoading(false);
    }
  };

  const handlePullFromSupabase = async () => {
    setSbLoading(true);
    setSbMessage(null);
    try {
      const res = await pullAllFromSupabase();
      if (res.success) {
        setSbMessage({ success: true, text: `Berhasil sinkron ${res.totalRecords} rekaman data dari Supabase!` });
        showToast(`Berhasil menarik ${res.totalRecords} data dari Supabase!`);
        loadData();
      } else {
        setSbMessage({ success: false, text: 'Gagal menarik data atau belum ada isi di cloud.' });
      }
    } catch (err: any) {
      setSbMessage({ success: false, text: err.message || 'Gagal sinkron data' });
    } finally {
      setSbLoading(false);
    }
  };

  const handleAutoProvisionBackend = async () => {
    setIsProvisioningBackend(true);
    setSbMessage(null);
    try {
      const res = await runAutoProvisionBackend(collectLocalManagedTables());
      setSbMessage({ success: res.success, text: res.message });
      if (res.tableResults) setProvisionTableResults(res.tableResults);
      showToast(res.message);
    } catch (err: any) {
      setSbMessage({ success: false, text: err?.message || 'Gagal auto-provision backend.' });
    } finally {
      setIsProvisioningBackend(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA_SCRIPT);
      setSbCopiedSql(true);
      setTimeout(() => setSbCopiedSql(false), 2500);
      showToast('Skrip SQL Schema Supabase berhasil disalin!');
    } catch {
      showToast('Gagal menyalin skrip SQL');
    }
  };

  const handleDownloadCodeGs = () => {
    const blob = new Blob([HARA_APPS_SCRIPT_TEMPLATE], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'HARA_AutoSync_Code.gs';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('File HARA_AutoSync_Code.gs berhasil diunduh!');
  };

  const handleBulkSyncGoogleSheets = async () => {
    const url = (settings.google_sheets_webhook_url || getSavedGoogleSheetWebhook()).trim();
    if (!url) {
      showToast('Silakan isi URL Web App Google Apps Script terlebih dahulu.');
      return;
    }
    setIsBulkSyncingSheets(true);
    setSheetsSyncResult(null);
    try {
      saveGoogleSheetWebhook(url);
      await authFetch('/api/db/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleSheetsWebhookUrl: url }),
      }).catch(() => {});
      const res = await syncAllDataToGoogleSheets(collectLocalManagedTables(), url);
      setSheetsSyncResult({ success: res.success, message: res.message });
      showToast(res.message);
    } catch (err: any) {
      setSheetsSyncResult({ success: false, message: err?.message || 'Gagal sinkronisasi ke Google Sheets.' });
    } finally {
      setIsBulkSyncingSheets(false);
    }
  };

  // Export & Backup Helpers
  const filterByScope = <T extends Record<string, any>>(rows: T[]): T[] => {
    if (!isOutletLocked || !activeUser?.kode_outlet) return rows;
    const lock = activeUser.kode_outlet.trim().toLowerCase();
    return rows.filter((r) => {
      const kode = String(r.kode_outlet || r.outlet || '').trim().toLowerCase();
      if (!kode) return true;
      return kode === lock || kode.includes(lock);
    });
  };

  const downloadCSV = (tableName: string, data: any[], filename: string) => {
    const scoped = filterByScope(data);
    if (!scoped.length) {
      showToast(`Tidak ada data pada tabel ${tableName} untuk cakupan akun Anda.`);
      return;
    }
    const headers = Object.keys(scoped[0]);
    const csvRows = [headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(',')];
    for (const row of scoped) {
      const values = headers.map((header) => {
        const val = row[header];
        if (val === null || val === undefined) return '""';
        if (typeof val === 'object') return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    }
    const blob = new Blob(['\uFEFF' + csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`File CSV ${filename} berhasil diunduh!`);
  };

  const executeExportFullJSON = () => {
    const jsonStr = db.exportFullBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BACKUP_HARA_TROS_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    void authFetch('/api/audit/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'BACKUP_EXPORT',
        target_label: 'Cadangan Database Lengkap (JSON)',
      }),
    }).catch(() => {});
    showToast('Cadangan Database Lengkap (JSON) berhasil diekspor dan dicatat di Audit Log!');
  };

  const handleExportFullJSON = () => {
    setReauthPassword('');
    setReauthError(null);
    setReauthPending('BACKUP_EXPORT');
  };

  const handleConfirmReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reauthPending) return;
    if (!reauthPassword.trim()) {
      setReauthError('Masukkan kata sandi Admin untuk melanjutkan.');
      return;
    }
    setReauthLoading(true);
    setReauthError(null);
    try {
      const res = await authFetch('/api/auth/reauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: reauthPassword.trim(), purpose: reauthPending }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setReauthError(data.message || 'Verifikasi sandi Admin gagal.');
        return;
      }
      const action = reauthPending;
      setReauthPending(null);
      setReauthPassword('');
      if (action === 'UPDATE_STANDARDS') {
        executeSaveSettings();
      } else if (action === 'BACKUP_EXPORT') {
        executeExportFullJSON();
      }
    } catch {
      setReauthError('Gagal menghubungi server untuk verifikasi ulang Admin.');
    } finally {
      setReauthLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreFile(file);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      setRestoreContent(content);
      try {
        const parsed = JSON.parse(content);
        const data = parsed.data || parsed;
        const counts: Record<string, number> = {};
        for (const k in data) {
          if (Array.isArray(data[k])) counts[k] = data[k].length;
        }
        setRestorePreview({
          version: parsed.version || '2.0',
          exported_at: parsed.exported_at || 'Tidak tercatat',
          counts,
        });
      } catch {
        showToast('File bukan JSON cadangan Hara TROS yang valid.');
        setRestoreFile(null);
        setRestorePreview(null);
      }
    };
    reader.readAsText(file);
  };

  const confirmExecuteRestore = () => {
    setConfirmRestoreModal(false);
    if (!restoreContent) return;
    const res = db.restoreBackupJSON(restoreContent, restoreMode);
    if (res.success) {
      showToast(res.message);
      setRestoreFile(null);
      setRestorePreview(null);
      setRestoreContent('');
      loadData();
    } else {
      showToast(res.message);
    }
  };

  const handleExecuteReset = () => {
    if (resetConfirmInput !== 'RESET-HARA-2026') {
      showToast('Teks konfirmasi keamanan salah!');
      return;
    }
    db.resetToInitialSeed();
    setShowResetModal(false);
    setResetConfirmInput('');
    showToast('Database berhasil di-reset kembali ke data awal!');
    loadData();
  };

  const confirmClearLogs = () => {
    setConfirmClearLogsModal(false);
    db.clearActivityLogs();
    showToast('Seluruh riwayat log aktivitas telah dibersihkan.');
    loadData();
  };

  const outlets = db.getTable<Outlet>('outlets');

  // WhatsApp Summary Builder
  const waBlastMessage = useMemo(() => {
    const targetOutlet = isOutletLocked ? activeUser?.kode_outlet || 'ALL' : waSelectedOutlet;
    const filteredOutlets =
      targetOutlet === 'ALL' ? outlets : outlets.filter((o) => o.kode_outlet === targetOutlet || o.nama_outlet === targetOutlet);
    const summaries = db.getCrewCompetencySummaries();
    const relevantSummaries =
      targetOutlet === 'ALL'
        ? summaries
        : summaries.filter((s) => s.kode_outlet === targetOutlet || s.kode_outlet === filteredOutlets[0]?.kode_outlet);

    const lulusCount = relevantSummaries.filter((s) => s.statusKelulusan === 'LULUS').length;
    const totalKru = relevantSummaries.length;
    const avgScore =
      totalKru > 0
        ? Math.round(relevantSummaries.reduce((a, b) => a + (b.skorAkhir || 0), 0) / totalKru)
        : 0;
    const openTna = db.getTable<TNA>('tna').filter((t) => t.status !== 'Selesai').length;
    const coachingCount = db.getTable<CoachingLog>('coaching_log').length;

    return `*UPDATE STATUS TRAINING & KOMPETENSI KRU*
Brand: HARA CHICKEN INDONESIA
Outlet: ${
      targetOutlet === 'ALL'
        ? 'Seluruh Jaringan Outlet'
        : `${filteredOutlets[0]?.nama_outlet || targetOutlet} (${filteredOutlets[0]?.kode_outlet || targetOutlet})`
    }
Tanggal: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
--------------------------
Total Kru Terdaftar: ${totalKru} Personil
Kru Lulus KKM (>=${settings.passing_grade_lulus || 70}): ${lulusCount} Kru (${totalKru > 0 ? Math.round((lulusCount / totalKru) * 100) : 0}%)
Rata-rata Skor Komposit: ${avgScore} / 100
Gap TNA Aktif: ${openTna} Isu | Sesi Coaching GROW: ${coachingCount}
Standar Bobot TC: Prosedur SOP ${settings.bobot_praktik}% | Waktu SOS ${settings.bobot_lisan}% | Knowledge SOP ${settings.bobot_teori}%
Penanggung Jawab: ${activeUser?.nama || settings.lead_trainer} (${activeUser?.role || 'Trainer'})`;
  }, [waSelectedOutlet, settings, outlets, isOutletLocked, activeUser]);

  const handleCopyWABlast = () => {
    navigator.clipboard.writeText(waBlastMessage);
    setWaCopied(true);
    setTimeout(() => setWaCopied(false), 2500);
    showToast('Ringkasan WhatsApp berhasil disalin!');
  };

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (logActionFilter !== 'ALL' && l.aksi !== logActionFilter) return false;
      if (!q) return true;
      return (
        (l.modul || '').toLowerCase().includes(q) ||
        (l.deskripsi || '').toLowerCase().includes(q) ||
        (l.user_nama || '').toLowerCase().includes(q)
      );
    });
  }, [logs, logSearch, logActionFilter]);

  // Role-Scoped Tabs Definition
  const ALL_TAB_DEFS: Record<
    SettingsTabId,
    { id: SettingsTabId; label: string; icon: any; badge: string; desc: string }
  > = {
    profil: {
      id: 'profil',
      label: 'Profil & Otoritas',
      icon: UserCheck,
      badge: activeUser?.role || 'Akun',
      desc: 'Identitas sesi aktif, cakupan outlet, dan rincian hak akses jobdesk',
    },
    standar: {
      id: 'standar',
      label: 'Standar Target SOP',
      icon: Timer,
      badge: `${mergedSopProducts.length} Produk`,
      desc: 'Atur target waktu detik, suhu minyak & gramatur produk SOP dapur',
    },
    bobot: {
      id: 'bobot',
      label: 'Bobot & Organisasi',
      icon: Sliders,
      badge: `${(settings.bobot_praktik || 0) + (settings.bobot_lisan || 0) + (settings.bobot_teori || 0)}%`,
      desc: 'Bobot 3-pilar evaluasi, KKM kelulusan, dan penandatangan resmi',
    },
    cloud: {
      id: 'cloud',
      label: 'Cloud & Sinkronisasi',
      icon: Database,
      badge: sbStatus === 'connected' ? 'Terhubung' : 'Lokal',
      desc: 'Konfigurasi Supabase Cloud Database & Google Sheets Auto-Sync',
    },
    ekspor: {
      id: 'ekspor',
      label: 'Ekspor & Cadangan',
      icon: FileSpreadsheet,
      badge: isOutletLocked ? 'Cabang' : 'Multi-Format',
      desc: 'Unduh CSV tabel sesuai cakupan, ringkasan WA & backup JSON',
    },
    integritas: {
      id: 'integritas',
      label: 'Diagnostik & Audit',
      icon: HardDrive,
      badge: `${logs.length} Log`,
      desc: 'Kesehatan memori, riwayat audit aktivitas & reset pabrik',
    },
  };

  const VISIBLE_TABS = allowedTabs.map((id) => ALL_TAB_DEFS[id]);

  const totalBobot =
    (settings.bobot_teori || 0) + (settings.bobot_praktik || 0) + (settings.bobot_lisan || 0);

  return (
    <div className="space-y-5">
      {savedToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F172A] text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold border border-slate-700">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      <PageHeaderBanner
        category="Pengaturan Sistem"
        title="Pengaturan Sistem & Standar Penilaian"
        description={`Pengaturan otomatis menyesuaikan wewenang peran ${activeUser?.role || 'Pengguna'}.`}
        icon={<Settings size={20} />}
        rightElement={
          <div className="flex items-center gap-2 flex-wrap">
            {rolePerm.canManageUsers && onNavigateToTab && (
              <button
                type="button"
                onClick={() => onNavigateToTab('users')}
                className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Users size={14} className="text-[#96171B]" />
                <span>Manajemen Akun</span>
                <ArrowRight size={13} className="text-slate-400" />
              </button>
            )}
            {allowedTabs.includes('ekspor') && activeUser?.role === 'Admin' && (
              <button
                type="button"
                onClick={handleExportFullJSON}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#96171B] hover:bg-[#801216] text-white shadow-xs flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap shrink-0"
              >
                <Download size={14} />
                <span>Backup JSON</span>
              </button>
            )}
          </div>
        }
        tabs={VISIBLE_TABS}
        activeTab={activeTab}
        onSelectTab={(id) => {
          setConfirmDisconnect(false);
          setActiveTab(id as SettingsTabId);
        }}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* ================================================================= */}
          {/* TAB 1: PROFIL & OTORITAS JOBDESK (SEMUA 7 ROLE)                   */}
          {/* ================================================================= */}
          {activeTab === 'profil' && (
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-5 shadow-2xs">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black text-xl shrink-0">
                    {(activeUser?.nama || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <span className={`inline-block text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md border ${rolePerm.badgeColor}`}>
                      {activeUser?.role || 'Trainer'}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 truncate mt-1">
                      {activeUser?.nama || 'Pengguna Aktif'}
                    </h3>
                    <p className="text-xs text-slate-500 truncate flex items-center gap-1">
                      <Mail size={12} className="text-slate-400 shrink-0" />
                      <span>{activeUser?.email || '-'}</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Building2 size={13} className="text-slate-400" />
                      Unit / Outlet Terdaftar
                    </span>
                    <span className="font-bold text-slate-900">
                      {activeUser?.kode_outlet || 'Kantor Lempongsari'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Shield size={13} className="text-slate-400" />
                      Cakupan Data Outlet
                    </span>
                    <span className="font-bold text-slate-900">
                      {rolePerm.canSwitchGlobalOutlet ? 'Lintas Seluruh Cabang' : 'Terkunci Cabang Sendiri'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-600" />
                      Jabatan Otoritas
                    </span>
                    <span className="font-bold text-slate-900">{rolePerm.label}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                  <div className="font-semibold text-slate-900 mb-1">Ringkasan Wewenang</div>
                  {rolePerm.jobdeskSummary}
                </div>
              </div>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4 shadow-2xs">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Hak Akses Operasional untuk Peran {activeUser?.role}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Otoritas pengisian formulir, verifikasi, dan pengaturan standar diatur otomatis sesuai struktur organisasi HARA Chicken.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    {
                      label: 'Penilaian Praktik TC (Multi-Timer)',
                      allowed: rolePerm.canFillPracticeTC,
                      note: 'Input & stopwatch praktik dapur Training Center',
                    },
                    {
                      label: 'Uji Lisan SOP v2 (38 Topik)',
                      allowed: rolePerm.canFillUjiLisanV2,
                      note: 'Pengisian & cetak hasil Uji Lisan Revisi v2',
                    },
                    {
                      label: 'Formulir Praktik OJT v2 (97 Item)',
                      allowed: rolePerm.canFillPraktikOjtV2,
                      note: 'Diisi oleh Kepala Outlet / Area Supervisor / Admin',
                    },
                    {
                      label: 'Verifikasi Praktik OJT v2',
                      allowed: rolePerm.canVerifyPraktikOjtV2,
                      note: 'Validasi silang oleh Lead Trainer / Admin',
                    },
                    {
                      label: 'Ubah Target Waktu & Standar SOP',
                      allowed: rolePerm.canEditSopTargets,
                      note: 'Penyesuaian target detik, suhu & gramatur (RnD/Trainer/Admin)',
                    },
                    {
                      label: 'Manajemen Akun & Reset Sandi',
                      allowed: rolePerm.canManageUsers,
                      note: 'Tambah, nonaktifkan, atau ubah peran pengguna',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                        item.allowed
                          ? 'bg-emerald-50/40 border-emerald-200/80'
                          : 'bg-slate-50/70 border-slate-200/80'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          item.allowed
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200/80 text-slate-400'
                        }`}
                      >
                        <Check size={14} strokeWidth={2.5} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900">{item.label}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.note}</div>
                        <div
                          className={`text-[10px] font-bold uppercase mt-1.5 ${
                            item.allowed ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {item.allowed ? 'Diizinkan' : 'Hanya Lihat / Tidak Tersedia'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 2: STANDAR TARGET PRODUK SOP (ADMIN, TRAINER, RND)            */}
          {/* ================================================================= */}
          {activeTab === 'standar' && rolePerm.canEditSopTargets && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Timer size={16} className="text-[#96171B]" />
                    <span>Standar Target Waktu, Suhu & Gramatur Produk SOP</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Perubahan standar di sini langsung tersinkron ke stopwatch & batas waktu di halaman Penilaian Praktik TC.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px] flex-1 sm:flex-none">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={sopSearch}
                      onChange={(e) => setSopSearch(e.target.value)}
                      placeholder="Cari produk atau kode SOP..."
                      className="w-full pl-9 pr-3 py-2 text-base sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#96171B]"
                    />
                  </div>
                  <div className="w-32">
                    <HaraSelect
                      value={sopDayFilter}
                      onChange={(v) => setSopDayFilter((v as any) || 'ALL')}
                      options={[
                        { value: 'ALL', label: 'Semua Hari' },
                        { value: 'Day 1', label: 'Day 1' },
                        { value: 'Day 2', label: 'Day 2' },
                      ]}
                      size="sm"
                    />
                  </div>
                  <div className="w-36">
                    <HaraSelect
                      value={sopStationFilter}
                      onChange={(v) => setSopStationFilter((v as any) || 'ALL')}
                      options={[
                        { value: 'ALL', label: 'Semua Station' },
                        { value: 'Station 1', label: 'Station 1' },
                        { value: 'Station 2', label: 'Station 2' },
                      ]}
                      size="sm"
                    />
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {filteredSopProducts.map((prod) => {
                  const isEditing = editingProdId === prod.id;
                  return (
                    <div key={prod.id} className="py-3.5 flex flex-col gap-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                              {prod.kode}
                            </span>
                            <span className="text-xs font-bold text-slate-900">{prod.nama}</span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600">
                              {prod.day} • {prod.station}
                            </span>
                            {(prod as any).isCustomized && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                                Disesuaikan
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-3 flex-wrap tabular-nums">
                            <span>
                              Target Total: <strong className="text-slate-800">{prod.stdDetik} dtk</strong> ({(prod.stdDetik / 60).toFixed(1)} mnt)
                            </span>
                            {prod.requiresOilTemp && (
                              <span>
                                Suhu Minyak: <strong className="text-slate-800">{prod.targetSuhuMinyak || 170}°C</strong>
                              </span>
                            )}
                            {prod.requiresGramatur && (
                              <span>
                                Gramatur: <strong className="text-slate-800">{prod.targetGramatur || 100} gr</strong>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {(prod as any).isCustomized && (
                            <button
                              type="button"
                              onClick={() => handleResetSopProduct(prod.id, prod.nama)}
                              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw size={12} />
                              <span>Reset Baku</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => (isEditing ? setEditingProdId(null) : startEditSopProduct(prod))}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 cursor-pointer"
                          >
                            {isEditing ? 'Tutup' : 'Ubah Standar'}
                          </button>
                        </div>
                      </div>

                      {isEditing && (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                          <label className="space-y-1">
                            <span className="font-bold text-slate-700 block">Target Total (Detik)</span>
                            <input
                              type="number"
                              min={30}
                              value={editDraft.stdDetik}
                              onChange={(e) => setEditDraft({ ...editDraft, stdDetik: Number(e.target.value) })}
                              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-base sm:text-xs font-mono"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold text-slate-700 block">Persiapan (Detik)</span>
                            <input
                              type="number"
                              min={0}
                              value={editDraft.persiapanDetik}
                              onChange={(e) => setEditDraft({ ...editDraft, persiapanDetik: Number(e.target.value) })}
                              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-base sm:text-xs font-mono"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold text-slate-700 block">Proses Masak (Detik)</span>
                            <input
                              type="number"
                              min={0}
                              value={editDraft.prosesMasakDetik}
                              onChange={(e) => setEditDraft({ ...editDraft, prosesMasakDetik: Number(e.target.value) })}
                              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-base sm:text-xs font-mono"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold text-slate-700 block">Finishing (Detik)</span>
                            <input
                              type="number"
                              min={0}
                              value={editDraft.finishingPlatingDetik}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, finishingPlatingDetik: Number(e.target.value) })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-base sm:text-xs font-mono"
                            />
                          </label>
                          {prod.requiresOilTemp && (
                            <label className="space-y-1">
                              <span className="font-bold text-slate-700 block">Suhu Minyak (°C)</span>
                              <input
                                type="number"
                                value={editDraft.targetSuhuMinyak}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, targetSuhuMinyak: Number(e.target.value) })
                                }
                                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-base sm:text-xs font-mono"
                              />
                            </label>
                          )}
                          {prod.requiresGramatur && (
                            <label className="space-y-1">
                              <span className="font-bold text-slate-700 block">Target Gramatur (gr)</span>
                              <input
                                type="number"
                                value={editDraft.targetGramatur}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, targetGramatur: Number(e.target.value) })
                                }
                                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-base sm:text-xs font-mono"
                              />
                            </label>
                          )}
                          <div className="sm:col-span-2 lg:col-span-5 flex justify-end gap-2 pt-2 border-t border-slate-200/70">
                            <button
                              type="button"
                              onClick={() => setEditingProdId(null)}
                              className="px-3.5 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveSopProduct(prod)}
                              className="px-4 py-2 rounded-lg text-xs font-bold bg-[#96171B] hover:bg-[#7A1216] text-white flex items-center gap-1.5 cursor-pointer"
                            >
                              <Save size={13} />
                              <span>Simpan Target SOP</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: BOBOT PENILAIAN & IDENTITAS ORGANISASI (ADMIN & TRAINER)   */}
          {/* ================================================================= */}
          {activeTab === 'bobot' && (
            <form onSubmit={handleSaveSettings} className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-5 shadow-2xs">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Bobot 3-Pilar & Ambang Kelulusan (KKM)</h3>
                    <p className="text-xs text-slate-500">Digunakan untuk menghitung skor komposit rapor kru dan status kelulusan.</p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg border tabular-nums ${
                      totalBobot === 100
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    Total: {totalBobot}%
                  </span>
                </div>

                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 block">Prosedur SOP (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={settings.bobot_praktik}
                      onChange={(e) => setSettings({ ...settings, bobot_praktik: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 block">Waktu Stopwatch SOS (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={settings.bobot_lisan}
                      onChange={(e) => setSettings({ ...settings, bobot_lisan: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 block">Knowledge SOP (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={settings.bobot_teori}
                      onChange={(e) => setSettings({ ...settings, bobot_teori: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                    />
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 block">KKM Lulus Minimum</span>
                    <input
                      type="number"
                      min={50}
                      max={95}
                      value={settings.passing_grade_lulus}
                      onChange={(e) => setSettings({ ...settings, passing_grade_lulus: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 block">Batas Predikat Mahir / Unggul</span>
                    <input
                      type="number"
                      min={70}
                      max={100}
                      value={settings.passing_grade_mahir}
                      onChange={(e) => setSettings({ ...settings, passing_grade_mahir: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                    />
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 block">Ambang Pola Berulang TNA (kali)</span>
                    <input
                      type="number"
                      min={1}
                      value={settings.ambang_pola_berulang}
                      onChange={(e) => setSettings({ ...settings, ambang_pola_berulang: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 block">Jendela Evaluasi TNA (hari)</span>
                    <input
                      type="number"
                      min={7}
                      value={settings.hari_pola_berulang}
                      onChange={(e) => setSettings({ ...settings, hari_pola_berulang: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                    />
                  </label>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4 shadow-2xs flex flex-col justify-between">
                <div className="space-y-3 text-xs">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-bold text-slate-900">Identitas & Penandatangan Resmi</h3>
                    <p className="text-xs text-slate-500">Tampil otomatis pada PDF Rapor Kru, Laporan Batch & Sertifikat.</p>
                  </div>

                  <label className="space-y-1 block">
                    <span className="font-bold text-slate-700">Nama Sistem / Organisasi</span>
                    <input
                      type="text"
                      value={settings.nama_perusahaan}
                      onChange={(e) => setSettings({ ...settings, nama_perusahaan: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-bold text-slate-700">Nama Lead Trainer Penandatangan</span>
                    <input
                      type="text"
                      value={settings.lead_trainer}
                      onChange={(e) => setSettings({ ...settings, lead_trainer: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-bold text-slate-700">Jabatan Penandatangan</span>
                    <input
                      type="text"
                      value={settings.jabatan_lead_trainer || ''}
                      onChange={(e) => setSettings({ ...settings, jabatan_lead_trainer: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-bold text-slate-700">Alamat Training Center / HQ</span>
                    <input
                      type="text"
                      value={settings.alamat_kantor || ''}
                      onChange={(e) => setSettings({ ...settings, alamat_kantor: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Save size={14} />
                  <span>Simpan Pengaturan Sistem</span>
                </button>
              </div>
            </form>
          )}

          {/* ================================================================= */}
          {/* TAB 4: CLOUD SYNC SUPABASE & GOOGLE SHEETS (KHUSUS ADMIN)         */}
          {/* ================================================================= */}
          {activeTab === 'cloud' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Database size={16} className="text-[#96171B]" />
                      <span>Koneksi Supabase Cloud Database</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Sinkronisasi real-time lintas perangkat dan outlet untuk seluruh tabel operasional Hara TROS.
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                      sbStatus === 'connected'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    Status: {sbStatus === 'connected' ? 'Terhubung' : 'Mode Lokal'}
                  </span>
                </div>

                <form onSubmit={handleSaveSupabase} className="space-y-3 text-xs">
                  <div className="grid md:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="font-bold text-slate-700">Supabase Project URL</span>
                      <input
                        type="url"
                        value={sbUrl}
                        onChange={(e) => setSbUrl(e.target.value)}
                        placeholder="https://xxxx.supabase.co"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-bold text-slate-700">Supabase Anon Public Key</span>
                      <input
                        type="password"
                        value={sbAnonKey}
                        onChange={(e) => setSbAnonKey(e.target.value)}
                        placeholder="eyJhbGciOi..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                      />
                    </label>
                  </div>

                  {sbMessage && (
                    <div
                      className={`p-3 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                        sbMessage.success
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {sbMessage.success ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                      <span>{sbMessage.text}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={sbLoading}
                      className="px-4 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      Simpan Kredensial
                    </button>
                    <button
                      type="button"
                      onClick={handleTestSupabase}
                      disabled={sbLoading}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold cursor-pointer"
                    >
                      Tes Koneksi
                    </button>
                    <button
                      type="button"
                      onClick={handlePullFromSupabase}
                      disabled={sbLoading}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer flex items-center gap-1.5"
                    >
                      <RefreshCw size={13} className={sbLoading ? 'animate-spin' : ''} />
                      <span>Tarik dari Cloud</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleMigrateToSupabase}
                      disabled={sbLoading}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                    >
                      Unggah Semua Data Lokal
                    </button>
                    <button
                      type="button"
                      onClick={handleAutoProvisionBackend}
                      disabled={isProvisioningBackend}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
                    >
                      {isProvisioningBackend ? 'Menyiapkan...' : 'Auto-Provision Backend'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectSupabase}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                    >
                      {confirmDisconnect ? 'Klik Lagi untuk Putus' : 'Putus Koneksi'}
                    </button>
                  </div>
                </form>

                {provisionTableResults && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] flex flex-wrap gap-2">
                    {(Object.entries(provisionTableResults) as [string, { count: number; cloudSynced: boolean }][]).map(([tbl, info]) => (
                      <span
                        key={tbl}
                        className="px-2 py-1 rounded-md bg-white border border-slate-200 font-mono text-slate-700"
                      >
                        {tbl}: <strong>{info.count}</strong>
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">Skrip Skema SQL Supabase</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {sbCopiedSql ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                      <span>{sbCopiedSql ? 'SQL Tersalin' : 'Salin Skrip SQL'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSbShowSql((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      {sbShowSql ? 'Sembunyikan' : 'Lihat SQL'}
                    </button>
                  </div>
                </div>
                {sbShowSql && (
                  <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 text-[11px] overflow-x-auto max-h-64 font-mono">
                    {SUPABASE_SQL_SCHEMA_SCRIPT}
                  </pre>
                )}
              </div>

              {/* Google Sheets Webhook Section */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet size={16} className="text-emerald-600" />
                    <span>Google Apps Script Auto-Sync Spreadsheet</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Teruskan data operasional ke Google Sheets secara otomatis menggunakan Web App doPost.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                    value={settings.google_sheets_webhook_url || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSettings({ ...settings, google_sheets_webhook_url: val });
                      saveGoogleSheetWebhook(val);
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleBulkSyncGoogleSheets}
                    disabled={isBulkSyncingSheets}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={isBulkSyncingSheets ? 'animate-spin' : ''} />
                    <span>{isBulkSyncingSheets ? 'Menyinkronkan...' : 'Sinkron ke Sheets'}</span>
                  </button>
                </div>

                {sheetsSyncResult && (
                  <div
                    className={`p-3 rounded-xl text-xs font-semibold border ${
                      sheetsSyncResult.success
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {sheetsSyncResult.message}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(HARA_APPS_SCRIPT_TEMPLATE);
                      setCopiedCodeGs(true);
                      setTimeout(() => setCopiedCodeGs(false), 2500);
                      showToast('Code.gs berhasil disalin!');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCodeGs ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedCodeGs ? 'Tersalin' : 'Salin Code.gs'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCodeGs}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download size={12} />
                    <span>Unduh Code.gs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFullCodeGs((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold cursor-pointer"
                  >
                    {showFullCodeGs ? 'Sembunyikan Kode' : 'Lihat Code.gs'}
                  </button>
                </div>
                {showFullCodeGs && (
                  <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 text-[11px] overflow-x-auto max-h-60 font-mono">
                    {HARA_APPS_SCRIPT_TEMPLATE}
                  </pre>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 5: EKSPOR CSV, WHATSAPP RINGKASAN & BACKUP JSON               */}
          {/* ================================================================= */}
          {activeTab === 'ekspor' && (
            <div className="space-y-5">
              {/* CSV Grid */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
                <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <FileSpreadsheet size={16} className="text-emerald-600" />
                      <span>Ekspor Data Tabel ke Format CSV / Spreadsheet</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isOutletLocked
                        ? `Data ekspor otomatis difilter khusus untuk cabang Anda (${activeUser?.kode_outlet}).`
                        : 'Unduh data per modul untuk analisis lanjutan di Excel atau Google Sheets.'}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'kru',
                      title: 'Master Data Kru',
                      desc: 'Daftar personil kitchen, kasir, geprek & helper',
                      icon: User,
                      fetch: () => db.getTable('kru'),
                    },
                    {
                      id: 'penilaian_onboarding_produk',
                      title: 'Penilaian Praktik TC',
                      desc: 'Hasil praktik produk onboarding, durasi & skor',
                      icon: CheckSquare,
                      fetch: () => db.getPenilaianPraktikProduk(),
                    },
                    {
                      id: 'uji_lisan_v2',
                      title: 'Uji Lisan SOP v2 (38 Topik)',
                      desc: 'Riwayat nilai Uji Lisan Revisi v2 per kru',
                      icon: CheckCheck,
                      fetch: () => db.getTable('uji_lisan_v2'),
                    },
                    {
                      id: 'praktik_ojt_v2',
                      title: 'Formulir Praktik OJT v2 (97 Item)',
                      desc: 'Nilai praktik OJT cabang & status verifikasi',
                      icon: Award,
                      fetch: () => db.getTable('praktik_ojt_v2'),
                    },
                    {
                      id: 'kompetensi_summary',
                      title: 'Rekap Komposit Kru',
                      desc: 'Skor gabungan 3 pilar & status kelulusan',
                      icon: ShieldCheck,
                      fetch: () => db.getCrewCompetencySummaries(),
                    },
                    {
                      id: 'outlets',
                      title: 'Master Data Outlet',
                      desc: 'Daftar cabang, kode outlet & penanggung jawab',
                      icon: Building2,
                      fetch: () => db.getTable('outlets'),
                    },
                    {
                      id: 'tna',
                      title: 'TNA Gap Analysis',
                      desc: 'Temuan kesenjangan kompetensi & tindak lanjut',
                      icon: Search,
                      fetch: () => db.getTable('tna'),
                    },
                    {
                      id: 'bank_sop',
                      title: 'Bank SOP Resmi',
                      desc: 'Kumpulan dokumen standar prosedur operasional',
                      icon: FileText,
                      fetch: () => db.getTable('bank_sop'),
                    },
                    {
                      id: 'observasi_lapangan',
                      title: 'Observasi Shift Lapangan',
                      desc: 'Audit suhu, kualitas & kepatuhan jam sibuk',
                      icon: Flame,
                      fetch: () => db.getTable('observasi_lapangan'),
                    },
                  ].map((item) => {
                    const ItemIcon = item.icon;
                    const scopedCount = filterByScope(item.fetch()).length;
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition-all flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700">
                              <ItemIcon size={14} />
                            </span>
                            <span className="text-[11px] font-bold bg-slate-200/70 px-2 py-0.5 rounded-md text-slate-700 tabular-nums">
                              {scopedCount} Baris
                            </span>
                          </div>
                          <h4 className="font-bold text-xs text-slate-900 pt-1">{item.title}</h4>
                          <p className="text-[11px] text-slate-500 leading-snug">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadCSV(item.title, item.fetch(), item.id)}
                          className="w-full py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 hover:border-emerald-300 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Download size={13} />
                          <span>Unduh CSV</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* WhatsApp Status Summary */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquare size={16} className="text-emerald-600" />
                      <span>Ringkasan Cepat Siap Kirim WhatsApp</span>
                    </h3>
                    <p className="text-xs text-slate-500">Salin laporan singkat status kelulusan kru untuk grup manajemen.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isOutletLocked && (
                      <div className="w-48">
                        <HaraSelect
                          value={waSelectedOutlet}
                          onChange={(val) => setWaSelectedOutlet(val || 'ALL')}
                          options={[
                            { value: 'ALL', label: 'Semua Outlet' },
                            ...outlets.map((o) => ({ value: o.kode_outlet, label: o.nama_outlet })),
                          ]}
                          searchable
                          searchPlaceholder="Pilih outlet..."
                          size="sm"
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyWABlast}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {waCopied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{waCopied ? 'Tersalin' : 'Salin Teks WA'}</span>
                    </button>
                  </div>
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {waBlastMessage}
                </pre>
              </div>

              {/* Full JSON Backup & Restore (Khusus Admin) */}
              {activeUser?.role === 'Admin' && (
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Database size={16} className="text-[#96171B]" />
                        <span>Cadangan & Pemulihan Database Penuh (JSON)</span>
                      </h3>
                      <p className="text-xs text-slate-500">Khusus Administrator untuk arsip penuh atau pemulihan perangkat.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportFullJSON}
                      className="px-4 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Download size={14} />
                      <span>Unduh Backup JSON</span>
                    </button>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4 items-start text-xs">
                    <div className="space-y-2.5">
                      <label className="block font-bold text-slate-700">Pilih File Cadangan (.json)</label>
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleFileChange}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:font-bold file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
                      />
                      <div className="w-56">
                        <HaraSelect
                          value={restoreMode}
                          onChange={(val) => setRestoreMode((val as 'overwrite' | 'merge') || 'overwrite')}
                          options={[
                            { value: 'overwrite', label: 'Timpa Total (Overwrite)' },
                            { value: 'merge', label: 'Gabungkan Data (Merge)' },
                          ]}
                          size="sm"
                        />
                      </div>
                    </div>

                    {restorePreview && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="font-bold text-slate-900">
                          File Siap Dipulihkan: {restoreFile?.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Versi: {restorePreview.version} • Diekspor: {restorePreview.exported_at}
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmRestoreModal(true)}
                          className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload size={13} />
                          <span>Jalankan Restore Database</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 6: DIAGNOSTIK & AUDIT LOG AKTIVITAS (KHUSUS ADMIN)            */}
          {/* ================================================================= */}
          {activeTab === 'integritas' && (
            <div className="space-y-5">
              {/* Storage Diagnostics */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <HardDrive size={16} className="text-[#96171B]" />
                      <span>Kesehatan Penyimpanan & Integritas Data</span>
                    </h3>
                    <p className="text-xs text-slate-500">Pantau kapasitas penyimpanan lokal browser dan pemeliharaan database.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>Reset Data Pabrik</span>
                  </button>
                </div>

                {diagnostics && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">Pemakaian Memori</div>
                      <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                        {diagnostics.usedKb} KB
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">Total Tabel Aktif</div>
                      <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                        {Object.keys(diagnostics.tableCounts || {}).length} Tabel
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">Total Rekaman</div>
                      <div className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                        {diagnostics.totalRecords || 0} Baris
                      </div>
                    </div>
                    <div
                      className={`p-3.5 rounded-xl border ${
                        integrityReport && integrityReport.totalFixableIssues > 0
                          ? 'bg-amber-50 border-amber-200'
                          : 'bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      <div
                        className={`text-[11px] ${
                          integrityReport && integrityReport.totalFixableIssues > 0
                            ? 'text-amber-800'
                            : 'text-emerald-700'
                        }`}
                      >
                        Status Integritas
                      </div>
                      <div
                        className={`text-sm font-bold mt-1 tabular-nums ${
                          integrityReport && integrityReport.totalFixableIssues > 0
                            ? 'text-amber-900'
                            : 'text-emerald-800'
                        }`}
                      >
                        {integrityReport && integrityReport.totalFixableIssues > 0
                          ? `${integrityReport.totalFixableIssues} Perlu Dirapikan`
                          : 'Konsisten & Siap'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Audit & Perbaikan Integritas Data */}
                {integrityReport && (
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">
                          Pemeriksaan Relasi &amp; Normalisasi Database
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Pembakuan kode outlet cabang (HC-XXX), tautan relasi kru, pemulihan batch kosong, dan pembersihan duplikat historis.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isRepairingIntegrity}
                        onClick={handleRunIntegrityRepair}
                        className="px-4 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <RefreshCw size={13} className={isRepairingIntegrity ? 'animate-spin' : ''} />
                        <span>
                          {isRepairingIntegrity ? 'Memperbaiki Data...' : 'Perbaiki & Sinkronkan Data'}
                        </span>
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/50 text-xs">
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-700">Kode outlet kru belum baku (teks bebas → HC-XXX)</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            integrityReport.nonCanonicalKruOutlets > 0 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {integrityReport.nonCanonicalKruOutlets} / {integrityReport.totalKru} kru
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-700">Penilaian praktik tanpa tautan kru_id (dapat ditautkan)</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            integrityReport.autoLinkablePracticeKruIds > 0 ? 'text-amber-700' : 'text-slate-700'
                          }`}
                        >
                          {integrityReport.autoLinkablePracticeKruIds} siap taut · {integrityReport.unlinkedPracticeKruIds} kosong
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-700">Rekaman penilaian praktik duplikat (batch + kru + produk + tanggal)</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            integrityReport.duplicatePracticeRecords > 0 ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                        >
                          {integrityReport.duplicatePracticeRecords} duplikat
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-700">Penilaian praktik tanpa batch_id (dapat dipulihkan)</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            integrityReport.recoverablePracticeBatchIds > 0 ? 'text-amber-700' : 'text-slate-700'
                          }`}
                        >
                          {integrityReport.recoverablePracticeBatchIds} siap pulih · {integrityReport.missingPracticeBatchIds} kosong
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-700">Kode outlet kru tidak cocok ke master (perlu peninjauan manual)</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            integrityReport.unmatchedKruOutlets > 0 ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                        >
                          {integrityReport.unmatchedKruOutlets} kru
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-slate-700">Outlet master belum memiliki nama Kepala Outlet</span>
                        <span className="font-mono font-semibold text-slate-600 tabular-nums">
                          {integrityReport.outletsMissingKepala} / {integrityReport.totalOutlets} outlet
                        </span>
                      </div>
                    </div>

                    {lastRepairSummary && (
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                        <span>Perbaikan terakhir: {new Date(lastRepairSummary.ranAt).toLocaleString('id-ID')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lastRepairSummary.normalizedKruOutletCount ?? 0} outlet kru</span>
                        <span aria-hidden="true">·</span>
                        <span>{lastRepairSummary.backfilledKruIdCount ?? 0} kru_id</span>
                        <span aria-hidden="true">·</span>
                        <span>{lastRepairSummary.removedDuplicatePracticeCount ?? 0} duplikat dibersihkan</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Keselarasan Katalog SOP Produk */}
              {(() => {
                const sopReport = auditSopCatalogAlignment(db.getTable<BankSOP>('bank_sop'));
                return (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Keselarasan Bank SOP &amp; Master Produk
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="tabular-nums">{sopReport.totalBankSop} SOP aktif</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{sopReport.totalMasterProducts} menu onboarding</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{sopReport.detectedCodeGaps.length} celah nomor kode</span>
                        </p>
                      </div>
                      {sopReport.detectedCodeGaps.length > 0 && (
                        <div className="text-xs font-mono text-amber-800 tabular-nums">
                          Celah: {sopReport.detectedCodeGaps.join(', ')}
                        </div>
                      )}
                    </div>

                    {sopReport.latestRevisions.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-700">Revisi SOP Produk Terbaru</div>
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/40 text-xs">
                          {sopReport.latestRevisions.slice(0, 5).map((rev) => (
                            <div key={rev.kode_sop} className="px-3.5 py-2 flex items-center justify-between gap-3">
                              <span className="text-slate-800 truncate">{rev.judul_sop}</span>
                              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                                {rev.kode_sop} · {rev.effectiveDate}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {sopReport.unmappedProductSops.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-700">
                          SOP Produk di Bank SOP Belum Masuk Checklist Onboarding ({sopReport.unmappedProductSops.length})
                        </div>
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg text-xs">
                          {sopReport.unmappedProductSops.map((item) => (
                            <div key={item.kode_sop} className="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3">
                              <span className="font-medium text-slate-800">{item.judul_sop}</span>
                              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                                {item.kode_sop}{item.effectiveDate ? ` · ${item.effectiveDate}` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Audit Log Aktivitas */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Activity size={16} className="text-[#96171B]" />
                      <span>Audit Log Aktivitas ({filteredLogs.length})</span>
                    </h3>
                    <p className="text-xs text-slate-500">Riwayat transaksi penambahan, perubahan, dan penghapusan data sistem.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[180px]">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={logSearch}
                        onChange={(e) => setLogSearch(e.target.value)}
                        placeholder="Cari modul atau deskripsi..."
                        className="w-full pl-8 pr-3 py-2 text-base sm:text-xs bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div className="w-36">
                      <HaraSelect
                        value={logActionFilter}
                        onChange={(v) => setLogActionFilter((v as any) || 'ALL')}
                        options={[
                          { value: 'ALL', label: 'Semua Aksi' },
                          { value: 'TAMBAH', label: 'TAMBAH' },
                          { value: 'UBAH', label: 'UBAH' },
                          { value: 'HAPUS', label: 'HAPUS' },
                        ]}
                        size="sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmClearLogsModal(true)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-xs font-bold cursor-pointer"
                    >
                      Bersihkan Log
                    </button>
                  </div>
                </div>

                <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100 text-xs">
                  {filteredLogs.length === 0 ? (
                    <div className="py-10 text-center text-slate-400">Belum ada catatan log yang cocok.</div>
                  ) : (
                    filteredLogs.slice(0, 120).map((log, i) => (
                      <div key={log.id || i} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                log.aksi === 'HAPUS'
                                  ? 'bg-rose-50 text-rose-700'
                                  : log.aksi === 'UBAH'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {log.aksi}
                            </span>
                            <span className="font-bold text-slate-800">{log.modul}</span>
                            <span className="text-[11px] text-slate-400">• {log.user_nama || 'Sistem'}</span>
                          </div>
                          <p className="text-slate-600">{log.deskripsi}</p>
                        </div>
                        <span className="text-[10.5px] text-slate-400 font-mono shrink-0">
                          {log.waktu ? new Date(log.waktu).toLocaleString('id-ID') : ''}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Modals */}
      <ConfirmModal
        isOpen={confirmRestoreModal}
        title="Konfirmasi Pemulihan Database"
        message={`Apakah Anda yakin ingin memulihkan database dari file cadangan dengan mode ${restoreMode === 'overwrite' ? 'Timpa Total' : 'Gabungkan Data'}?`}
        confirmLabel="Ya, Pulihkan"
        cancelLabel="Batal"
        isDestructive={restoreMode === 'overwrite'}
        onConfirm={confirmExecuteRestore}
        onCancel={() => setConfirmRestoreModal(false)}
      />

      <ConfirmModal
        isOpen={confirmClearLogsModal}
        title="Bersihkan Audit Log"
        message="Seluruh catatan riwayat log aktivitas akan dihapus permanen dari penyimpanan lokal."
        confirmLabel="Ya, Bersihkan"
        cancelLabel="Batal"
        isDestructive={true}
        onConfirm={confirmClearLogs}
        onCancel={() => setConfirmClearLogsModal(false)}
      />

      {showResetModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowResetModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Reset Data Pabrik</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Ketik <span className="font-mono font-bold text-rose-700">RESET-HARA-2026</span> untuk mengembalikan data lokal ke bawaan awal.
                </p>
              </div>
            </div>
            <input
              type="text"
              value={resetConfirmInput}
              onChange={(e) => setResetConfirmInput(e.target.value)}
              placeholder="Ketik RESET-HARA-2026"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-base sm:text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteReset}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Eksekusi Reset
              </button>
            </div>
          </div>
        </div>
      )}
      {reauthPending && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !reauthLoading && setReauthPending(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Konfirmasi Ulang Kata Sandi Admin</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {reauthPending === 'UPDATE_STANDARDS'
                    ? 'Perubahan Bobot Skor atau KKM Nasional adalah aksi kritis. Masukkan ulang kata sandi Admin Anda untuk menyimpan.'
                    : 'Unduhan Backup JSON penuh berisi seluruh data operasional. Masukkan ulang kata sandi Admin Anda untuk melanjutkan.'}
                </p>
              </div>
            </div>
            <form onSubmit={handleConfirmReauth} className="space-y-3">
              {reauthError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {reauthError}
                </div>
              )}
              <input
                type="password"
                required
                autoFocus
                value={reauthPassword}
                onChange={(e) => setReauthPassword(e.target.value)}
                placeholder="Masukkan kata sandi Admin..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={reauthLoading}
                  onClick={() => setReauthPending(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={reauthLoading}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#96171B] hover:bg-[#7A1216] text-white cursor-pointer disabled:opacity-60"
                >
                  {reauthLoading ? 'Memverifikasi...' : 'Verifikasi & Lanjutkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
