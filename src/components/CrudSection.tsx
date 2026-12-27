import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search, Plus, Edit3, Trash2, Download, ChevronLeft, ChevronRight,
  X, AlertTriangle, CheckCircle2, Filter, ArrowUpDown, Sparkles, RefreshCw,
  Power, Save, Flame
} from 'lucide-react';
import { db } from '../lib/storage';
import { Outlet } from '../types';
import { generateAutoOutletCode } from '../lib/outletAutoCode';
import { ModernOptionSelector } from './ModernOptionSelector';
import { OutletNameCombobox } from './ui/OutletNameCombobox';

export type FieldType = 'text' | 'textarea' | 'select' | 'number' | 'date' | 'arrayLines' | 'outletName';

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  placeholder?: string;
  defaultValue?: any;
}

export interface ColumnDef {
  key: string;
  label: string;
  render?: (value: any, row: any) => React.ReactNode;
}

interface CrudSectionProps {
  table: string;
  title: string;
  icon?: string | React.ReactNode;
  description?: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  filterOutletCode?: string;
  onDataChanged?: () => void;
  customActions?: (row: any) => React.ReactNode;
}

export const CrudSection: React.FC<CrudSectionProps> = ({
  table,
  title,
  icon,
  description,
  columns,
  fields,
  filterOutletCode,
  onDataChanged,
  customActions,
}) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>(() => db.getTable<Outlet>('outlets'));
  const [manualCodeTouched, setManualCodeTouched] = useState(false);
  const pageSize = 8;

  const loadData = useCallback(() => {
    setLoading(true);
    const data = db.getTable<any>(table);
    setRows(data);
    setLoading(false);
    if (onDataChanged) onDataChanged();
  }, [table, onDataChanged]);

  useEffect(() => {
    loadData();
    const unsub = db.subscribe(table, loadData);
    const unsubOutlets = db.subscribe('outlets', () => {
      setOutlets(db.getTable<Outlet>('outlets'));
    });
    return () => {
      unsub();
      unsubOutlets();
    };
  }, [loadData, table]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const openAdd = () => {
    const initial: Record<string, any> = {};
    fields.forEach((f) => {
      if (f.defaultValue !== undefined) {
        initial[f.name] = f.defaultValue;
      } else if (f.type === 'select') {
        initial[f.name] = f.options?.[0] ?? '';
      } else if (f.type === 'date') {
        initial[f.name] = new Date().toISOString().slice(0, 10);
      } else {
        initial[f.name] = '';
      }
    });

    // Preset outlet if filtered
    if (filterOutletCode && filterOutletCode !== 'ALL' && fields.some((f) => f.name === 'kode_outlet')) {
      initial['kode_outlet'] = filterOutletCode;
    }

    setForm(initial);
    setManualCodeTouched(false);
    setEditId(null);
    setModalOpen(true);
  };

  const openEdit = (row: any) => {
    const initial: Record<string, any> = {};
    fields.forEach((f) => {
      if (f.type === 'arrayLines') {
        initial[f.name] = Array.isArray(row[f.name]) ? row[f.name].join('\n') : (row[f.name] || '');
      } else {
        initial[f.name] = row[f.name] ?? '';
      }
    });
    setForm(initial);
    setManualCodeTouched(true);
    setEditId(row.id);
    setModalOpen(true);
  };

  const save = () => {
    const payload: Record<string, any> = {};
    for (const f of fields) {
      if (f.required && !form[f.name]) {
        showToast(`Harap lengkapi kolom "${f.label}"`);
        return;
      }
      if (f.type === 'arrayLines') {
        payload[f.name] = String(form[f.name] || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (f.type === 'number') {
        payload[f.name] = Number(form[f.name]) || 0;
      } else {
        payload[f.name] = typeof form[f.name] === 'string' ? form[f.name].trim() : form[f.name];
      }
    }

    // Auto-generate kode_outlet jika menambah/menyimpan Master Outlet tanpa mengisi kode manual
    if (table === 'outlets' && !String(payload.kode_outlet || '').trim()) {
      const latestOutlets = db.getTable<Outlet>('outlets');
      payload.kode_outlet = generateAutoOutletCode(String(payload.nama_outlet || 'Outlet'), latestOutlets);
    }

    if (editId) {
      db.updateRow(table, editId, payload);
      showToast('Data berhasil diperbarui!');
    } else {
      db.insertRow(table, payload);
      showToast('Data baru berhasil disimpan!');
    }

    setModalOpen(false);
    loadData();
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    db.deleteRow(table, deleteId);
    setDeleteId(null);
    showToast('Data berhasil dihapus!');
    loadData();
  };

  const toggleActive = (row: any) => {
    if (!('status_aktif' in row)) return;
    const next = row.status_aktif === 'Aktif' ? 'Nonaktif' : 'Aktif';
    db.updateRow(table, row.id, { status_aktif: next });
    loadData();
  };

  // Filter & Search
  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      // Outlet filter
      if (filterOutletCode && filterOutletCode !== 'ALL' && 'kode_outlet' in r) {
        if (r.kode_outlet !== filterOutletCode) return false;
      }
      // Text search
      if (!search.trim()) return true;
      const haystack = JSON.stringify(r).toLowerCase();
      return haystack.includes(search.toLowerCase());
    });
  }, [rows, filterOutletCode, search]);

  // Sort
  const sortedRows = useMemo(() => {
    if (!sortCol) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const valA = a[sortCol] ?? '';
      const valB = b[sortCol] ?? '';
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      return sortAsc
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [filteredRows, sortCol, sortAsc]);

  // Pagination
  const totalPages = Math.ceil(sortedRows.length / pageSize) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const handleSort = (colKey: string) => {
    if (sortCol === colKey) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(colKey);
      setSortAsc(true);
    }
  };

  const exportCSV = () => {
    if (!rows.length) {
      showToast('Tidak ada data untuk diekspor.');
      return;
    }
    const keys = columns.map((c) => c.key);
    let csv = '\uFEFF' + columns.map((c) => `"${c.label}"`).join(',') + '\n';
    filteredRows.forEach((r) => {
      csv +=
        keys
          .map((k) => {
            const raw = Array.isArray(r[k]) ? r[k].join('; ') : String(r[k] ?? '');
            return `"${raw.replace(/"/g, '""')}"`;
          })
          .join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Export_${table}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File CSV berhasil diunduh!');
  };

  const renderBadge = (key: string, val: any) => {
    const s = val === null || val === undefined || String(val).trim() === '' ? '—' : String(val);
    if (key === 'status_aktif' || key === 'status') {
      if (s === 'Aktif' || s === 'Selesai') {
        return <span className="text-xs font-semibold text-emerald-700">{s}</span>;
      }
      if (s === 'Direncanakan' || s === 'Proses' || s === 'Dalam kajian') {
        return <span className="text-xs font-semibold text-amber-700">{s}</span>;
      }
      return <span className="text-xs font-medium text-[#5c534c]">{s}</span>;
    }
    if (key === 'prioritas') {
      if (s === 'Tinggi') {
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
            <Flame size={12} className="text-[#a63232]" />
            <span>Tinggi</span>
          </span>
        );
      }
      if (s === 'Sedang') return <span className="text-xs font-semibold text-amber-700">Sedang</span>;
      return <span className="text-xs font-medium text-[#5c534c]">Rendah</span>;
    }
    if (key === 'hasil') {
      if (s === 'Sesuai Standar') {
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={12} className="text-emerald-600" />
            <span>Sesuai Standar</span>
          </span>
        );
      }
      if (s === 'Perlu Perbaikan') {
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
            <AlertTriangle size={12} className="text-amber-600" />
            <span>Perlu Perbaikan</span>
          </span>
        );
      }
      return <span className="text-xs font-semibold text-rose-700">{s}</span>;
    }
    if (key === 'divisi') {
      return <span className="text-xs font-semibold text-[#3c342f]">{s}</span>;
    }
    return s;
  };

  return (
    <div className="bg-white rounded-2xl border border-black/8 p-4 sm:p-5 space-y-4">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1f1a17] text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 size={15} className="text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-black/8">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="w-9 h-9 bg-[#faf6f1] border border-black/8 rounded-xl flex items-center justify-center text-sm text-[#7a2426] shrink-0">
              {icon}
            </div>
          )}
          <div>
            <h2 className="font-bold text-base text-[#1f1a17] flex items-center gap-2">
              <span>{title}</span>
              <span className="text-xs font-mono font-semibold text-[#837971] tabular-nums">
                ({filteredRows.length})
              </span>
            </h2>
            {description && <p className="text-xs text-[#5c534c] mt-0.5">{description}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#837971]" size={14} />
            <input
              className="w-full min-h-[42px] sm:min-h-[40px] bg-white border border-black/10 rounded-xl pl-8 pr-8 py-1.5 text-base sm:text-xs text-[#1f1a17] placeholder:text-[#837971] focus:outline-none focus:border-[#7a2426] focus:ring-2 focus:ring-[#7a2426]/12"
              placeholder="Cari data..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCurrentPage(1);
                }}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#837971] hover:text-[#1f1a17] hover:bg-[#faf6f1] cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            onClick={exportCSV}
            title="Ekspor Data ke CSV"
            className="min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-[#3d3d3d] bg-white hover:bg-[#faf6f1] border border-black/10 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Download size={13} />
            <span className="hidden md:inline">CSV</span>
          </button>

          <button
            onClick={openAdd}
            className="min-h-[42px] sm:min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#7a2426] hover:bg-[#631c1e] text-white flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <Plus size={14} />
            <span>Tambah</span>
          </button>
        </div>
      </div>

      {/* Table Content */}
      {loading ? (
        <div className="py-12 text-center text-xs text-[#5c534c] flex flex-col items-center gap-2">
          <RefreshCw className="animate-spin text-[#7a2426]" size={20} />
          <span>Memuat data...</span>
        </div>
      ) : !filteredRows.length ? (
        <div className="hara-empty-state space-y-2.5">
          <p className="text-xs font-medium text-[#5c534c]">
            {search.trim()
              ? `Tidak ada data yang cocok dengan "${search.trim()}".`
              : 'Belum ada data tersedia pada daftar ini.'}
          </p>
          {search.trim() ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCurrentPage(1);
              }}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#7a2426] bg-white border border-[#7a2426]/25 hover:bg-[#7a2426]/6 cursor-pointer transition-colors"
            >
              Reset Pencarian
            </button>
          ) : (
            <button
              type="button"
              onClick={openAdd}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#7a2426] hover:bg-[#631c1e] cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <Plus size={13} />
              <span>Tambah Data Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black/8">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-[#faf6f1] text-[#5c534c] font-semibold text-xs border-b border-black/8">
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    onClick={() => handleSort(c.key)}
                    className="py-2.5 px-3.5 cursor-pointer hover:text-[#1f1a17] select-none whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{c.label}</span>
                      <ArrowUpDown size={11} className="text-[#837971]" />
                    </div>
                  </th>
                ))}
                <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6">
              {paginatedRows.map((r) => (
                <tr key={r.id} className="hover:bg-[#faf6f1] transition-colors">
                  {columns.map((c) => (
                    <td key={c.key} className="py-2.5 px-3.5 align-middle font-medium text-[#1f1a17] text-xs">
                      {c.render ? (
                        c.render(r[c.key], r)
                      ) : Array.isArray(r[c.key]) ? (
                        <div className="max-w-xs truncate" title={r[c.key].join(', ')}>
                          {r[c.key].join(', ')}
                        </div>
                      ) : (
                        renderBadge(c.key, r[c.key])
                      )}
                    </td>
                  ))}
                  <td className="py-2.5 px-3.5 text-right whitespace-nowrap align-middle">
                    <div className="flex items-center justify-end gap-1">
                      {customActions && customActions(r)}

                      <button
                        onClick={() => openEdit(r)}
                        aria-label="Edit Data"
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center hover:bg-[#fef3c7]/70 text-[#b45309] rounded-lg transition-colors cursor-pointer"
                        title="Edit Data"
                      >
                        <Edit3 size={14} />
                      </button>

                      {'status_aktif' in r && (
                        <button
                          onClick={() => toggleActive(r)}
                          aria-label={`Ubah Status (Saat ini: ${r.status_aktif})`}
                          className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                            r.status_aktif === 'Aktif'
                              ? 'hover:bg-[#faeeee] text-[#a63232]'
                              : 'hover:bg-[#d1fae5]/70 text-[#047857]'
                          }`}
                          title={`Ubah Status (Saat ini: ${r.status_aktif})`}
                        >
                          <Power size={14} />
                        </button>
                      )}

                      <button
                        onClick={() => setDeleteId(r.id)}
                        aria-label="Hapus Data"
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center hover:bg-[#faeeee] text-[#a63232] rounded-lg transition-colors cursor-pointer"
                        title="Hapus Data"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-xs text-[#5c534c] tabular-nums">
            Halaman <b className="text-[#1f1a17]">{currentPage}</b> dari <b className="text-[#1f1a17]">{totalPages}</b> ({filteredRows.length} entri)
          </div>
          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="min-h-[38px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-black/10 bg-white hover:bg-[#faf6f1] text-[#3d3d3d] disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft size={13} />
              <span>Sebelumnya</span>
            </button>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[38px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-black/10 bg-white hover:bg-[#faf6f1] text-[#3d3d3d] disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <span>Berikutnya</span>
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Form Edit / Add Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-[#1f1a17]/45 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[88vh] overflow-y-auto shadow-xl space-y-4 border border-black/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/8 pb-3">
              <h3 className="font-bold text-sm sm:text-base text-[#1f1a17] flex items-center gap-2">
                <span>{editId ? 'Edit' : 'Tambah'} {title}</span>
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#837971] hover:text-[#1f1a17] hover:bg-[#faf6f1] rounded-xl cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {fields.map((f) => (
                <div key={f.name}>
                  <label className="block font-semibold text-[#3d3d3d] mb-1 text-xs">
                    {f.label} {f.required && <span className="text-[#dc2626]">*</span>}
                  </label>

                  {f.type === 'outletName' ? (
                    <OutletNameCombobox
                      value={form[f.name] || ''}
                      valueMode="code"
                      outlets={outlets}
                      onChange={(code, meta) => {
                        setForm((prev) => ({ ...prev, [f.name]: code }));
                        if (meta?.created) {
                          setOutlets(db.getTable<Outlet>('outlets'));
                          showToast(`Outlet "${meta.outlet.nama_outlet}" otomatis terdaftar (Kode: ${meta.outlet.kode_outlet})`);
                        }
                      }}
                      placeholder={f.placeholder || 'Pilih atau ketik nama outlet (kode otomatis)...'}
                      size="sm"
                      allowCreateNew
                    />
                  ) : f.type === 'select' ? (
                    <ModernOptionSelector
                      value={form[f.name] || ''}
                      onChange={(val) => setForm({ ...form, [f.name]: val })}
                      options={f.options || []}
                      placeholder={`-- Pilih ${f.label} --`}
                      size="sm"
                    />
                  ) : f.type === 'textarea' || f.type === 'arrayLines' ? (
                    <textarea
                      className="w-full bg-white border border-black/10 rounded-xl p-3 text-base sm:text-xs text-[#1f1a17] focus:outline-none focus:border-[#7a2426] focus:ring-2 focus:ring-[#7a2426]/12"
                      rows={f.type === 'arrayLines' ? 3 : 2.5}
                      placeholder={f.type === 'arrayLines' ? 'Tuliskan satu item per baris...' : f.placeholder}
                      value={form[f.name] || ''}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="w-full min-h-[42px] sm:min-h-[38px] bg-white border border-black/10 rounded-xl px-3 py-2 text-base sm:text-xs text-[#1f1a17] focus:outline-none focus:border-[#7a2426] focus:ring-2 focus:ring-[#7a2426]/12"
                      type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                      placeholder={f.placeholder}
                      value={form[f.name] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (table === 'outlets' && f.name === 'kode_outlet') {
                          setManualCodeTouched(val.trim().length > 0);
                          setForm((prev) => ({ ...prev, kode_outlet: val }));
                        } else if (table === 'outlets' && f.name === 'nama_outlet' && !editId && !manualCodeTouched) {
                          const autoCode = val.trim() ? generateAutoOutletCode(val, outlets) : '';
                          setForm((prev) => ({ ...prev, nama_outlet: val, kode_outlet: autoCode }));
                        } else {
                          setForm((prev) => ({ ...prev, [f.name]: val }));
                        }
                      }}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-black/8">
              <button
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-[#3d3d3d] bg-white hover:bg-[#faf6f1] border border-black/10 cursor-pointer"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </button>
              <button
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold bg-[#7a2426] hover:bg-[#631c1e] text-white cursor-pointer flex items-center gap-1.5 transition-colors"
                onClick={save}
              >
                <Save size={13} />
                <span>Simpan Data</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-[#1f1a17]/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center shadow-xl space-y-4 border border-black/10">
            <div className="w-11 h-11 bg-[#faeeee] text-[#a63232] rounded-xl flex items-center justify-center mx-auto border border-[#a63232]/15">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#1f1a17]">Konfirmasi Hapus Data</h4>
              <p className="text-xs text-[#5c534c] mt-1">
                Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                className="flex-1 min-h-[40px] py-2 px-3 rounded-xl border border-black/10 text-xs font-semibold text-[#3d3d3d] bg-white hover:bg-[#faf6f1] cursor-pointer"
                onClick={() => setDeleteId(null)}
              >
                Batal
              </button>
              <button
                className="flex-1 min-h-[40px] py-2 px-3 rounded-xl bg-[#a63232] hover:bg-[#8c2727] text-xs font-semibold text-white cursor-pointer transition-colors"
                onClick={confirmDelete}
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
