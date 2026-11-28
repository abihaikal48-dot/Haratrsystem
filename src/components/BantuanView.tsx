import React, { useMemo, useState } from 'react';
import {
  HelpCircle, Search, GraduationCap, ClipboardCheck, Users, Smartphone,
  RefreshCw, ShieldCheck, BookOpen, ChevronDown, CheckCircle2, Clock,
  Target, Store, Key, FileSpreadsheet, AlertCircle
} from 'lucide-react';
import { PageHeaderBanner } from './PageHeaderBanner';

type HelpCategory = 'panduan' | 'onboarding' | 'training' | 'akun_sync' | 'faq';

interface FaqItem {
  id: string;
  category: HelpCategory;
  question: string;
  answer: string;
  tags: string[];
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'onboarding',
    question: 'Bagaimana rumus penilaian Praktik Produk Onboarding?',
    answer:
      'Penilaian Praktik Produk menggunakan standar bobot 50/30/20: Prosedur Kerja SOP (50%), Ketepatan Waktu Stopwatch SOS (30%), dan Pemahaman Knowledge SOP (20%). Ambang kelulusan (KKM) adalah 70. Jika kru melakukan pelanggaran titik kritis (food safety / bahan mentah), status otomatis menjadi Remedial meskipun total nilai ≥ 70.',
    tags: ['50/30/20', 'kkm 70', 'praktik', 'bobot', 'stopwatch'],
  },
  {
    id: 'faq-2',
    category: 'onboarding',
    question: 'Bagaimana cara membuat Batch baru dan menambahkan peserta kru?',
    answer:
      'Buka menu "Praktik & Batch Onboarding" lalu pilih tab "Batch Kru & Peserta". Klik tombol "Buka Batch Baru", isi nama batch dan tanggal pelaksanaan. Setelah batch aktif terpilih, Anda dapat menambahkan kru dari Master Kru atau melalui tombol "Tambah Peserta Manual" (otomatis tersimpan ke Master Kru dan tersinkron ke perangkat lain).',
    tags: ['batch', 'peserta', 'onboarding', 'tambah kru'],
  },
  {
    id: 'faq-3',
    category: 'onboarding',
    question: 'Apa bedanya Station 1 dan Station 2 di Catatan Trainer?',
    answer:
      'Catatan Trainer mengelompokkan observasi kebersihan individu dan kerjasama tim secara ringkas ke dalam Station 1 dan Station 2 sesuai penempatan kerja peserta saat praktik di Training Center. Semua catatan tersimpan otomatis per batch dan ikut tampil pada rekapitulasi.',
    tags: ['station 1', 'station 2', 'catatan trainer', 'kebersihan', 'kerjasama'],
  },
  {
    id: 'faq-4',
    category: 'onboarding',
    question: 'Bagaimana cara melihat grafik untuk semua outlet di Analitik Onboarding?',
    answer:
      'Buka tab "Analitik Onboarding" di dalam menu Praktik & Batch Onboarding. Gunakan bar filter di atas (Batch, Outlet, Kru, Produk SOP, Hari, Stasiun, dan Rentang Tanggal). Grafik outlet dan produk menampilkan seluruh data tanpa pemotongan — cukup gulir vertikal pada area grafik atau klik batang outlet/produk untuk langsung memfilter.',
    tags: ['analitik', 'outlet', 'grafik', 'filter', 'csv'],
  },
  {
    id: 'faq-5',
    category: 'training',
    question: 'Bagaimana kru mengerjakan Ujian Mandiri tanpa akun staf?',
    answer:
      'Di halaman awal Login (kanan atas) atau bagian bawah Sidebar, klik "Portal Ujian Kru Mandiri". Kru cukup memilih nama outlet, mengetik nama lengkap, dan memilih divisi (Kitchen, Geprek, Kasir, atau Helper). Hasil ujian otomatis tersimpan ke cloud dan muncul di menu Evaluasi & Ujian Kompetensi serta Dashboard Training.',
    tags: ['ujian kru', 'portal ujian', 'mandiri', 'divisi'],
  },
  {
    id: 'faq-6',
    category: 'akun_sync',
    question: 'Apakah data yang saya tambah/ubah langsung muncul di HP atau laptop trainer lain?',
    answer:
      'Ya. Setiap perubahan data (tambah, ubah, hapus batch, kru, penilaian, catatan, maupun akun) langsung diproses ke cloud Supabase dan disiarkan real-time ke perangkat lain. Anda juga dapat menekan tombol "Sinkron" di bar atas kapan saja untuk menarik pembaruan terbaru secara instan.',
    tags: ['sinkronisasi', 'multi device', 'cloud', 'supabase', 'hp', 'laptop'],
  },
  {
    id: 'faq-7',
    category: 'akun_sync',
    question: 'Bagaimana cara mengganti kata sandi atau mengelola akun pengguna?',
    answer:
      'Pengguna dapat mengganti sandi sendiri lewat tombol "Ubah kata sandi?" di halaman Login. Untuk Admin HQ, pembuatan akun baru, pengubahan peran (Trainer, Kepala Outlet, Area Supervisor, RnD, Admin), atau reset sandi dilakukan di menu "Manajemen Akun Pengguna" pada Sidebar.',
    tags: ['kata sandi', 'password', 'akun', 'admin', 'role'],
  },
  {
    id: 'faq-8',
    category: 'akun_sync',
    question: 'Bagaimana cara install Hara TROS agar bisa dibuka seperti aplikasi di HP/Laptop?',
    answer:
      'Di halaman awal Login (sebelum masuk), terdapat tombol "Install Hara TROS ke Perangkat". Di Android (Chrome) dan PC/Laptop (Chrome/Edge), cukup 1 klik untuk memasang ikon Hara TROS ke layar utama. Di iPhone/iPad (Safari), klik tombol tersebut untuk melihat panduan singkat Tambah ke Layar Utama (Share → Add to Home Screen).',
    tags: ['install', 'pwa', 'aplikasi', 'android', 'iphone', 'laptop'],
  },
];

export const BantuanView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<HelpCategory>('panduan');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (activeTab !== 'faq' && activeTab !== 'panduan' && item.category !== activeTab) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeTab, searchQuery]);

  return (
    <div className="space-y-6">
      <PageHeaderBanner
        category="PUSAT BANTUAN"
        title="Panduan Penggunaan Hara TROS"
        description="Dokumentasi operasional resmi untuk alur Onboarding, Penilaian Praktik 50/30/20, Ujian Kru Mandiri, Sinkronisasi Multi-Perangkat, dan Manajemen Akun."
        icon={<HelpCircle size={20} />}
        tabs={[
          { id: 'panduan', label: 'Panduan Cepat', icon: BookOpen },
          { id: 'onboarding', label: 'Onboarding & Praktik', icon: GraduationCap },
          { id: 'training', label: 'Ujian Kru & OJT', icon: Target },
          { id: 'akun_sync', label: 'Akun, Sync & Install', icon: Smartphone },
          { id: 'faq', label: 'Tanya Jawab (FAQ)', icon: HelpCircle, count: FAQ_ITEMS.length },
        ]}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as HelpCategory)}
      />

      {/* Global Search Bar for Help & FAQ */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (e.target.value.trim() && activeTab === 'panduan') {
                setActiveTab('faq');
              }
            }}
            placeholder="Cari panduan atau kendala... (contoh: KKM 70, batch, install app, sinkron, ganti sandi)"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#96171B] outline-none"
          />
        </div>
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer shrink-0"
          >
            Bersihkan
          </button>
        )}
      </div>

      {/* =====================================================================
          TAB 1: PANDUAN CEPAT (ALUR KERJA HARIAN)
          ===================================================================== */}
      {activeTab === 'panduan' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: '01',
                title: 'Pilih Cakupan Outlet',
                desc: 'Gunakan pemilih Outlet di bar atas (dilengkapi pencarian) untuk melihat data seluruh jaringan atau fokus ke satu cabang.',
                icon: Store,
              },
              {
                step: '02',
                title: 'Kelola Batch Onboarding',
                desc: 'Buat batch pelatihan baru, tambahkan kru peserta, pantau silabus 3 hari (10 sesi), dan catat absensi kelas.',
                icon: Users,
              },
              {
                step: '03',
                title: 'Uji Praktik & Catatan',
                desc: 'Nilai praktik produk SOP (50/30/20 KKM 70) dengan stopwatch, lalu lengkapi Catatan Trainer Station 1 & 2.',
                icon: ClipboardCheck,
              },
              {
                step: '04',
                title: 'Analitik & Cetak Rapor',
                desc: 'Pantau seluruh outlet di Dashboard & Analitik Onboarding, ekspor CSV/Google Sheet, atau cetak PDF rapor kru.',
                icon: FileSpreadsheet,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.step}
                  className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-xl bg-red-50 text-[#96171B] border border-red-100 flex items-center justify-center">
                      <Icon size={17} />
                    </span>
                    <span className="font-mono text-xs font-black text-slate-300">LANGKAH {card.step}</span>
                  </div>
                  <h3 className="font-['Outfit'] font-bold text-sm text-slate-900">{card.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Standard Scoring Reference Card */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <CheckCircle2 size={17} className="text-[#96171B]" />
              <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                Standar Penilaian Baku HARA Chicken (KKM 70)
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-red-50/60 border border-red-100 space-y-1.5">
                <div className="font-bold text-[#96171B]">1. Prosedur Kerja SOP · Bobot 50%</div>
                <p className="text-slate-600 leading-relaxed">
                  Kepatuhan urutan langkah kerja, takaran/gramatur, suhu penggorengan, dan kebersihan penyajian.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-100 space-y-1.5">
                <div className="font-bold text-amber-900">2. Waktu Stopwatch SOS · Bobot 30%</div>
                <p className="text-slate-600 leading-relaxed">
                  Kecepatan eksekusi dibanding target durasi baku SOP masing-masing menu/produk.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 space-y-1.5">
                <div className="font-bold text-blue-900">3. Knowledge SOP · Bobot 20%</div>
                <p className="text-slate-600 leading-relaxed">
                  Pemahaman standar bahan, masa simpan FIFO, dan troubleshooting dasar produk.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <span className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                Grade A (Mahir): ≥ 85
              </span>
              <span className="px-3 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                Grade B (Lulus KKM): 70 – 84.9
              </span>
              <span className="px-3 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 font-bold">
                Remedial: &lt; 70 atau Gagal Titik Kritis
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: ONBOARDING & PRAKTIK
          ===================================================================== */}
      {activeTab === 'onboarding' && (
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
            <GraduationCap size={18} className="text-[#96171B]" />
            <span>Alur Kerja Modul Praktik &amp; Batch Onboarding</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900">A. Silabus &amp; Batch Kru</div>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-600 leading-relaxed">
                <li><strong>Silabus 3 Hari (10 Sesi / 25 Jam):</strong> Gunakan filter Hari 1–3 untuk meninjau materi &amp; detail SOP tiap sesi.</li>
                <li><strong>Batch Kru &amp; Peserta:</strong> Ideal 11–17 peserta per batch. Anda dapat menambah kru dari Master Kru atau input manual pengganti.</li>
                <li><strong>Unduh PDF Batch:</strong> Ekspor daftar peserta, absensi, dan ringkasan batch kapan saja.</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900">B. Penilaian Praktik, Catatan &amp; Rekap</div>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-600 leading-relaxed">
                <li><strong>Pemilih Batch Tunggal:</strong> Pilih batch sekali di bar atas, maka Praktik Produk, Catatan Trainer, dan Rekapitulasi Nilai otomatis tersinkron.</li>
                <li><strong>Catatan Trainer:</strong> Pilih <strong>Station 1</strong> atau <strong>Station 2</strong> untuk mencatat kebersihan individu dan kerjasama tim.</li>
                <li><strong>Analitik Onboarding:</strong> Filter berdasarkan Batch, Outlet, Kru, Produk, Stasiun, atau Tanggal untuk menganalisis performa seluruh outlet.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: UJIAN KRU & OJT
          ===================================================================== */}
      {activeTab === 'training' && (
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
            <Target size={18} className="text-blue-700" />
            <span>Panduan Portal Ujian Kru Mandiri &amp; Monitoring OJT 30 Hari</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-2">
              <div className="font-bold text-blue-950">Portal Ujian Kru Mandiri (Tanpa Login)</div>
              <ol className="list-decimal pl-4 space-y-1.5 text-slate-700 leading-relaxed">
                <li>Buka halaman Login lalu klik <strong>Portal Ujian Kru Mandiri</strong> di kanan atas.</li>
                <li>Pilih <strong>Outlet</strong> penempatan, masukkan <strong>Nama Lengkap Kru</strong>, dan pilih <strong>Divisi</strong>.</li>
                <li>Kerjakan soal hingga selesai lalu klik Kirim. Skor otomatis tampil dan tersimpan ke database HQ.</li>
              </ol>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900">Monitoring OJT 30 Hari &amp; TNA</div>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-600 leading-relaxed">
                <li>Pantau perkembangan kru baru di outlet selama 30 hari pertama pada menu <strong>Monitoring Training Kru</strong>.</li>
                <li>Catat gap kompetensi dan susun jadwal pendampingan pada menu <strong>TNA &amp; Rencana Training</strong>.</li>
                <li>Seluruh data ujian &amp; OJT terpisah rapi pada tab <strong>Training &amp; OJT</strong> di Dashboard Utama.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: AKUN, SINKRONISASI & INSTALL APLIKASI
          ===================================================================== */}
      {activeTab === 'akun_sync' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center">
              <RefreshCw size={17} />
            </div>
            <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">Sinkronisasi Multi-Perangkat</h4>
            <p className="text-slate-600 leading-relaxed">
              Semua penambahan, perubahan, dan penghapusan data langsung dikirim ke cloud Supabase dan tampil di perangkat lain dalam hitungan detik. Tekan tombol <strong>Sinkron</strong> di bar atas untuk penyegaran manual.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-50 text-[#96171B] border border-red-100 flex items-center justify-center">
              <Smartphone size={17} />
            </div>
            <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">Install Hara TROS ke HP / Laptop</h4>
            <p className="text-slate-600 leading-relaxed">
              Buka halaman Login, lalu tekan <strong>Install Hara TROS</strong> di bawah tombol Masuk. Di Android &amp; Laptop pemasangan berjalan 1-klik; di iPhone (Safari) akan muncul panduan Tambah ke Layar Utama.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center">
              <Key size={17} />
            </div>
            <h4 className="font-['Outfit'] font-bold text-sm text-slate-900">Akun &amp; Kata Sandi</h4>
            <p className="text-slate-600 leading-relaxed">
              Gunakan <strong>Ubah kata sandi?</strong> di halaman Login untuk mengganti sandi akun sendiri. Admin HQ dapat menambah akun baru atau mengubah peran staf di menu <strong>Manajemen Akun Pengguna</strong>.
            </p>
          </div>
        </div>
      )}

      {/* =====================================================================
          FAQ ACCORDION (TAMPIL DI TAB FAQ & SEMUA TAB TERKAIT)
          ===================================================================== */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
            Pertanyaan yang Sering Diajukan ({filteredFaqs.length})
          </h3>
          <span className="text-[11px] text-slate-400">Klik pertanyaan untuk membuka jawaban</span>
        </div>

        {filteredFaqs.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <AlertCircle size={20} className="text-slate-300" />
            <span>Tidak ditemukan topik bantuan untuk "{searchQuery}".</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-2">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer group"
                  >
                    <span className="font-semibold text-xs sm:text-sm text-slate-900 group-hover:text-[#96171B] transition-colors">
                      {faq.question}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#96171B]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-3 pr-6 text-xs text-slate-600 leading-relaxed space-y-2">
                      <p>{faq.answer}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {faq.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-medium"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Support Footer Card */}
      <div className="rounded-2xl bg-slate-900 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
            <ShieldCheck size={14} /> Dukungan Operasional Hara TROS
          </div>
          <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
            Mengalami kendala teknis, lupa sandi akun, atau butuh penambahan outlet/materi SOP baru? Hubungi Tim Training &amp; Admin HQ di Kantor Lempongsari.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold shrink-0">
          <Clock size={14} className="text-amber-300" />
          <span>Training Center · Kantor Lempongsari</span>
        </div>
      </div>
    </div>
  );
};
