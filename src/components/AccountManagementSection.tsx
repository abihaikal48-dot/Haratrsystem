import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Plus,
  Edit3,
  Trash2,
  KeyRound,
  RefreshCw,
  Mail,
  Building2,
  Search,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  UserCheck,
  Key,
  X,
  Info,
} from 'lucide-react';
import { db } from '../lib/storage';
import {
  fetchAccountsFromCloud,
  saveAccountToCloud,
  deleteAccountFromCloud,
} from '../lib/supabase';
import { AppUser, Outlet, UserRole } from '../types';
import { authFetch } from '../lib/authSession';
import { HaraSelect } from './ui/HaraSelect';
import { ConfirmModal } from './ui/ConfirmModal';

interface ExtendedAppUser extends AppUser {
  username?: string;
  assigned_outlet_ids?: string[];
}

interface AccountManagementSectionProps {
  currentUser?: AppUser;
  onUserChanged?: () => void;
  onNotify?: (msg: string) => void;
  allowSwitchSession?: boolean;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'Admin', label: 'Admin (Akses Penuh Semua Fitur)' },
  { value: 'Onboarding', label: 'Onboarding (Khusus Batch, Praktik TC & OJT)' },
  { value: 'Trainer', label: 'Trainer (Kurikulum & Penilaian Kompetensi)' },
  { value: 'RnD', label: 'RnD (Research & Development / Penilai Praktik)' },
  { value: 'Area Supervisor', label: 'Area Supervisor (Audit & Monitoring Wilayah)' },
  { value: 'Kepala Outlet', label: 'Kepala Outlet (Operasional Cabang Terkunci)' },
  { value: 'SPV Rekrutmen', label: 'SPV Rekrutmen (Onboarding & Penempatan Kru)' },
];

const ROLE_BADGE_STYLES: Record<string, string> = {
  Admin: 'bg-[#96171B]/10 text-[#96171B] border-[#96171B]/25',
  Onboarding: 'bg-teal-50 text-teal-800 border-teal-200',
  Trainer: 'bg-amber-50 text-amber-800 border-amber-200',
  RnD: 'bg-purple-50 text-purple-800 border-purple-200',
  'Area Supervisor': 'bg-blue-50 text-blue-800 border-blue-200',
  'Kepala Outlet': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'SPV Rekrutmen': 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

export const AccountManagementSection: React.FC<AccountManagementSectionProps> = ({
  currentUser,
  onUserChanged,
  onNotify,
  allowSwitchSession = false,
}) => {
  const activeUser = currentUser || db.getCurrentUser();
  const [users, setUsers] = useState<ExtendedAppUser[]>(() =>
    db.getTable<ExtendedAppUser>('app_users')
  );
  const [outlets, setOutlets] = useState<Outlet[]>(() => db.getTable<Outlet>('outlets'));

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSource, setSyncSource] = useState<'api_backend' | 'supabase_table' | 'local_cache' | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [form, setForm] = useState<{
    nama: string;
    username: string;
    email: string;
    role: UserRole;
    kode_outlet: string;
    assigned_outlet_ids: string[];
    status_aktif: 'Aktif' | 'Nonaktif';
    password: string;
    confirmPassword: string;
  }>({
    nama: '',
    username: '',
    email: '',
    role: 'Trainer',
    kode_outlet: 'Kantor Lempongsari',
    assigned_outlet_ids: [],
    status_aktif: 'Aktif',
    password: '',
    confirmPassword: '',
  });

  // Reset Password Modal State
  const [resetTarget, setResetTarget] = useState<ExtendedAppUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<ExtendedAppUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const notify = (msg: string, isError = false) => {
    setStatusBanner({ type: isError ? 'error' : 'success', text: msg });
    if (onNotify) onNotify(msg);
  };

  const loadLocalData = () => {
    setUsers(db.getTable<ExtendedAppUser>('app_users'));
    setOutlets(db.getTable<Outlet>('outlets'));
  };

  const syncFromCloud = async (showFeedback = false) => {
    setIsSyncing(true);
    try {
      const res = await fetchAccountsFromCloud();
      setSyncSource(res.source);
      if (Array.isArray(res.users)) {
        setUsers(res.users as ExtendedAppUser[]);
      }
      if (showFeedback) {
        if (res.success) {
          notify(`Berhasil menyinkronkan ${res.users.length} akun langsung dari Supabase.`);
        } else {
          notify(res.message || 'Menggunakan cache lokal — pastikan koneksi Supabase aktif.', true);
        }
      }
    } catch {
      if (showFeedback) {
        notify('Gagal menarik daftar akun dari server Supabase.', true);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    loadLocalData();
    syncFromCloud(false);
    const unsubUsers = db.subscribe('app_users', loadLocalData);
    const unsubOutlets = db.subscribe('outlets', loadLocalData);
    return () => {
      unsubUsers();
      unsubOutlets();
    };
  }, []);

  const outletOptions = useMemo(() => {
    const base = [
      { value: 'Kantor Lempongsari', label: 'Kantor Lempongsari (HQ / Training Center)' },
      { value: 'HQ / All Outlet', label: 'HQ / Seluruh Outlet' },
    ];
    const seen = new Set(base.map((o) => o.value.toLowerCase()));
    const dynamic: { value: string; label: string }[] = [];
    for (const o of outlets) {
      const name = (o.nama_outlet || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      dynamic.push({
        value: name,
        label: `${name}${o.kode_outlet ? ` (${o.kode_outlet})` : ''}`,
      });
    }
    return [...base, ...dynamic];
  }, [outlets]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.nama || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.kode_outlet || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const openAddModal = () => {
    setEditId(null);
    setFormError(null);
    setShowFormPassword(false);
    setForm({
      nama: '',
      username: '',
      email: '',
      role: 'Trainer',
      kode_outlet: 'Kantor Lempongsari',
      assigned_outlet_ids: [],
      status_aktif: 'Aktif',
      password: '',
      confirmPassword: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (u: ExtendedAppUser) => {
    setEditId(u.id);
    setFormError(null);
    setShowFormPassword(false);
    const assigned = Array.isArray(u.assigned_outlet_ids)
      ? u.assigned_outlet_ids
      : Array.isArray(u.outlet_akses)
      ? u.outlet_akses
      : [];
    setForm({
      nama: u.nama || '',
      username: u.username || (u.email ? u.email.split('@')[0] : ''),
      email: u.email || '',
      role: u.role || 'Trainer',
      kode_outlet: u.kode_outlet || 'Kantor Lempongsari',
      assigned_outlet_ids: assigned,
      status_aktif: u.status_aktif === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
      password: '',
      confirmPassword: '',
    });
    setModalOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNama = form.nama.trim();
    const cleanEmail = form.email.trim().toLowerCase();
    const cleanUsername = form.username.trim().toLowerCase();

    if (cleanNama.length < 2) {
      setFormError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Masukkan alamat email yang valid (contoh: nama@harachicken.com).');
      return;
    }
    if (cleanUsername) {
      if (/\s/.test(cleanUsername)) {
        setFormError('Username tidak boleh mengandung spasi.');
        return;
      }
      if (cleanUsername.includes('@')) {
        setFormError('Username tidak boleh mengandung simbol "@". Gunakan huruf kecil, angka, ".", "_", atau "-".');
        return;
      }
      if (!/^[a-z0-9][a-z0-9._-]{1,48}[a-z0-9]$/.test(cleanUsername) && !/^[a-z0-9]{2,3}$/.test(cleanUsername)) {
        setFormError('Format username tidak valid (minimal 2 karakter: huruf kecil, angka, ".", "_", atau "-").');
        return;
      }
    }
    if (form.role === 'Area Supervisor' && form.assigned_outlet_ids.length === 0) {
      setFormError('Pilih minimal 1 outlet binaan untuk peran Area Supervisor.');
      return;
    }

    const pwd = form.password.trim();
    if (!editId) {
      if (pwd.length < 6) {
        setFormError('Kata sandi awal wajib diisi minimal 6 karakter.');
        return;
      }
      if (pwd !== form.confirmPassword.trim()) {
        setFormError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    } else if (pwd.length > 0) {
      if (pwd.length < 6) {
        setFormError('Kata sandi baru minimal 6 karakter.');
        return;
      }
      if (pwd !== form.confirmPassword.trim()) {
        setFormError('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const assignedOutlets =
        form.role === 'Area Supervisor' ? form.assigned_outlet_ids : [];
      const res = await saveAccountToCloud({
        id: editId || undefined,
        nama: cleanNama,
        email: cleanEmail,
        username: cleanUsername || undefined,
        role: form.role,
        kode_outlet: form.kode_outlet.trim() || 'Kantor Lempongsari',
        assigned_outlet_ids: assignedOutlets,
        status_aktif: form.status_aktif,
        password: pwd || undefined,
      });

      if (!res.success) {
        setFormError(res.message || 'Gagal menyimpan data akun.');
        return;
      }

      db.addLog(
        editId ? 'UBAH' : 'TAMBAH',
        'Manajemen Akun',
        editId
          ? `Akun ${cleanNama} (${form.role}) diperbarui di Supabase${pwd ? ' beserta kata sandi baru' : ''}.`
          : `Akun baru ${cleanNama} (${form.role}) ditambahkan ke Supabase.`
      );

      // Jika mengubah profil akun yang sedang aktif, segarkan sesi lokal
      if (editId && activeUser && editId === activeUser.id) {
        db.setCurrentUser({
          ...activeUser,
          nama: cleanNama,
          email: cleanEmail,
          role: form.role,
          kode_outlet: form.kode_outlet.trim() || 'Kantor Lempongsari',
          status_aktif: form.status_aktif,
        });
        if (onUserChanged) onUserChanged();
      }

      setModalOpen(false);
      loadLocalData();
      notify(res.message || 'Data akun berhasil disimpan & disinkronkan ke Supabase.');
    } catch {
      setFormError('Terjadi kendala koneksi saat menyimpan akun.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openResetModal = (u: ExtendedAppUser) => {
    setResetTarget(u);
    setResetPassword('');
    setResetConfirm('');
    setResetError(null);
    setShowResetPassword(false);
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);

    const nextPwd = resetPassword.trim();
    if (nextPwd.length < 6) {
      setResetError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (nextPwd !== resetConfirm.trim()) {
      setResetError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsResetting(true);
    try {
      const res = await saveAccountToCloud({
        id: resetTarget.id,
        nama: resetTarget.nama,
        email: resetTarget.email,
        username: resetTarget.username,
        role: resetTarget.role,
        kode_outlet: resetTarget.kode_outlet || 'Kantor Lempongsari',
        status_aktif: resetTarget.status_aktif === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
        password: nextPwd,
      });

      if (!res.success) {
        setResetError(res.message || 'Gagal memperbarui kata sandi.');
        return;
      }

      db.addLog(
        'UBAH',
        'Manajemen Akun',
        `Kata sandi akun ${resetTarget.nama} (${resetTarget.email}) direset melalui Pengaturan.`
      );

      setResetTarget(null);
      setResetPassword('');
      setResetConfirm('');
      notify(`Kata sandi untuk ${resetTarget.nama} berhasil diperbarui dan langsung berlaku di semua perangkat.`);
    } catch {
      setResetError('Gagal menghubungi server Supabase.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteAccountFromCloud(deleteTarget.id);
      if (!res.success) {
        notify(res.message || 'Gagal menghapus akun.', true);
      } else {
        db.addLog(
          'HAPUS',
          'Manajemen Akun',
          `Akun ${deleteTarget.nama} (${deleteTarget.email}) dihapus dari Supabase.`
        );
        loadLocalData();
        notify(res.message || `Akun "${deleteTarget.nama}" berhasil dihapus dari Supabase.`);
      }
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleSwitchSession = async (u: ExtendedAppUser) => {
    if (activeUser?.role !== 'Admin') {
      notify('Hanya Administrator HQ yang dapat beralih sesi akun lain.', true);
      return;
    }
    try {
      await authFetch('/api/audit/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'IMPERSONATE',
          target_user_id: u.id,
          target_label: `${u.nama} (${u.role})`,
          metadata: { target_email: u.email, target_role: u.role },
        }),
      });
    } catch {}
    db.setCurrentUser(u);
    db.addLog('UBAH', 'Manajemen Akun', `[AUDIT] Admin ${activeUser?.nama || 'HQ'} beralih sesi aktif ke ${u.nama} (${u.role}).`);
    if (onUserChanged) onUserChanged();
    notify(`Beralih sesi aktif ke ${u.nama} (${u.role}). Aktivitas dicatat di Audit Log.`);
  };

  const activeCount = users.filter((u) => u.status_aktif !== 'Nonaktif').length;

  return (
    <div className="space-y-5">
      {/* Live Sync Info Banner */}
      <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#96171B] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Shield size={20} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold tracking-tight">
                  Manajemen Akun & RBAC Terenkripsi (7 Peran)
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {syncSource === 'local_cache' ? 'Cache Lokal' : 'Audit Log Aktif'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                Tambah akun, atur cakupan outlet binaan Area Supervisor, ubah peran, atau reset kata sandi hanya melalui panel resmi ini. Seluruh sandi dienkripsi otomatis (hashing salted di server) dan setiap aksi kritis tercatat di Audit Trail.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => syncFromCloud(true)}
              disabled={isSyncing}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-white border border-white/15 flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Menyinkronkan...' : 'Tarik dari Supabase'}</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#96171B] hover:bg-[#b21c21] text-white shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus size={15} />
              <span>Tambah Akun</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {statusBanner && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 border ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle size={16} className="text-rose-600 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            aria-label="Tutup pesan"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Summary & Filter Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Users size={15} />
            </div>
            <div>
              <div className="font-black text-slate-900 text-sm leading-none">{users.length}</div>
              <div className="text-[11px] text-slate-500">Total Akun</div>
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <UserCheck size={15} />
            </div>
            <div>
              <div className="font-black text-emerald-700 text-sm leading-none">{activeCount}</div>
              <div className="text-[11px] text-slate-500">Akun Aktif</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-xl">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, email, username, atau outlet..."
              className="w-full pl-9 pr-3 py-2 text-base sm:text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15"
            />
          </div>
          <div className="w-full sm:w-52">
            <HaraSelect
              value={roleFilter}
              onChange={(val) => setRoleFilter(val || 'ALL')}
              options={[
                { value: 'ALL', label: 'Semua Peran / Role' },
                ...ROLE_OPTIONS.map((r) => ({ value: r.value, label: r.value })),
              ]}
              placeholder="Semua Peran / Role"
              size="sm"
            />
          </div>
        </div>
      </div>

      {/* Account Cards Grid */}
      {filteredUsers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
          <Users size={28} className="mx-auto text-slate-300" />
          <div className="text-sm font-bold text-slate-700">Tidak ada akun yang cocok dengan filter</div>
          <p className="text-xs text-slate-500">
            Coba ubah kata kunci pencarian atau tambahkan akun baru.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredUsers.map((u) => {
            const isCurrent = Boolean(activeUser && u.id === activeUser.id);
            const isActive = u.status_aktif !== 'Nonaktif';
            const roleBadgeClass =
              ROLE_BADGE_STYLES[u.role] || 'bg-slate-100 text-slate-700 border-slate-200';

            return (
              <div
                key={u.id}
                className={`bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between gap-4 relative ${
                  isCurrent
                    ? 'border-[#96171B]/50 ring-2 ring-[#96171B]/15 shadow-sm'
                    : 'border-slate-200/90 hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-2xs ${
                          isActive ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {(u.nama || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-sm text-slate-900 truncate">{u.nama}</h4>
                          {isCurrent && (
                            <span className="text-[9px] bg-[#96171B] text-white font-extrabold px-2 py-0.5 rounded-md">
                              SESI AKTIF
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                          <Mail size={11} className="shrink-0 text-slate-400" />
                          <span className="truncate">{u.email}</span>
                        </div>
                        {u.username && (
                          <div className="text-[10.5px] text-slate-400 font-mono truncate">
                            @{u.username}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg border ${roleBadgeClass}`}
                    >
                      {u.role}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-lg border ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      ● {isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                    <Building2 size={12} className="text-slate-400 shrink-0" />
                    <span className="truncate">
                      {u.role === 'Area Supervisor' && Array.isArray(u.assigned_outlet_ids) && u.assigned_outlet_ids.length > 0
                        ? `${u.assigned_outlet_ids.length} Outlet Binaan Area`
                        : u.kode_outlet || 'Kantor Lempongsari'}
                    </span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openResetModal(u)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Ganti / Reset Kata Sandi"
                    >
                      <KeyRound size={12} />
                      <span>Reset Sandi</span>
                    </button>

                    {allowSwitchSession && activeUser?.role === 'Admin' && !isCurrent && isActive && (
                      <button
                        type="button"
                        onClick={() => void handleSwitchSession(u)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1 cursor-pointer transition-colors"
                        title="Beralih ke sesi akun ini (tercatat di Audit Log)"
                      >
                        <Key size={12} />
                        <span>Beralih</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(u)}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Edit Profil & Role"
                    >
                      <Edit3 size={14} />
                    </button>
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Hapus Akun"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Akun */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isSubmitting && setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {editId ? 'Edit Data Akun Pengguna' : 'Tambah Akun Pengguna Baru'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tersimpan langsung ke tabel <span className="font-mono">app_users</span> Supabase & sinkron antar perangkat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="space-y-3.5 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    placeholder="Contoh: Haikal Abi"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Username Login</label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="Otomatis dari email jika kosong"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Alamat Email Kerja *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="contoh: nama@harachicken.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Peran / Role Otoritas *</label>
                <HaraSelect
                  value={form.role}
                  onChange={(val) => setForm({ ...form, role: (val as UserRole) || 'Trainer' })}
                  options={ROLE_OPTIONS}
                  size="sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Outlet / Unit Penempatan</label>
                  <HaraSelect
                    value={form.kode_outlet}
                    onChange={(val) => setForm({ ...form, kode_outlet: val || 'Kantor Lempongsari' })}
                    options={outletOptions}
                    searchable
                    searchPlaceholder="Cari outlet..."
                    size="sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Status Akun *</label>
                  <HaraSelect
                    value={form.status_aktif}
                    onChange={(val) =>
                      setForm({ ...form, status_aktif: (val as 'Aktif' | 'Nonaktif') || 'Aktif' })
                    }
                    options={[
                      { value: 'Aktif', label: 'Aktif (Bisa Login)' },
                      { value: 'Nonaktif', label: 'Nonaktif (Ditangguhkan)' },
                    ]}
                    size="sm"
                  />
                </div>
              </div>

              {form.role === 'Area Supervisor' && (
                <div className="space-y-2 p-3 rounded-xl bg-blue-50/70 border border-blue-200/80">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-bold text-blue-950">
                      Outlet Binaan Area ({form.assigned_outlet_ids.length} dipilih) *
                    </label>
                    {form.assigned_outlet_ids.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, assigned_outlet_ids: [] })}
                        className="text-[10.5px] font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    )}
                  </div>
                  <p className="text-[10.5px] text-blue-800/80 leading-relaxed">
                    Area Supervisor hanya dapat melihat dan menilai data untuk outlet yang dicentang di bawah ini.
                  </p>
                  <div className="max-h-40 overflow-y-auto grid sm:grid-cols-2 gap-1.5 pr-1">
                    {outlets
                      .filter((o) => o.kode_outlet && o.status_aktif !== 'Nonaktif')
                      .map((o) => {
                        const code = o.kode_outlet;
                        const checked = form.assigned_outlet_ids.includes(code);
                        return (
                          <label
                            key={o.id || code}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                              checked
                                ? 'bg-white border-blue-500 text-blue-950 font-semibold'
                                : 'bg-white/60 border-slate-200 text-slate-600 hover:bg-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...form.assigned_outlet_ids, code]
                                  : form.assigned_outlet_ids.filter((id) => id !== code);
                                setForm({ ...form, assigned_outlet_ids: next });
                              }}
                              className="rounded border-slate-300 text-[#96171B] focus:ring-[#96171B]"
                            />
                            <span className="truncate">{o.nama_outlet || code}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Password Field */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">
                    {editId ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi Awal *'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowFormPassword((v) => !v)}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    {showFormPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    <span>{showFormPassword ? 'Sembunyikan' : 'Tampilkan'}</span>
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type={showFormPassword ? 'text' : 'password'}
                    required={!editId}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editId ? 'Kosongkan jika tetap' : 'Minimal 6 karakter'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:outline-none"
                  />
                  <input
                    type={showFormPassword ? 'text' : 'password'}
                    required={!editId || form.password.length > 0}
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    placeholder="Ulangi kata sandi"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#96171B] hover:bg-[#801216] text-white cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isSubmitting && <RefreshCw size={13} className="animate-spin" />}
                  <span>{isSubmitting ? 'Menyimpan...' : editId ? 'Simpan Perubahan' : 'Buat Akun'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Reset / Ganti Kata Sandi */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isResetting && setResetTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <KeyRound size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Reset / Ganti Kata Sandi</h3>
                  <p className="text-[11px] text-slate-500">
                    {resetTarget.nama} ({resetTarget.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isResetting && setResetTarget(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmResetPassword} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 flex items-start gap-2">
                <Info size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Kata sandi baru langsung disimpan ke tabel <span className="font-mono font-bold">app_users</span> Supabase dan otomatis aktif saat pengguna login dari perangkat mana pun.
                </span>
              </div>

              {resetError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Kata Sandi Baru *</label>
                <div className="relative">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3 py-2 pr-10 rounded-xl border border-slate-200 text-base sm:text-xs focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Tampilkan sandi"
                  >
                    {showResetPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Ulangi Kata Sandi Baru *</label>
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  required
                  value={resetConfirm}
                  onChange={(e) => setResetConfirm(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#96171B] hover:bg-[#801216] text-white cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isResetting && <RefreshCw size={13} className="animate-spin" />}
                  <span>{isResetting ? 'Memperbarui...' : 'Simpan Kata Sandi Baru'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Akun */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Akun Pengguna"
        message={
          isDeleting
            ? 'Menghapus akun dari Supabase...'
            : 'Apakah Anda yakin ingin menghapus akun ini? Akun akan dihapus dari Supabase dan tidak lagi dapat digunakan untuk login di semua perangkat.'
        }
        detailText={
          deleteTarget
            ? `${deleteTarget.nama} (${deleteTarget.email}) — Peran: ${deleteTarget.role}`
            : ''
        }
        confirmLabel={isDeleting ? 'Menghapus...' : 'Ya, Hapus Akun'}
        cancelLabel="Batal"
        isDestructive={true}
        onConfirm={() => {
          if (!isDeleting) void handleConfirmDelete();
        }}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
};
