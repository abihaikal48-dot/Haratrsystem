// Auto-generated verbatim from HARA Chicken Revisi v2 official instruments:
// 1. Lembar Uji Lisan Kru Training HARA Chicken Revisi v2 (38 Topik / 15 Aktif per Ujian, Skor Maks 75, Lulus >= 57 & 5 [K] >= 3)
// 2. Formulir Praktik Kru Training HARA Chicken Revisi v2 (97 Item / 7 Bagian, Lulus >= 75% item berlaku)

export type UjiLisanPaket = 'A' | 'B' | 'C';
export type UjiLisanKategoriKode = 'A' | 'B' | 'C' | 'D' | 'E';
export type PraktikBagianKode = '01' | '02' | '03' | '04' | '05' | '06' | '07';

export interface UjiLisanV2TopicDef {
  no: number;
  kategoriKode: UjiLisanKategoriKode;
  kategoriLabel: string;
  isWajibKritis: boolean;
  ujiBadge: string;
  paketTags: UjiLisanPaket[];
  topik: string;
  parameterKunci: string;
  pertanyaanPendalaman: string;
}

export interface UjiLisanV2CategoryDef {
  kode: UjiLisanKategoriKode;
  label: string;
  rentangNo: string;
  kuotaLabel: string;
  wajibCount: number;
  paketQuota: number;
  skorMaks: number;
  kritisNos: number[];
}

export interface PraktikOJTV2ItemDef {
  no: number;
  bagianKode: PraktikBagianKode;
  bagianLabel: string;
  subBagian: string | null;
  judul: string;
  deskripsi: string;
  isKhususExtra: boolean;
  isOpsionalAlat: boolean;
}

export interface PraktikOJTV2SectionDef {
  kode: PraktikBagianKode;
  label: string;
  targetItem: number;
}

export const UJI_LISAN_V2_META = {
  judul: 'LEMBAR UJI LISAN KRU TRAINING',
  subJudul: 'HARA Chicken — Uji Lisan SOP (15 Topik Sampling dari 38 Topik · Revisi v2)',
  totalTopikBank: 38,
  totalTopikUji: 15,
  skorMaks: 75,
  passingSkor: 57,
  passingPersen: 75,
  minSkorKritis: 3,
  kritisNos: [12, 14, 16, 33, 35] as number[],
  pengujiDefault: 'Haikal Abi Satrio',
  spvMengetahuiDefault: 'Andi Purnawan',
  aturanPelaksanaan:
    'Kru wajib mempelajari seluruh 38 topik. Saat ujian, tim penilai bebas menentukan Paket A, B, atau C yang digunakan (tanpa undian). Penguji menguji 15 topik yang terdiri dari: (1) 5 Topik Kritis [K] wajib (No. 12, 14, 16, 33, 35) dan (2) 10 Topik Paket sesuai kode [A] / [B] / [C] (2 topik di tiap Kategori A–E). Syarat Lulus: Skor minimal 57 / 75 (≥ 75%) dan seluruh 5 Topik [K] skor ≥ 3.',
};

export const UJI_LISAN_V2_RUBRIK_SKOR: { skor: number; label: string; kriteria: string }[] = [
  { skor: 1, label: 'Kurang Sekali', kriteria: "Tidak tahu / salah total." },
  { skor: 2, label: 'Kurang', kriteria: "Tahu sedikit; langkah atau angka kritis SOP masih salah." },
  { skor: 3, label: 'Cukup', kriteria: "Paham inti prosedur, tetapi masih perlu pancingan penguji." },
  { skor: 4, label: 'Standar Lulus', kriteria: "Benar, lengkap, dan mandiri sesuai SOP (Standar Lulus)." },
  { skor: 5, label: 'Sangat Baik', kriteria: "Memenuhi Skor 4 dan tepat menjawab pertanyaan pendalaman." },
];

export const UJI_LISAN_V2_CATEGORIES: UjiLisanV2CategoryDef[] = [
  { kode: 'A', label: 'Budaya Kerja, Penampilan & Menu', rentangNo: 'No. 1–11', kuotaLabel: '2 Paket (dari 11)', wajibCount: 0, paketQuota: 2, skorMaks: 10, kritisNos: [] },
  { kode: 'B', label: 'Keamanan Pangan, Suhu & Dapur', rentangNo: 'No. 12–19', kuotaLabel: '3 Wajib [K] + 2 Paket', wajibCount: 3, paketQuota: 2, skorMaks: 25, kritisNos: [12, 14, 16] },
  { kode: 'C', label: 'Minuman & Peralatan', rentangNo: 'No. 20–25', kuotaLabel: '2 Paket (dari 6)', wajibCount: 0, paketQuota: 2, skorMaks: 10, kritisNos: [] },
  { kode: 'D', label: 'Kebersihan, Sanitasi & K3', rentangNo: 'No. 26–33', kuotaLabel: '1 Wajib [K] + 2 Paket', wajibCount: 1, paketQuota: 2, skorMaks: 15, kritisNos: [33] },
  { kode: 'E', label: 'Stok, Keluhan & Tutup Outlet', rentangNo: 'No. 34–38', kuotaLabel: '1 Wajib [K] + 2 Paket', wajibCount: 1, paketQuota: 2, skorMaks: 15, kritisNos: [35] },
];

export const UJI_LISAN_V2_TOPICS: UjiLisanV2TopicDef[] = [
  {
    "no": 1,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "Profil & Tagline HARA Chicken",
    "parameterKunci": "",
    "pertanyaanPendalaman": "HARA = Harapan Rakyat. Pelopor ayam tepung krispi & geprek modern; tagline #BeneranDiGeprek.▸ Pendalaman: Mengapa ayam harus digeprek di cobek, bukan hanya dioles sambal?"
  },
  {
    "no": 2,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "Budaya Kerja H.A.R.A",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Halal, Amanah, Responsif, Adaptif beserta minimal 1 contoh perilaku kerja nyata untuk tiap nilai.▸ Pendalaman: Contoh sikap Responsif & Adaptif saat antrean kasir tiba-tiba penuh?"
  },
  {
    "no": 3,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "Jalur Koordinasi Operasional",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Kepala Outlet: operasional harian; SPV: pembinaan & jadwal; MO: keputusan operasional; CS Pusat: pesanan; HR/HC: kepegawaian.▸ Pendalaman: Jika alat utama rusak mendadak saat jam sibuk, lapor ke siapa dulu?"
  },
  {
    "no": 4,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "Standar Penampilan & Atribut Kru",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Kuku pendek tanpa cat, rambut rapi tertutup topi/jilbab sport hitam (Senin–Kamis & Minggu), tanpa aksesori (kecuali jam tangan & cincin nikah), apron sesuai posisi; nametag kiri; dilarang celana kargo/plisket; seragam Sen–Sel Merah, Rab–Kam & Min Kuning, Jum–Sab Batik.▸ Pendalaman: Mengapa kru dapur/kasir dilarang memakai cincin permata atau cat kuku?"
  },
  {
    "no": 5,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "Potongan Ayam & Ketersediaan Warmer",
    "parameterKunci": "",
    "pertanyaanPendalaman": "4 potongan: dada, paha atas, paha bawah, sayap. Saat taking order wajib sebut hanya potongan yang ready di warmer.▸ Pendalaman: Tamu datang saat ayam hanya ready dada & sayap, bagaimana kalimat pembukamu?"
  },
  {
    "no": 6,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "Menu Best Seller & Menu Baru",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Geprek Krisbar, Sambal Daun Jeruk, Indomie Geprek, Sambal Matah, Hot Nashville, serta Saus Mentai & Saus Ayoli.▸ Pendalaman: Pelanggan baru bingung memilih menu, bagaimana cara menawarkan best seller?"
  },
  {
    "no": 7,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "SOP Penyajian Saus Mentai",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Saus dituang di atas ayam krispi/geprek, dibakar gas torch hingga kecokelatan merata, wajib angkat pakai 2 solet; simpan showcase maks 5 hari.▸ Pendalaman: Mengapa ayam mentai wajib diangkat pakai 2 solet dan bagaimana tanda saus mentai sudah matang dibakar?"
  },
  {
    "no": 8,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "SOP Penyajian Saus Ayoli",
    "parameterKunci": "",
    "pertanyaanPendalaman": "1 cup saus = chili oil + mayones, wajib diaduk rata pakai garpu; disajikan campur atau pisah; masa simpan showcase maks 5 hari.▸ Pendalaman: Apa beda teknik saji Mentai vs Ayoli jika tamu minta saus Ayoli dipisah?"
  },
  {
    "no": 9,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "Konfirmasi Level Cabai & Geprek Pisah",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Cabai 0 wajib konfirmasi cobek bekas cabai atau tunggu dicuci bersih; geprek pisah wajib tanya ayam tetap digeprek atau utuh.▸ Pendalaman: Tamu pesan untuk anak kecil (cabai 0), apa risiko jika tidak konfirmasi cobek?"
  },
  {
    "no": 10,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "Standar Estimasi Waktu Tunggu",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Nasgor ±12 menit, Indomie ±10 menit, Kentang ±10 menit, Telur ±10 menit, Ayam ulang ±20 menit, Nasi ±35 menit, Extra ±10 menit, Krisbar/Moza ±5 menit.▸ Pendalaman: Tamu pesan Nasgor + Kentang bersamaan saat ramai, berapa estimasi yang diinfokan?"
  },
  {
    "no": 11,
    "kategoriKode": "A",
    "kategoriLabel": "Budaya Kerja, Penampilan & Menu",
    "isWajibKritis": false,
    "ujiBadge": "[B/C]",
    "paketTags": [
      "B",
      "C"
    ],
    "topik": "Etika Komunikasi Ketersediaan Produk",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Gunakan kalimat positif “Ayam habis” (bukan “kosong”) dan “Outlet tutup” (bukan “habis”); tawarkan pengganti atas persetujuan tamu.▸ Pendalaman: Stok ayam habis pukul 19.00 dan goreng ulang 20 menit, bagaimana kalimat ke tamu?"
  },
  {
    "no": 12,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": true,
    "ujiBadge": "Wajib",
    "paketTags": [],
    "topik": "[K] 5 Kategori Suhu & Titik Kritis",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Freezer −18°C; Showcase skala 3 (0–4°C); Zona bahaya bakteri 6–60°C (cepat berkembang 20–40°C); Minyak fryer 160°C (150°C untuk AU/kulit/extra); Api kompor 175°C.▸ Pendalaman: Apa dampak pada ayam jika digoreng di bawah 150°C atau di atas 170°C?"
  },
  {
    "no": 13,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "Prinsip FIFO, FEFO & Penyimpanan",
    "parameterKunci": "",
    "pertanyaanPendalaman": "FIFO (masuk dulu keluar dulu) & FEFO (kedaluwarsa dekat dipakai dulu); wajib label tanggal; tidak menyentuh lantai; jarak pendingin ke dinding 16 cm.▸ Pendalaman: Ada bahan masuk kemarin tetapi masa expired-nya lebih dekat dari stok lama, pakai mana?"
  },
  {
    "no": 14,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": true,
    "ujiBadge": "Wajib",
    "paketTags": [],
    "topik": "[K] Thawing Ayam & Penyimpanan Mozzarella",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Thawing ayam di rak bawah chiller skala 3 (maks 6 jam suhu ruang, baskom 12 kg); dilarang rendam air/bekukan ulang. Mozzarella pipih di showcase; dilarang cairkan di magicom/warmer/air panas.▸ Pendalaman: Stok ayam cair menipis saat jam sibuk, mengapa tetap dilarang merendam ayam beku di air?"
  },
  {
    "no": 15,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "SOP Menanak Nasi (Rice Cooker Gas)",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Maks 6 cup Miyako (cuci min 3x); rasio air 3:4, 4:5, 5:6, 6:8; tekan tombol kiri (api kecil) dulu baru COOK kanan; diamkan 15 menit setelah matang (maks 30 menit).▸ Pendalaman: Apa akibatnya jika tombol COOK ditekan tanpa menekan tombol kiri atau dibuka sebelum 15 menit?"
  },
  {
    "no": 16,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": true,
    "ujiBadge": "Wajib",
    "paketTags": [],
    "topik": "[K] SOP Penepungan & Goreng Ayam",
    "parameterKunci": "",
    "pertanyaanPendalaman": "2x dusting tanpa diremas keras; goyang keranjang tiap 3 menit; goreng 12 menit suhu 160°C (kapasitas 2–3 kg); angkat pakai penjepit; AU (ditepuk, balik menit ke-6 & akan diangkat) & kulit suhu 150°C selama 12 menit.▸ Pendalaman: Bagaimana teknik goreng batch kecil ½–1 kg pada suhu 150°C bila minyak berasap?"
  },
  {
    "no": 17,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "SOP Nasi Goreng & Telur Dadar",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Timbang nasi 170 gr & bumbu ECO 20 gr, minyak 15 ml, mix sayur 30 gr; tumis sayur & bumbu, masak api besar (tanpa minyak wijen); + 2 irisan timun / telur dadar (minyak 50 ml).▸ Pendalaman: Mengapa nasi & bumbu ECO wajib ditimbang dan dimasak dengan api besar?"
  },
  {
    "no": 18,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": false,
    "ujiBadge": "[A/B]",
    "paketTags": [
      "A",
      "B"
    ],
    "topik": "Standar Porsi Menu Pendamping & Extra",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Kulit 1 porsi mentah 50 gr → matang 60 gr (order 500 gr); kentang 100 gr (bumbu 2,5 gr, goreng 5–7 menit); jamur enoki 50 gr (goreng 3 menit); terong 10 irisan/porsi (marinasi 10 menit, goreng 5 menit); timun 2 irisan.▸ Pendalaman: Berapa porsi hasil pembagian 1 pack kentang 2 kg dan 1 bungkus enoki 100 gr?"
  },
  {
    "no": 19,
    "kategoriKode": "B",
    "kategoriLabel": "Keamanan Pangan, Suhu & Dapur",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "Takaran & Hasil Resep 3 Jenis Sambal",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Takaran 30 gr/cup. Matah = 10 cup Jogja / 5 cup Klaten; Daun Jeruk = 10 cup (wajib buang tulang daun); Bawang = 6 cup (wajib uleg batu, dilarang blender).▸ Pendalaman: Mengapa Sambal Bawang dilarang diblender dan tulang daun jeruk wajib dibuang?"
  },
  {
    "no": 20,
    "kategoriKode": "C",
    "kategoriLabel": "Minuman & Peralatan",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "SOP Pembuatan Es Teh Batch (8 L & 10 L)",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Teh 80 gr, gula 1 kg, air total 8 L (rebus 4 L, seduh tertutup 20 menit, saring 2 tahap, tambah 4 L air matang). Extra dine-in total 10 L; take away 8 L. Saji 200 ml/cup.▸ Pendalaman: Mengapa panci teh wajib ditutup rapat 20 menit saat penyeduhan dan disaring 2 tahap?"
  },
  {
    "no": 21,
    "kategoriKode": "C",
    "kategoriLabel": "Minuman & Peralatan",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "SOP Milkshake (Coklat / Vanilla / Strawberry)",
    "parameterKunci": "",
    "pertanyaanPendalaman": "1 bungkus bubuk, gula 30 gr, susu UHT 150 ml, es batu 4–5 butir. Blender halus; sajikan cup 14 oz (take away) atau gelas plinser (dine-in).▸ Pendalaman: Apa dampak jika es batu lebih dari 5 butir atau kurang dari 4 butir saat diblender?"
  },
  {
    "no": 22,
    "kategoriKode": "C",
    "kategoriLabel": "Minuman & Peralatan",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "SOP Pembuatan Es Susu Coklat",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Bubuk coklat 46 gr dilarutkan dengan 100 ml air panas hingga rata, tambah 100 ml air biasa, aduk sempurna sebelum ditambah es batu.▸ Pendalaman: Mengapa bubuk coklat wajib dilarutkan air panas dulu sebelum diberi air biasa & es?"
  },
  {
    "no": 23,
    "kategoriKode": "C",
    "kategoriLabel": "Minuman & Peralatan",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "SOP Minuman Orange (Batch 10 Cup)",
    "parameterKunci": "",
    "pertanyaanPendalaman": "1 resep bubuk Orange dilarutkan dengan 2 L air (1 L air panas diaduk rata lalu ditambah 1 L air galon); takaran saji 200 ml/cup.▸ Pendalaman: Mengapa bubuk Orange dilarutkan dulu dengan 1 L air panas sebelum ditambah 1 L air galon?"
  },
  {
    "no": 24,
    "kategoriKode": "C",
    "kategoriLabel": "Minuman & Peralatan",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "Standar Penyimpanan & Masa Simpan Minuman",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Masa simpan teh maks 12 jam; sisa wajib disimpan dalam teko tertutup di showcase (dilarang di dalam cup). Wajib beri label jam buat & batas pakai.▸ Pendalaman: Mengapa sisa teh tidak boleh disimpan dalam gelas cup yang sudah di-seal di showcase?"
  },
  {
    "no": 25,
    "kategoriKode": "C",
    "kategoriLabel": "Minuman & Peralatan",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "SOP Pengoperasian & Perawatan Cup Sealer",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Bersihkan elemen pemanas; tekan ON & atur suhu 160°C (tunggu indikator hijau ke merah tanda siap pakai); beri pelumas tuas 1x/minggu.▸ Pendalaman: Jika plastik lid cup sealer tidak menempel rapat/bocor, bagian mana yang harus dicek?"
  },
  {
    "no": 26,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "Pembagian Fungsi 4 Jenis Lap Resmi",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Kanebo: khusus piring/alat makan; Lap Oranye: meja tamu, kaca & kursi; Lap Basah Kotak: meja dapur, geprek, minuman & fryer; Lap Kering Kotak: khusus tangan saat dusting.▸ Pendalaman: Apa risiko kontaminasi jika Lap Basah Kotak dapur dipakai mengelap piring makan?"
  },
  {
    "no": 27,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "4 Cairan Pembersih AMRI & Fungsinya",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Handsoap: cuci tangan wastafel; Sabun Cuci Piring: alat makan/masak; Pembersih Kaca: meja, kaca, warmer & area geprek; Pembersih Kerak: angkat kerak membandel piring/alat.▸ Pendalaman: Cairan apa yang dipakai membersihkan kaca warmer dan mana yang dilarang terkena lampu?"
  },
  {
    "no": 28,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "SOP Cuci Alat Makan & Larangan Busa Kawat",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Buang sisa makanan → gosok spons kasar & sabun → bilas air mengalir → keringkan Kanebo bersih. Dilarang mencuci wadah magicom, slow cooker & teflon pakai busa kawat.▸ Pendalaman: Mengapa panci magicom, keramik slow cooker, dan teflon dilarang digosok busa kawat?"
  },
  {
    "no": 29,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "SOP Kuras Minyak & Cuci Besar Deep Fryer",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Kuras minyak tiap 16–20 kg ayam / ganti shift (minyak hangat, sepatu non-karet & celemek, endapkan 30 menit). Rebus 18 L air untuk cuci kerak (2 minggu sekali ramai / 1 bulan sepi).▸ Pendalaman: Mengapa kuras minyak tidak boleh saat mendidih maupun saat sudah dingin membeku?"
  },
  {
    "no": 30,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "Jadwal & Frekuensi Kebersihan Area Outlet",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Area depan tiap 1 jam; dapur setiap selesai produksi; rak bahan baku / gudang tiap shift; peralatan langsung dicuci seusai pakai; toilet & musholla tiap 2 jam.▸ Pendalaman: Bagaimana cara menjaga kebersihan area depan tiap 1 jam saat banyak tamu makan?"
  },
  {
    "no": 31,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "SOP Clean Up Meja, Menyapu & Mengepel",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Clean up meja segera setelah tamu pergi; menyapu dari sudut terluar (jangan ganggu tamu); mengepel dari bagian terdalam mundur ke pintu keluar.▸ Pendalaman: Jika ada kuah tumpah di lantai dekat meja tamu, apa langkah pertama sebelum mengepel?"
  },
  {
    "no": 32,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": false,
    "ujiBadge": "[A/B]",
    "paketTags": [
      "A",
      "B"
    ],
    "topik": "Pengelolaan Sampah & General Cleaning",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Pisah sampah organik & anorganik tertutup, kosongkan min pagi & malam, cuci tempat sampah harian. General cleaning 2x/bulan (ramai) / 1x/bulan (sepi) + foto before–after.▸ Pendalaman: Mengapa tempat sampah wajib tertutup & dicuci harian, dan area mana saja yang dibersihkan saat general cleaning?"
  },
  {
    "no": 33,
    "kategoriKode": "D",
    "kategoriLabel": "Kebersihan, Sanitasi & K3",
    "isWajibKritis": true,
    "ujiBadge": "Wajib",
    "paketTags": [],
    "topik": "[K] Standar K3 & Penanganan Darurat",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Wajib APD (celemek, penutup kepala, sepatu antiselip). Kebakaran minyak dilarang disiram air; beri peringatan, evakuasi, gunakan APAR ke sumber api bawah; listrik korslet matikan sumber; cedera ringan P3K / berat ke klinik. Genset: wajib matikan sekring PLN dulu.▸ Pendalaman: Mengapa minyak terbakar dilarang disiram air dan mengapa sekring PLN wajib turun sebelum nyala genset?"
  },
  {
    "no": 34,
    "kategoriKode": "E",
    "kategoriLabel": "Stok, Keluhan & Tutup Outlet",
    "isWajibKritis": false,
    "ujiBadge": "[A]",
    "paketTags": [
      "A"
    ],
    "topik": "Konsep & Satuan Hitung Stock Opname",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Stok Awal + Masuk − Keluar = Sisa Akhir. 1 kg ayam marinasi = 10 pcs; ayam utuh = per ekor; kulit 1 pack  = 10 bks; jamur 1 bks = 2 porsi; sambal = per cup; tisu = per pack; plastik = per pcs.▸ Pendalaman: Beli dada 10 pack & sayap 5 pack, sisa akhir dada 1 kg & sayap 2 pack: berapa pcs yang terjual?"
  },
  {
    "no": 35,
    "kategoriKode": "E",
    "kategoriLabel": "Stok, Keluhan & Tutup Outlet",
    "isWajibKritis": true,
    "ujiBadge": "Wajib",
    "paketTags": [],
    "topik": "[K] Pemisahan Produk Sisa Layak Jual vs Tarik",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Bisa dijual lagi (sesuai batas waktu, suhu & label): kulit, jamur, terong, spinach, scramble, nasi putih, sambal cup, teh, orange, lemon tea. Dilarang dijual lagi: ayam krispi matang & tepung krispi sisa.▸ Pendalaman: Mengapa ayam krispi matang sisa semalam tidak boleh dihangatkan untuk dijual besok?"
  },
  {
    "no": 36,
    "kategoriKode": "E",
    "kategoriLabel": "Stok, Keluhan & Tutup Outlet",
    "isWajibKritis": false,
    "ujiBadge": "[B]",
    "paketTags": [
      "B"
    ],
    "topik": "SOP Timbang & Terima Tabung Gas LPG 3 Kg",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Wajib ditimbang di timbangan 150 kg: berat kosong 5 kg, isi penuh 8 kg, batas minimal diterima 7,8 kg; beri label tanggal datang & identitas tabung.▸ Pendalaman: Jika kurir mengantar tabung gas LPG 3 kg dengan berat 7,6 kg, apa tindakan kru?"
  },
  {
    "no": 37,
    "kategoriKode": "E",
    "kategoriLabel": "Stok, Keluhan & Tutup Outlet",
    "isWajibKritis": false,
    "ujiBadge": "[C]",
    "paketTags": [
      "C"
    ],
    "topik": "Penanganan Keluhan Pelanggan (Tipe A vs B)",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Tipe A (salah pesanan/gosong/basi): minta maaf tulus, segera ganti produk baru (dilarang tolak ganti ayam krn nota/takut void) & catat di Kartu Keluhan. Tipe B (pesanan lama/kebersihan/sikap): minta maaf, catat & lapor SPV/MO.▸ Pendalaman: Tamu komplain ayam terasa gosong dan pelayanan lambat sekaligus, bagaimana urutannya?"
  },
  {
    "no": 38,
    "kategoriKode": "E",
    "kategoriLabel": "Stok, Keluhan & Tutup Outlet",
    "isWajibKritis": false,
    "ujiBadge": "[A/B/C]",
    "paketTags": [
      "A",
      "B",
      "C"
    ],
    "topik": "Prosedur Keamanan Tutup Outlet & Promo",
    "parameterKunci": "",
    "pertanyaanPendalaman": "Pastikan kompor, gas portable & torch mati (nol bau gas), cabut listrik alat non-pendingin, kunci pintu & cash drawer (cek 2x). Materi promo pasang maks H-1 & lepas saat selesai.▸ Pendalaman: Alat listrik apa yang tetap menyala saat tutup toko dan mana yang wajib dicabut?"
  }
];

/**
 * Mengembalikan tepat 15 nomor topik aktif (5 Wajib [K] + 10 Paket, tepat 2 per kategori A–E)
 * untuk paket A, B, atau C sebagai default pemilihan penguji.
 */
export function getDefaultTopicNosForPaket(paket: UjiLisanPaket): number[] {
  const selected: number[] = [];
  for (const cat of UJI_LISAN_V2_CATEGORIES) {
    const catTopics = UJI_LISAN_V2_TOPICS.filter((t) => t.kategoriKode === cat.kode);
    const wajib = catTopics.filter((t) => t.isWajibKritis).map((t) => t.no);
    const paketCandidates = catTopics
      .filter((t) => !t.isWajibKritis && t.paketTags.includes(paket))
      .map((t) => t.no);
    selected.push(...wajib, ...paketCandidates.slice(0, cat.paketQuota));
  }
  return selected.sort((a, b) => a - b);
}

export const PRAKTIK_OJT_V2_META = {
  judul: 'FORMULIR PRAKTIK KRU TRAINING',
  subJudul: 'HARA Chicken — Ceklis Praktik Kerja (OJT) · 97 Item · Revisi v2',
  totalItem: 97,
  passingPersen: 75,
  verifikatorDefault: 'Haikal Abi Satrio',
  ketentuanCeklis:
    'Formulir ini digunakan untuk memverifikasi penguasaan praktik kerja kru setelah menyelesaikan masa onboarding. Kolom Ceklis (✓) dicentang apabila kru telah mampu mengerjakan kegiatan secara mandiri sesuai standar SOP di bawah verifikasi Kepala Outlet / Supervisor, disertai pengisian Tanggal pelaksanaan dan Paraf penilai. Untuk kegiatan/menu yang tidak tersedia di outlet penempatan, beri tanda N/A beserta alasannya pada kolom Ket. / N/A.',
};

export const PRAKTIK_OJT_V2_SECTIONS: PraktikOJTV2SectionDef[] = [
  { kode: '01', label: 'Produk & Menu', targetItem: 29 },
  { kode: '02', label: 'Minuman', targetItem: 4 },
  { kode: '03', label: 'Pelayanan Pelanggan', targetItem: 10 },
  { kode: '04', label: 'Buka, Ganti Shift & Tutup Outlet', targetItem: 14 },
  { kode: '05', label: 'Perawatan Peralatan', targetItem: 16 },
  { kode: '06', label: 'Stock Opname', targetItem: 7 },
  { kode: '07', label: 'Kebersihan & K3', targetItem: 17 },
];

export const PRAKTIK_OJT_V2_ITEMS: PraktikOJTV2ItemDef[] = [
  {
    "no": 1,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "A. Produksi Dasar & Goreng Ayam (6 Item)",
    "judul": "Menanak Nasi (Rice Cooker Gas)",
    "deskripsi": "Beras maks 6 cup (cuci min 3x); rasio air 3:4, 4:5, 5:6, 6:8; tekan tombol untuk api kecil dulu, lalu tombol api besar; diamkan 15 menit setelah matang (maks 30 menit) sebelum pindah ke magicom.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 2,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "A. Produksi Dasar & Goreng Ayam (6 Item)",
    "judul": "Sup Sayur (1 Resep 6 Liter)",
    "deskripsi": "Didihkan 6 L air; tumis ulegan bawang putih + kapulaga dengan 5 sdm takar minyak; masukkan mix garam 67,5 gr (4,5 sdm takar) + 2 bungkus Royco; wortel (2 menit) → kol (2 menit) → matikan api → seledri & daun bawang.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 3,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "A. Produksi Dasar & Goreng Ayam (6 Item)",
    "judul": "Goreng Ayam Potong (Batch Utama 2–3 Kg)",
    "deskripsi": "Lakukan 2x penepungan (dusting) tanpa diremas keras; suhu kompor 175°C, suhu minyak pertama kali ayam masuk 160°C (termometer); kapasitas 2–3 kg; goyang keranjang tiap 3 menit; goreng tepat 12 menit; angkat pakai penjepit.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 4,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "A. Produksi Dasar & Goreng Ayam (6 Item)",
    "judul": "Goreng Ayam Potong (Batch Kecil ½–1 Kg)",
    "deskripsi": "Lakukan 2x penepungan (dusting) tanpa diremas keras; suhu minyak 150°C (matikan api sementara bila muncul asap, nyalakan kembali); kapasitas ½–1 kg; goyang keranjang tiap 3 menit; goreng tepat 12 menit; angkat pakai penjepit.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 5,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "A. Produksi Dasar & Goreng Ayam (6 Item)",
    "judul": "Goreng Ayam Utuh (AU)",
    "deskripsi": "Lakukan 2x penepungan (ditepuk); suhu minyak wajib 150°C; masukkan ayam perlahan posisi dimekarkan; goreng 12 menit (balik di menit ke-6 dan saat akan diangkat); kemas box AU + 1 cup sambal bawang + 1 cup sambal daun jeruk + 5 potong timun plastik bening.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 6,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "A. Produksi Dasar & Goreng Ayam (6 Item)",
    "judul": "Kulit Krispi",
    "deskripsi": "1 porsi mentah 50 gr → matang 60 gr (order 500 gr); Potong kulit selebar 3x3 jari; suhu deep fryer & minyak 150°C; lakukan 2x penepungan; 1x pencelupan; goreng 12 menit; aduk kulit setiap 3 menit sekali; tunggu dingin lalu kemas per porsi;",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 7,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Sambal Bawang",
    "deskripsi": "Potong cabai rawit merah & bawang putih; goreng layu 3–5 menit di 200 ml minyak api kecil; wajib uleg manual di cobek batu (dilarang blender) + 7 gr mix garam; siram 60 ml minyak wajib panas; hasil 6 cup (@ 30 gr).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 8,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Sambal Matah",
    "deskripsi": "Iris tipis lurus cabai rawit merah, bawang merah, bawang putih, serai, daun jeruk; perasan ¼ jeruk nipis + 15 gr mix garam; siram 75 ml minyak panas; hasil 10 cup Jogja / 5 cup Klaten (@ 30 gr).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 9,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Sambal Daun Jeruk",
    "deskripsi": "Wajib buang tulang daun jeruk & iris tipis; chopper kasar cabai merah, cabai hijau, bawang putih, bawang merah; campur sambal daun jeruk + 15 gr mix garam; siram 100 ml minyak panas; hasil 10 cup (@ 30 gr).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 10,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Geprek Original (ORI)",
    "deskripsi": "Ayam krispi dari warmer + bumbu geprek + geprek ayam di cobek sampai hancur (tulang patah); sajikan + wajib 2 irisan timun",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 11,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Geprek Krisbar",
    "deskripsi": "Celup ayam krispi matang ke bumbu krisbar → bakar di grill pan hingga kecokelatan → wajib celup sebanyak 2x & bakar ulang → geprek dengan sambal + 2 irisan timun.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 12,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Krisbar Krispi",
    "deskripsi": "Celup ayam krispi matang ke bumbu krisbar → bakar di grill pan → wajib celup sebanyak 2x & bakar ulang tanpa digeprek; saring sisa bumbu krisbar tiap pergantian shift.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 13,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Geprek Mozzarella",
    "deskripsi": "Geprek ayam dengan sambal → Letakkan lembaran mozzarella pipih di atas ayam geprek → bakar pakai gas torch hingga meleleh kecokelatan merata di atas cobek → pindahkan rapi + 2 irisan timun.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 14,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Geprek Keju Parut",
    "deskripsi": "Geprek ayam dengan sambal → pindahkan ke piring/box terlebih dahulu → parut keju cheddar langsung di atas ayam (dilarang memarut di atas cobek) + 2 irisan timun.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 15,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Geprek Mentai",
    "deskripsi": "Geprek ayam dengan sambal → beri saus mentai di atasnya → bakar pakai gas torch hingga kecokelatan di atas cobek → wajib angkat pakai 2 solet + 2 irisan timun.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 16,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Mentai Krispi",
    "deskripsi": "Ayam krispi utuh (tanpa digeprek) diberi saus mentai → bakar permukaan saus pakai gas torch hingga kecokelatan di atas cobek → wajib angkat pakai 2 solet ke piring/box.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 17,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Geprek Ayoli",
    "deskripsi": "Geprek ayam dengan sambal → wajib aduk 1 cup saus ayoli (chili oil + mayones) pakai garpu hingga menyatu → tuang di atas ayam (atau cup pisah sesuai pesanan) + 2 irisan timun.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 18,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Ayoli Krispi",
    "deskripsi": "Tata ayam krispi matang (tanpa digeprek) di piring/box → siram saus ayoli yang sudah diaduk rata dengan garpu → pastikan tampilan rapi.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 19,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Ayam Hot Nashville",
    "deskripsi": "Aduk rata bumbu celup Nashville; celup ayam krispi selama 1 menit lalu tiriskan; letakkan di piring/box beralas plastik Nashville; taburi 1 gr boncabe (Biru lv 1, Kuning lv 2, Merah lv 3).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 20,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Nasi Goreng Ayam Geprek",
    "deskripsi": "Wajib timbang nasi 170 gr & bumbu ECO 20 gr, minyak 15 ml, mix sayur 30 gr; tumis sayur & bumbu, masukkan nasi, masak api besar (tanpa minyak wijen); sajikan dengan ayam geprek + wajib 2 irisan timun.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 21,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Nasi Goreng Telur",
    "deskripsi": "Wajib timbang nasi 170 gr & bumbu ECO 20 gr, minyak 15 ml, mix sayur 30 gr; tumis sayur & bumbu, masukkan nasi, masak api besar (tanpa minyak wijen); lengkapi telur dadar di atasnya + wajib 2 irisan timun.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 22,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "B. Sambal, Geprek & Menu Utama (16 Item)",
    "judul": "Indomie Ayam Geprek",
    "deskripsi": "Didihkan 500 ml air, lalu rebus Indomie 2–3 menit hingga matang kenyal; tiriskan & aduk bumbu; tata bersebelahan rapi (dilarang ditumpuk agar ayam tetap krispi) dengan ayam geprek + wajib 2 irisan timun + sendok (take away).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 23,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "C. Menu Pendamping & Extra (7 Item)",
    "judul": "Indomie",
    "deskripsi": "Didihkan 500 ml air, lalu rebus mie selama 2–3 menit hingga matang kenyal; tiriskan dan aduk rata dengan bumbu di mangkuk; sajikan di piring extra (dine-in) / box kecil (take away).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 24,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "C. Menu Pendamping & Extra (7 Item)",
    "judul": "Telur",
    "deskripsi": "Siapkan 1 butir telur + mix garam ½ gr; kocok menggunakan garpu hingga rata; panaskan minyak 50 ml; goreng telur hingga berwarna kecokelatan; angkat, tiriskan, dan kemas sesuai pesanan.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 25,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "C. Menu Pendamping & Extra (7 Item)",
    "judul": "Scramble Egg",
    "deskripsi": "Siapkan 1 butir telur + mix garam ¼ gr + 1 sdm susu UHT; kocok rata; goreng dengan 3 sdm minyak api sedang sambil diaduk; 1 resep jadi 2 porsi; simpan toples di warmer bawah.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 26,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "C. Menu Pendamping & Extra (7 Item)",
    "judul": "Bayam Krispi (Spinach)",
    "deskripsi": "Target waktu maks. 30 menit (diukur mulai petik daun bayam hingga selesai goreng). Cuci 100 gr daun bayam petik & iris tipis; goreng di 500 ml minyak panas api sedang hingga kering; taburi ½ sdt (2,5 gr) bumbu kentang; 1 porsi = 2 sdm takar.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 27,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "C. Menu Pendamping & Extra (7 Item)",
    "judul": "Kentang Goreng (French Fries)",
    "deskripsi": "1 pack 2 kg dibagi 20 porsi (@ 100 gr); goreng dalam 500 ml minyak panas 5–7 menit hingga keemasan; tiriskan & taburi 2,5 gr (½ sdt) bumbu kentang; + 1 sachet saus (take away).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 28,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "C. Menu Pendamping & Extra (7 Item)",
    "judul": "Terong Krispi",
    "deskripsi": "1 terong potong kurang lebih 20 irisan; rendam dalam air marinasi (2 bawang putih + 75 gr (5sdm)  mix garam + 1 L air) selama 10 menit; 2x penepungan; 1x pencelupan; goreng dengan suhu 150°C selama 5 menit; 1 porsi = 10 irisan.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 29,
    "bagianKode": "01",
    "bagianLabel": "Produk & Menu",
    "subBagian": "C. Menu Pendamping & Extra (7 Item)",
    "judul": "Jamur Enoki Krispi",
    "deskripsi": "1 bungkus 100 gr dibagi 2 porsi (@ 50 gr); potong akar & pipihkan bentuk kipas; 2x penepungan; 1x pencelupan; goreng dengan suhu 150°C selama 3 menit; taburi 2,5 gr (½ sdt) bumbu kentang.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 30,
    "bagianKode": "02",
    "bagianLabel": "Minuman",
    "subBagian": null,
    "judul": "Es Teh (8 Liter & 10 Liter Extra)",
    "deskripsi": "Teh 80 gr, gula 1 kg, air 8 L (rebus 4 L air hingga mendidih, masukkan gula, masukkan teh, tunggu selama 20 menit, saring menggunakan 2 saringan, tambahkan air sesuai resep yang dibuat) Extra dine-in total 10 L; take away 8 L. Takaran saji 200 ml/cup.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 31,
    "bagianKode": "02",
    "bagianLabel": "Minuman",
    "subBagian": null,
    "judul": "Minuman Orange (10 Cup & Per Porsi)",
    "deskripsi": "1 resep 10 cup menggunakan 2 L air: larutkan dengan 1 L air panas lalu tambah 1 L air galon; saji 200 ml/cup + es batu & seal suhu 160°C.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 32,
    "bagianKode": "02",
    "bagianLabel": "Minuman",
    "subBagian": null,
    "judul": "Es Susu Coklat",
    "deskripsi": "1 bungkus bubuk coklat dilarutkan dengan 100 ml air panas, tambahkan 100 ml air biasa, aduk larut sempurna lalu tambahkan es batu.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 33,
    "bagianKode": "02",
    "bagianLabel": "Minuman",
    "subBagian": null,
    "judul": "Milkshake (Coklat / Vanilla / Strawberry)",
    "deskripsi": "1 bungkus bubuk, gula 30 gr(2 sdm), susu UHT 150 ml, es batu 4–5 butir; blender halus; sajikan cup 14 oz (take away) atau gelas plinser (dine-in).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 34,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Menyambut Pelanggan Datang (Greeting)",
    "deskripsi": "Sapa ramah: “Mari silakan kak, mau dibungkus atau dimakan di sini?” maks 15 detik sejak tamu tiba (konsisten 5x berturut-turut).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 35,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Menginformasikan Ketersediaan Ayam Warmer",
    "deskripsi": "Menyebutkan jenis potongan ayam yang sedang ready di warmer secara akurat (dada, paha atas, paha bawah, sayap).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 36,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Menawarkan Menu Best Seller / Paket Hemat",
    "deskripsi": "Menyampaikan rekomendasi menu unggulan atau paket hemat dalam 1 kalimat secara natural.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 37,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Mengantar Pesanan ke Meja Dine-In",
    "deskripsi": "Wajib pakai nampan, cek kelengkapan, sebut nama, ucapkan “Terima kasih, selamat menikmati kak” (praktik 5 meja).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 38,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Menginformasikan Free Refill (Khusus Extra)",
    "deskripsi": "Menginformasikan fasilitas free refill nasi, es teh & sup sayur kepada setiap tamu dine-in Extra.",
    "isKhususExtra": true,
    "isOpsionalAlat": false
  },
  {
    "no": 39,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Simulasi Penanganan Keluhan Tipe A",
    "deskripsi": "Minta maaf tulus → segera ganti pesanan baru → catat di Kartu Keluhan (wajib role play 2 skenario).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 40,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Simulasi Penanganan Keluhan Tipe B",
    "deskripsi": "Minta maaf → catat detail keluhan → laporkan ke SPV / Manajer Operasional (wajib role play 2 skenario).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 41,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Tamu Bertanya Hal Tidak Diketahui",
    "deskripsi": "Tidak menjawab asal.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 42,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Repeat Order & Ucapan Terima Kasih",
    "deskripsi": "Sebut nama tamu, ulangi pesanan sambil sesekali menatap tamu, serahkan nota saat pesanan lengkap, dan ucapkan “Terima kasih & hati-hati di jalan”.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 43,
    "bagianKode": "03",
    "bagianLabel": "Pelayanan Pelanggan",
    "subBagian": null,
    "judul": "Etika Pelayanan & Penampilan Standar (Semua Kru)",
    "deskripsi": "Terapkan 3S, seragam sesuai jadwal (Sen–Sel Merah, Rab–Kam & Min Kuning, Jum–Sab Batik), dilarang main HP/duduk/bersandar/mengunyah/teriak saat jam operasional, serta dilarang menolak ganti ayam karena nota sudah dicetak.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 44,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Persiapan Buka Depan (Meja Geprek)",
    "deskripsi": "Semprot & lap meja geprek, siapkan bahan geprek, 2 cobek bersih, serta display saus & kulit sebelum jam buka.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 45,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Persiapan Buka Depan (Area Tamu)",
    "deskripsi": "Turunkan kursi, tata & lap meja, serta sapu lantai dan halaman sebelum pelanggan pertama datang.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 46,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Laporan Kesiapan Buka Outlet",
    "deskripsi": "Kirim foto laporan ready operasional (ayam warmer & meja cobek) ke grup outlet sebelum jam buka.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 47,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Persiapan Buka Belakang (Produksi Awal)",
    "deskripsi": "Panasi minyak fryer, cek stok, masak nasi & ayam awal, cek ayam cair, dan siapkan thawing shift berikutnya sesuai SOP.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 48,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Penataan Warmer & Piket Rutin",
    "deskripsi": "Tata ayam matang di warmer (pintu kaca sedikit terbuka 10 menit pertama), jalankan piket rutin & clean up meja.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 49,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Penerimaan Bahan Baku (Receiving)",
    "deskripsi": "Cocokkan fisik barang dengan surat jalan & form order, tata sesuai rak kategori & prinsip FIFO/FEFO (nol selisih).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 50,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Input Surat Jalan & Pembelian Lokal",
    "deskripsi": "Input ke kolom beli spreadsheet (es, gas, galon), foto bukti nota & laporkan ke grup outlet.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 51,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Pengendalian Operasional Tengah Shift",
    "deskripsi": "Cek ketersediaan nasi/ayam, cuci peralatan kotor segera, dan bawa piring bersih ke depan tanpa cucian menumpuk.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 52,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Serah Terima Pergantian Shift",
    "deskripsi": "Siapkan kecukupan stok ayam, nasi, sambal & minuman, lalu isi form serah terima ke shift berikutnya, clean as you go.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 53,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Penutupan Outlet (Stock Opname Akhir)",
    "deskripsi": "Hitung stock opname akhir bahan + input ke kolom spreadsheet tanpa ada sisa bahan tak tercatat.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 54,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Penutupan Outlet (Thawing & Deep Fryer)",
    "deskripsi": "Siapkan thawing besok (tutup rapat di rak bawah chiller); kuras minyak & tutup deep fryer sesuai jadwal.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 55,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Penutupan Outlet (Kebersihan Akhir 100%)",
    "deskripsi": "Cuci tuntas peralatan, bersihkan meja, lantai, wastafel, dan cuci seluruh serbet/lap kerja.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 56,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Penutupan Outlet (Peralatan Listrik)",
    "deskripsi": "Matikan kipas, blower, lampu showcase & warmer, cup sealer, dispenser; wajib cabut slow cooker & magicom kosong.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 57,
    "bagianKode": "04",
    "bagianLabel": "Buka, Ganti Shift & Tutup Outlet",
    "subBagian": null,
    "judul": "Penutupan Outlet (Keamanan Gas & Pintu)",
    "deskripsi": "Pastikan kompor mati & nol bau gas bocor; kunci pintu outlet, simpan kunci aman (cek 2x).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 58,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Harian Warmer Ayam",
    "deskripsi": "Bersihkan remahan tepung pakai kuas/sapu khusus, semprot pembersih kaca & lap tisu, cuci rak kawat (ragangan) & keringkan setiap hari.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 59,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Harian Warmer Extra",
    "deskripsi": "Matikan sakelar, semprot cairan pembersih kaca bagian dalam & luar (hindari lampu), lap tisu bersih setiap hari.",
    "isKhususExtra": true,
    "isOpsionalAlat": false
  },
  {
    "no": 60,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Slow Cooker Sup",
    "deskripsi": "Cuci wadah keramik dengan sabun & spons kasar (dilarang busa kawat), lap bodi mesin dengan kain lembap & kering setiap hari.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 61,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Magicom",
    "deskripsi": "Rendam panci 20 menit, cuci spons kasar (dilarang busa kawat), keringkan pakai Kanebo, bersihkan tutup & tampungan uap air.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 62,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Rice Cooker Gas",
    "deskripsi": "Rendam panci 20 menit, angkat sisa nasi pakai solet plastik, cuci tutup & lap bodi luar setiap hari.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 63,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Pengurasan Minyak Deep Fryer",
    "deskripsi": "Kuras minyak tiap 16–20 kg ayam / ganti shift dalam keadaan hangat; wajib pakai sepatu non-karet & celemek; endapkan 30 menit di wadah tertutup.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 64,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Cuci Besar (Boil Out) Deep Fryer",
    "deskripsi": "Rebus 18 L air untuk merontokkan kerak (jadwal wajib: 2 minggu sekali outlet ramai >Rp4 juta; 1 bulan sekali outlet sepi <Rp4 juta).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 65,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Showcase Pendingin",
    "deskripsi": "Lap harian, kuras tampungan air belakang, jaga suhu skala 3 & jarak 16 cm dari dinding; dilarang mencungkil bunga es pakai benda tajam/air panas.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 66,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Chest Freezer",
    "deskripsi": "Jaga suhu −18°C, bersihkan tiap 1–2 minggu, jarak 16 cm dari dinding, diamkan 2 jam bila digeser; cairkan bunga es alami tanpa pisau/skrap.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 67,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Cup Sealer",
    "deskripsi": "Lap area pemanas, atur suhu 160°C (lampu hijau → merah siap pakai), beri pelumas tuas 1x/minggu agar segel rapat & tidak bocor.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 68,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Sealer Kulit & Blender",
    "deskripsi": "Atur sealer kulit suhu skala 3–4 lalu nolkan & cabut; cuci bersih dan keringkan blender setiap selesai dipakai.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 69,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Pemeriksaan Torch & Gas Portable",
    "deskripsi": "Cek sambungan & kebocoran sebelum pakai; wajib matikan dan simpan setelah dipakai jauh dari tisu/plastik.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 70,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Pencucian Cobek, Ulekan & Solet",
    "deskripsi": "Cuci bersih cobek, ulekan & solet (termasuk 2 solet mentai) tiap pergantian shift; tiriskan di rak cobek saat closing.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 71,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Penggunaan Timbangan Digital (5 / 40 / 150 Kg)",
    "deskripsi": "Letakkan di bidang rata, tekan ZERO sebelum timbang, tekan TARE saat memakai wadah, dan lap bersih seusai pakai.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 72,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Perawatan Baby Chair & Aset Marketing",
    "deskripsi": "Bersihkan baby chair setiap hari; rawat & simpan kering aset marketing (tripod, akrilik, banner) setelah program selesai.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 73,
    "bagianKode": "05",
    "bagianLabel": "Perawatan Peralatan",
    "subBagian": null,
    "judul": "Prosedur Pengoperasian Genset (Bila Ada)",
    "deskripsi": "Wajib turunkan sekring PLN dulu, cabut alat elektronik, cek bensin min 2 L, panasi 15 menit sebelum ON, dan panasi rutin 1x/minggu.",
    "isKhususExtra": false,
    "isOpsionalAlat": true
  },
  {
    "no": 74,
    "bagianKode": "06",
    "bagianLabel": "Stock Opname",
    "subBagian": null,
    "judul": "Konsep Perhitungan Stock Opname",
    "deskripsi": "Hitung fisik bahan dengan rumus: Stok Awal + Barang Masuk (Pembelian) − Barang Keluar (Terjual/Terpakai) = Sisa Akhir.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 75,
    "bagianKode": "06",
    "bagianLabel": "Stock Opname",
    "subBagian": null,
    "judul": "Konversi Satuan Bahan Baku",
    "deskripsi": "1 pack ayam marinasi = 10 pcs (dada/paha atas/paha bawah/sayap); ayam utuh = 1 ekor; kulit 1 kg = 10 bks; jamur 1 bks = 2 porsi; sambal per cup.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 76,
    "bagianKode": "06",
    "bagianLabel": "Stock Opname",
    "subBagian": null,
    "judul": "Perhitungan Non-Bahan Baku",
    "deskripsi": "Tisu besar / handtowel dihitung per pack, sedangkan plastik sampah dihitung per lembar (pcs) dalam opname.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 77,
    "bagianKode": "06",
    "bagianLabel": "Stock Opname",
    "subBagian": null,
    "judul": "Pemisahan Produk Sisa Layak Jual",
    "deskripsi": "Pisahkan & beri label produk sisa layak jual: kulit, jamur, terong, spinach, scramble, nasi putih, sambal cup, teh, orange, lemon tea.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 78,
    "bagianKode": "06",
    "bagianLabel": "Stock Opname",
    "subBagian": null,
    "judul": "Penarikan Produk Sisa Tidak Layak Jual",
    "deskripsi": "Ayam krispi matang sisa dan tepung krispi sisa wajib ditarik dan dilarang dihitung sebagai stok jual.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 79,
    "bagianKode": "06",
    "bagianLabel": "Stock Opname",
    "subBagian": null,
    "judul": "Penyelesaian Studi Kasus Opname",
    "deskripsi": "Selesaikan simulasi (contoh: beli dada 10 pack & sayap 5 pack, sisa dada 1 pack & sayap 2 pack → hitung pemakaian per pcs & cup tanpa selisih).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 80,
    "bagianKode": "06",
    "bagianLabel": "Stock Opname",
    "subBagian": null,
    "judul": "Input & Pelaporan Hasil Opname",
    "deskripsi": "Masukkan hasil opname ke kolom spreadsheet, cocokkan dengan rekap penjualan, dan laporkan ke grup outlet.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 81,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Kebersihan Berkala Area Depan",
    "deskripsi": "Dibersihkan setiap 1 jam sekali; menjaga kebersihan tanpa mengganggu pelanggan yang sedang makan.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 82,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Kebersihan Area Dapur & Rak Bahan Baku",
    "deskripsi": "Dapur dibersihkan setiap selesai produksi; rak bahan baku / gudang 1x setiap shift; peralatan langsung dicuci setelah dipakai.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 83,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Kebersihan Berkala Toilet & Musholla",
    "deskripsi": "Dibersihkan setiap 2 jam sekali oleh petugas piket dan dicatat pada ceklis pelaksanaan.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 84,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Urutan Baku Clean Up Meja",
    "deskripsi": "Tunggu tamu pergi → angkat alat makan → ambil sampah → lap sisa makanan → bersihkan lantai bawah → rapikan meja/kursi → cek sekitar.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 85,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Prosedur Menyapu Lantai",
    "deskripsi": "Mulai dari sudut terluar pakai sapu & pengki; serap kotoran cair dengan pel kering; prioritaskan area jauh dari tamu makan.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 86,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Prosedur Mengepel Lantai",
    "deskripsi": "Peras pel hingga lembap, pel dari bagian terdalam mundur menuju pintu keluar agar tidak terinjak; pasang tanda lantai basah; cuci & keringkan alat.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 87,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Prosedur Pencucian Alat Makan",
    "deskripsi": "Buang sisa makanan → gosok spons kasar & sabun → bilas air bersih → keringkan dengan Kanebo bersih (gunakan pembersih kerak bila perlu).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 88,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Disiplin Cairan AMRI & 4 Jenis Lap",
    "deskripsi": "Bedakan sabun cuci piring, handsoap, pembersih kaca & kerak; patuhi disiplin 4 jenis lap (Kanebo, Lap Oranye, Lap Basah Kotak, Lap Kering Kotak).",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 89,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Pembersihan Meja Kerja",
    "deskripsi": "Geser & bersihkan kolong bawah serta permukaan luar-dalam meja; gunakan lap sesuai fungsi, dilarang berpindah dari area kotor ke area bersih.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 90,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Pengelolaan Sampah Harian",
    "deskripsi": "Pisahkan organik & anorganik di tempat sampah tertutup, kosongkan minimal pagi & malam, serta cuci tempat sampah setiap hari.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 91,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Pelaksanaan General Cleaning",
    "deskripsi": "Dilaksanakan 2x/bulan (outlet ramai) atau 1x/bulan (outlet sepi); dokumentasi foto/video before–after, pasang pengumuman & sesuaikan jam aplikasi online.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 92,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Kepatuhan APD & Simulasi Darurat (K3)",
    "deskripsi": "Wajib pakai celemek, penutup kepala & sepatu antiselip; simulasi penanganan minyak terbakar (dilarang disiram air) & tunjuk lokasi P3K/APAR.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 93,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Cuci Tangan (Kebersihan Diri)",
    "deskripsi": "Wajib cuci tangan pakai handsoap & air mengalir min. 20 detik sebelum mulai kerja, setelah dari toilet, pegang ayam mentah, uang/HP, atau buang sampah; lap sampai kering.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 94,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Cuci Alat Masak & Meja Kerja",
    "deskripsi": "Cuci bersih cobek, pisau, talenan, penjepit, dan meja kerja setelah pegang bahan mentah dan min. tiap 4 jam pemakaian agar bahan mentah & matang tidak tercampur.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 95,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Kuras Minyak & Cuci Besar Deep Fryer",
    "deskripsi": "Kuras/saring minyak tiap 16–20 kg ayam atau tiap ganti shift (min. 1x/hari); cuci besar (rebus 18 L air) 2 minggu sekali (ramai) / 1 bulan sekali (sepi) atau tiap General Cleaning.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 96,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Bersih-Bersih Kipas/Blower, Dinding Minyak & Saluran Air",
    "deskripsi": "Lap cipratan minyak di dinding/kompor dan bersihkan saringan wastafel setiap closing; cuci kipas/blower & saluran pembuangan setiap General Cleaning.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  },
  {
    "no": 97,
    "bagianKode": "07",
    "bagianLabel": "Kebersihan & K3",
    "subBagian": null,
    "judul": "Cek Area Bebas Hama (Lalat, Kecoa & Tikus)",
    "deskripsi": "Cek area kerja dari lalat, kecoa, atau kotoran tikus saat buka & tutup outlet; pastikan semua bahan tertutup rapat (tidak ditaruh di lantai) dan tidak ada sisa makanan terbuka.",
    "isKhususExtra": false,
    "isOpsionalAlat": false
  }
];
