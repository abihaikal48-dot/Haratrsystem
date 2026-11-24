import { Outlet } from '../types';

/**
 * Daftar nama Kepala Outlet contoh bawaan sistem yang harus dibersihkan
 * agar tidak menampilkan nama fiktif sebelum diisi nama asli oleh tim operasional.
 */
export const PLACEHOLDER_KEPALA_OUTLET_NAMES = new Set<string>([
  'rian hidayat',
  'dewi lestari',
  'fajar nugroho',
  'andi wijaya',
  'hendra saputra',
  'rahmat hidayat',
  'tri wahyudi',
  'aris prasetyo',
  'agus riyadi',
  'dwi cahyono',
  'nur aisyah',
  'iqbal kurniawan',
  'budi santoso',
  'eko prasetyo',
  'hadi siswanto',
  'rizal fahmi',
  'yusuf maulana',
  'ahmad fauzi',
  'surya pratama',
  'wahyu nugroho',
  'dian permana',
  'dedy irawan',
  'wahid hasyim',
  'fajar sidik',
  'tri anggoro',
  'muhammad ilham',
  'danang wicaksono',
  'andhika raynaldi',
  'bayu nugraha',
  'tim operasional magelang',
  'tim operasional patangpuluhan',
  'tim operasional kadisoka',
  'tim operasional mayungan',
  'tim operasional krapyak',
  'tim operasional bantul niten',
  'tim operasional baki',
  'koordinator pooling hq',
  'haikal abi (lead trainer)',
  'store manager',
]);

export function isPlaceholderKepalaOutlet(name?: string | null): boolean {
  if (!name) return false;
  const clean = name.trim().toLowerCase();
  if (!clean || clean === '-' || clean === 'belum diisi') return true;
  if (PLACEHOLDER_KEPALA_OUTLET_NAMES.has(clean)) return true;
  if (clean.startsWith('tim operasional ')) return true;
  return false;
}

/**
 * Normalisasi nama singkat cabang (menghapus prefiks "Hara Chicken " jika ada).
 */
export function stripHaraPrefix(name: string): string {
  return name.replace(/^hara\s+chicken\s+/i, '').trim();
}

/**
 * Membuat kode outlet otomatis unik berdasarkan nama outlet.
 * Contoh: "Condongcatur" -> "HC-CDC01", "SPV Area" -> "HQ-SPV01".
 */
export function generateAutoOutletCode(
  namaOutlet: string,
  existingOutlets: Pick<Outlet, 'kode_outlet'>[] = []
): string {
  const cleaned = stripHaraPrefix(namaOutlet || '').trim();
  const existingSet = new Set(
    existingOutlets
      .map((o) => (o.kode_outlet || '').trim().toUpperCase())
      .filter(Boolean)
  );

  const lower = cleaned.toLowerCase();
  const isHqUnit =
    lower.includes('spv') ||
    lower.includes('kantor') ||
    lower.includes('hq') ||
    lower.includes('training center');
  const prefix = isHqUnit ? 'HQ' : 'HC';

  // Ambil huruf alfabet untuk singkatan 3 huruf yang mudah dibaca
  const words = cleaned
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !['jl', 'jalan', 'outlet', 'cabang', 'area', 'crew', 'tim'].includes(w.toLowerCase()));

  let abbr = '';
  if (words.length >= 3) {
    abbr = (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
  } else if (words.length === 2) {
    const w1 = words[0].replace(/[aeiou]/gi, '') || words[0];
    abbr = ((w1[0] || words[0][0]) + (words[0][1] || '') + words[1][0]).slice(0, 3).toUpperCase();
  } else if (words.length === 1) {
    const w = words[0].toUpperCase();
    if (w.length <= 3) {
      abbr = w;
    } else {
      const consonants = w[0] + w.slice(1).replace(/[AEIOU]/g, '');
      abbr = (consonants.length >= 3 ? consonants : w).slice(0, 3);
    }
  } else {
    abbr = 'OUT';
  }

  abbr = abbr.padEnd(3, 'X').slice(0, 3);

  for (let seq = 1; seq <= 99; seq++) {
    const candidate = `${prefix}-${abbr}${String(seq).padStart(2, '0')}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `${prefix}-${abbr}${Date.now().toString().slice(-3)}`;
}

/**
 * Format nama outlet baku saat membuat outlet baru dari input nama cabang.
 */
export function formatCanonicalOutletName(rawName: string): string {
  const trimmed = rawName.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('hara chicken') ||
    lower.startsWith('support ') ||
    lower.startsWith('crew support') ||
    lower.startsWith('tim ') ||
    lower.startsWith('spv') ||
    lower.startsWith('kantor ') ||
    lower.startsWith('hq ')
  ) {
    return trimmed;
  }
  return `Hara Chicken ${trimmed}`;
}

/**
 * Cari outlet berdasarkan nama cabang (penuh/singkat) atau kode outlet.
 */
export function findOutletByNameOrCode(
  input: string,
  outlets: Outlet[]
): Outlet | undefined {
  const q = (input || '').trim().toLowerCase();
  if (!q) return undefined;
  const qStripped = stripHaraPrefix(q).toLowerCase();

  return outlets.find((o) => {
    const code = (o.kode_outlet || '').trim().toLowerCase();
    const full = (o.nama_outlet || '').trim().toLowerCase();
    const short = stripHaraPrefix(full).toLowerCase();
    return code === q || full === q || short === q || short === qStripped;
  });
}

/**
 * Cari outlet dari input nama; jika belum ada di master, buat otomatis dengan kode sistem
 * dan Kepala Outlet dikosongkan ("").
 */
export function resolveOrCreateOutletByName(
  inputNameOrCode: string,
  existingOutlets: Outlet[],
  insertOutlet: (outlet: Outlet) => void
): { outlet: Outlet; created: boolean } {
  const trimmed = (inputNameOrCode || '').trim();
  const matched = findOutletByNameOrCode(trimmed, existingOutlets);
  if (matched) {
    return { outlet: matched, created: false };
  }

  const canonicalName = formatCanonicalOutletName(trimmed);
  const autoCode = generateAutoOutletCode(canonicalName, existingOutlets);
  const slug = autoCode.toLowerCase().replace(/[^a-z0-9]/g, '');

  const newOutlet: Outlet = {
    id: `out-${slug}-${Date.now().toString(36)}`,
    nama_outlet: canonicalName,
    kode_outlet: autoCode,
    alamat: '',
    kepala_outlet: '',
    area_supervisor: '',
    status_aktif: 'Aktif',
    created_at: new Date().toISOString(),
  };

  insertOutlet(newOutlet);
  return { outlet: newOutlet, created: true };
}

/**
 * Ambil label nama outlet ramah baca (tanpa memaksa tampil kode mentah).
 */
export function getReadableOutletName(
  kodeOrName: string | undefined,
  outlets: Outlet[]
): string {
  if (!kodeOrName) return '-';
  const matched = findOutletByNameOrCode(kodeOrName, outlets);
  if (matched) return matched.nama_outlet;
  return kodeOrName;
}
