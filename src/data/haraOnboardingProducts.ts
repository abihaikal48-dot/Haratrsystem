import { Division } from '../types';

export interface OnboardingProductItem {
  id: string;
  nama: string;
  kode: string;
  day: 'Day 1' | 'Day 2';
  batch: 'Batch 1' | 'Batch 2' | 'All Batch';
  station: 'Station 1' | 'Station 2';
  stationLabel: string;
  tipeProduk?: 'satuan' | 'gabungan';
  komponenProduk?: string[];
  divisi: Division;
  stdDetik: number;
  targetWaktuMenit: number;
  requiresOilTemp?: boolean;
  targetSuhuMinyak?: number;
  requiresGramatur?: boolean;
  targetGramatur?: number;
  gramaturLabel?: string;
  deskripsi: string;
  alatBahan?: string;
  titikKritis: string[];
  langkahSOP: { nomor: number; teks: string; isKritis?: boolean }[];
  autoQuestions: { tanya: string; kunci: string }[];
  tahapanWaktu: {
    persiapanDetik: number;
    prosesMasakDetik: number;
    finishingPlatingDetik: number;
    persiapanMenit: number;
    prosesMasakMenit: number;
    finishingPlatingMenit: number;
    keterangan: string;
  };
}

export const HARA_ONBOARDING_PRODUCTS_MASTER: OnboardingProductItem[] = [
  // =========================================================================
  // DAY 1 - STATION 1 (NASI, MINUMAN, SUP, SAMBAL, GEPREK)
  // =========================================================================
  {
    id: 'd1-s1-nasi-4cup',
    nama: 'Nasi 4 Cup',
    kode: 'HC-D1-S1-01',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kitchen',
    stdDetik: 2220,
    targetWaktuMenit: 37.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Memasak nasi 4 cup beras merk Miyako dengan rice cooker gas regulator biasa (rasio air 4:5), tombol api kiri dulu baru COOK kanan, diamkan 15 menit lalu pindah ke magicom (HC-SOP-11-PKP).',
    alatBahan: 'Alat: Rice Cooker Gas Miyako (regulator biasa non-high pressure), Wadah Panci Nasi, Magicom Penghangat, Cup Takar Beras Miyako, Solet Plastik. Bahan: Beras merk Miyako 4 cup (maks 6 cup), Air bersih 5 cup.',
    titikKritis: [
      'Cuci beras minimal 3 kali bilas hingga bersih',
      'Perbandingan air Miyako: 3:4 | 4:5 | 5:6 | 6:8 (untuk 4 cup beras = 5 cup air)',
      'Gunakan regulator gas biasa (bukan high pressure); tekan tombol api kecil (kiri) dulu baru tombol COOK ke bawah (kanan)',
      'Diamkan 15 menit setelah jegleg sebelum pindah ke magicom (dilarang < 15 menit atau > 30 menit); cuci wadah rendam 20 mnt pakai solet plastik & busa spon kasar (dilarang busa kawat)'
    ],
    tahapanWaktu: {
      persiapanMenit: 5.0,
      prosesMasakMenit: 30.0,
      finishingPlatingMenit: 2.0,
      persiapanDetik: 300,
      prosesMasakDetik: 1800,
      finishingPlatingDetik: 120,
      keterangan: 'Prep: 5 mnt (Cuci 3x bilas, takar air 4:5) | Masak & Resting: 30 mnt (Masak gas + 15 mnt diamkan) | Pindah Magicom: 2 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Periksa kebersihan wadah penanak nasi (bebas kerak kering), lalu ambil 4 cup beras merk Miyako (maksimal kapasitas masak 6 cup).' },
      { nomor: 2, teks: 'Cuci bersih beras minimal 3 kali bilas hingga bersih.', isKritis: true },
      { nomor: 3, teks: 'Masukkan beras ke dalam wadah rice cooker.' },
      { nomor: 4, teks: 'Tambahkan air dengan perbandingan Miyako: 4 cup beras : 5 cup air (3:4, 4:5, 5:6, 6:8).', isKritis: true },
      { nomor: 5, teks: 'Pastikan regulator gas biasa terpasang, cek isi tabung gas, lalu buka tuas saluran gas.' },
      { nomor: 6, teks: 'Tekan tombol api kecil (sebelah kiri) terlebih dahulu, lalu tekan tombol COOK ke bawah (sebelah kanan) — dilarang menekan tombol kanan dulu.', isKritis: true },
      { nomor: 7, teks: 'Tunggu hingga tombol COOK kembali ke posisi semula (berbunyi/jegleg).' },
      { nomor: 8, teks: 'Biarkan sekitar 15 menit (tidak boleh langsung dipindahkan sebelum 15 menit, dan tidak boleh dibiarkan di rice cooker > 30 menit agar tidak keras).', isKritis: true },
      { nomor: 9, teks: 'Pindahkan seluruh nasi ke dalam magicom penghangat (setelah selesai pakai, rendam wadah 20 mnt, bersihkan pakai solet plastik & busa spon kasar, dilarang busa kawat).' }
    ],
    autoQuestions: [
      { tanya: 'Berapa perbandingan air untuk beras merk Miyako (3, 4, 5, dan 6 cup)?', kunci: '3 cup beras : 4 cup air | 4 cup : 5 cup | 5 cup : 6 cup | 6 cup : 8 cup.' },
      { tanya: 'Urutan tombol mana yang wajib ditekan saat menyalakan rice cooker gas?', kunci: 'Tekan tombol api kecil sebelah kiri terlebih dahulu, baru tekan tombol COOK sebelah kanan ke bawah.' },
      { tanya: 'Berapa lama nasi wajib didiamkan setelah tombol COOK jegleg sebelum dipindahkan ke magicom?', kunci: 'Sekitar 15 menit (dilarang langsung dipindah < 15 menit dan dilarang dibiarkan > 30 menit agar tidak keras).' }
    ]
  },
  {
    id: 'd1-s1-teh-10lt',
    nama: 'Teh (10lt)',
    kode: 'HC-D1-S1-02',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kasir',
    stdDetik: 2400,
    targetWaktuMenit: 40.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 80,
    gramaturLabel: '1 bks teh (80g) + 1 kg gula / 10L (Dine In)',
    deskripsi: 'Pembuatan Teh Hara Extra Dine In (total air 10 liter) sesuai HC-SOP-11-PKP: rebus 4 L air + 1 bungkus teh (80 gr) + 1 kg gula, diamkan 20 menit tertutup, saring ganda ke jumbo, tambah 6 L air matang (tanpa packing cup/sealer).',
    alatBahan: 'Alat: Panci Rebus, Saringan Besar & Saringan Kecil, Jumbo Teh, Gelas Saji. Bahan: 1 bungkus teh (80 gr), Gula pasir 1 kg, Air 10 liter (4 L direbus + 6 L air matang), Es kristal.',
    titikKritis: [
      'Rebus 4 liter air mendidih bersama 1 bungkus teh (80 gr) dan 1 kg gula pasir',
      'Diamkan tepat 20 menit dalam kondisi panci ditutup',
      'Saring menggunakan saringan besar dan saringan kecil ke dalam jumbo, lalu tambah 6 L air matang (total 10 L untuk dine in)',
      'Sajikan 200 ml air teh + es kristal di gelas; masa simpan di jumbo maksimal 12 jam (sisa tutup outlet pindah ke teko di showcase)'
    ],
    tahapanWaktu: {
      persiapanMenit: 8.0,
      prosesMasakMenit: 25.0,
      finishingPlatingMenit: 7.0,
      persiapanDetik: 480,
      prosesMasakDetik: 1500,
      finishingPlatingDetik: 420,
      keterangan: 'Prep: 8 mnt (Rebus 4 L air) | Seduh: 25 mnt (Masuk 80g teh & 1 kg gula, diamkan 20 mnt ditutup) | Saring & Saji: 7 mnt (Saring ganda + 6 L air matang ke jumbo)'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Rebus 4 liter air di dalam panci hingga mendidih.' },
      { nomor: 2, teks: 'Masukkan 1 bungkus teh (80 gr) dan 1 kg gula pasir ke dalam air mendidih, aduk hingga gula larut.', isKritis: true },
      { nomor: 3, teks: 'Matikan api, tutup panci rapat, dan diamkan selama 20 menit agar sari teh keluar sempurna.', isKritis: true },
      { nomor: 4, teks: 'Saring air teh menggunakan saringan besar dan saringan kecil ke dalam jumbo.' },
      { nomor: 5, teks: 'Tambahkan 6 liter air matang ke dalam jumbo (total 10 liter untuk Teh Hara Extra dine in), lalu aduk hingga merata.', isKritis: true },
      { nomor: 6, teks: 'Penyajian: buat dadakan di gelas saji dengan es kristal dan 200 ml air teh (tanpa es penuhi air biasa; panas penuhi air panas; sisa tutup outlet pindah ke teko di showcase).' }
    ],
    autoQuestions: [
      { tanya: 'Berapa takaran bahan Teh Hara Extra untuk dine in (10 liter) sesuai SOP Pembuatan Minuman?', kunci: '1 bungkus teh (80 gr), gula pasir 1 kg, dan total air 10 liter (4 L direbus + 6 L air matang).' },
      { tanya: 'Berapa lama teh didiamkan dalam panci tertutup dan berapa batas maksimal penyimpanan teh di jumbo?', kunci: 'Didiamkan 20 menit dalam panci tertutup; batas maksimal simpan di jumbo 12 jam (sisa saat tutup outlet pindah ke teko di showcase).' }
    ]
  },
  {
    id: 'd1-s1-sup-sayur',
    nama: 'Sup Sayur',
    kode: 'HC-D1-S1-03',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kitchen',
    stdDetik: 1800,
    targetWaktuMenit: 30.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Memasak Sup Sayur 1 resep (baput 30g, kapulaga 6 butir, kol 600g, wortel 250g, seledri 3 btg, daun bawang 1 btg, mix garam 4,5 sdm, Royco ayam 2 sachet, air 6 L) sesuai HC-SOP-11-PKP.',
    alatBahan: 'Alat: Panci Besar, Wajan Tumis, Cobek/Ulekan, Pisau & Talenan. Bahan: Bawang putih 30 gr, Kapulaga 6 butir, Kol 600 gr, Wortel 250 gr, Seledri 3 btg, Daun bawang 1 btg, Mix garam 4,5 sdm (67,5 gr), Royco ayam 2 sachet, Air 6 L (5 L rebus + 1 L tumis), Minyak goreng 5 sdm.',
    titikKritis: [
      'Uleg bawang putih 30 gr dan kapulaga 6 butir, lalu tumis dengan 5 sdm minyak api kecil sampai harum',
      'Tambahkan 1 L air ke tumisan hingga mendidih sebelum dituang ke panci rebusan 5 L air',
      'Urutan sayur: wortel 250 gr rebus 2 menit -> kol 600 gr rebus 2 menit -> matikan api',
      'Masukkan seledri 3 btg & daun bawang 1 btg setelah api dimatikan, lalu cicipi rasa'
    ],
    tahapanWaktu: {
      persiapanMenit: 10.0,
      prosesMasakMenit: 17.0,
      finishingPlatingMenit: 3.0,
      persiapanDetik: 600,
      prosesMasakDetik: 1020,
      finishingPlatingDetik: 180,
      keterangan: 'Prep: 10 mnt (Cuci, potong sayur, uleg baput & kapulaga) | Masak: 17 mnt (Rebus 5 L air, tumis bumbu + 1 L air, masuk garam/Royco/wortel/kol) | Finishing: 3 mnt (Matikan api, masuk seledri & daun bawang, cicip)'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Cuci bersih sayuran; potong wortel (250 gr) tipis bulat, kol (600 gr) kecil melebar, seledri (3 btg), dan daun bawang (1 btg).' },
      { nomor: 2, teks: 'Uleg bawang putih (30 gr) dan kapulaga (6 butir) sampai halus.', isKritis: true },
      { nomor: 3, teks: 'Rebus 5 liter air dalam panci besar.' },
      { nomor: 4, teks: 'Tumis bumbu halus dengan 5 sdm takar minyak goreng menggunakan api kecil sampai harum.' },
      { nomor: 5, teks: 'Tambahkan 1 liter air ke dalam tumisan bumbu (besarkan api) hingga mendidih, lalu tuang ke dalam panci rebusan 5 liter air dan tunggu mendidih.', isKritis: true },
      { nomor: 6, teks: 'Tambahkan mix garam 4,5 sdm (67,5 gr) dan Royco ayam 2 sachet, aduk merata.' },
      { nomor: 7, teks: 'Masukkan wortel (250 gr) tunggu 2 menit, lalu masukkan kol (600 gr) tunggu 2 menit.', isKritis: true },
      { nomor: 8, teks: 'Matikan api, masukkan irisan seledri (3 btg) dan daun bawang (1 btg), aduk, cicipi rasa, lalu pindahkan ke Slow Cooker mode WARM (sisa closing dilarang dijual esok hari).', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Apa bumbu halus yang wajib diuleg dan ditumis untuk Sup Sayur HARA?', kunci: 'Bawang putih 30 gr dan kapulaga 6 butir, ditumis dengan 5 sdm minyak api kecil lalu ditambah 1 L air mendidih.' },
      { tanya: 'Bagaimana urutan waktu memasukkan wortel, kol, serta seledri dan daun bawang?', kunci: 'Wortel masuk 2 menit -> kol masuk 2 menit -> matikan api -> baru masukkan seledri dan daun bawang.' }
    ]
  },
  {
    id: 'd1-s1-geprek-ori',
    nama: 'Geprek Ori',
    kode: 'HC-D1-S1-04',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Geprek',
    stdDetik: 120,
    targetWaktuMenit: 2.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai HC-SOP-11-PKP (SOP Sendok Ukur & Platting Makanan): Ulek cabai rawit sesuai pesanan, sedikit tomat segar, dan 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi) di cobek batu, geprek ayam krispi hangat memar merata, lalu platting di piring besar + 2 slice timun segar di samping ayam.',
    alatBahan: 'Alat: Cobek Batu & Ulekan, Sendok Ukur 1 ml (1/4 sdt), Solet Plastik, Capitan Ayam, Piring Dine-In Besar. Bahan: 1 pcs Ayam krispi hangat, Cabai rawit segar sesuai pesanan, Sedikit tomat segar, Bumbu geprek 1 ml takar (mix garam & terasi), 2 slice Timun segar (tebal 0,5 cm).',
    titikKritis: [
      'Ulek cabai rawit sesuai pesanan + sedikit tomat segar + 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi) di cobek batu hingga halus',
      'Pesanan cabai 0 wajib konfirmasi cobek bekas cabai atau tunggu dicuci; geprek pisah konfirmasi ayam utuh atau digeprek',
      'Geprek ayam krispi hangat di cobek secara mantap (memar merata hingga sambal menyatu tanpa hancur jadi bubur)',
      'Platting rapi menggunakan solet ke piring besar + 2 slice timun segar diletakkan DI SAMPING ayam geprek'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 1.0,
      finishingPlatingMenit: 0.5,
      persiapanDetik: 30,
      prosesMasakDetik: 60,
      finishingPlatingDetik: 30,
      keterangan: 'Prep: 30 dtk (Cabai, tomat, 1 ml mix garam & terasi) | Uleg & Geprek: 60 dtk | Platting di piring + 2 slice timun: 30 dtk'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Siapkan cobek batu, ulekan, dan solet bersih kering (jika pesanan cabai 0, wajib konfirmasi bersedia pakai cobek bekas cabai atau tunggu dicuci bersih).' },
      { nomor: 2, teks: 'Masukkan cabai rawit segar sesuai jumlah pesanan, sedikit tomat segar, dan 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi) ke cobek batu, lalu ulek hingga halus.', isKritis: true },
      { nomor: 3, teks: 'Ambil 1 pcs ayam krispi hangat dari warmer, letakkan di atas sambal di cobek, lalu geprek secara mantap (memar merata hingga sambal menyatu ke serat daging tanpa hancur jadi bubur).', isKritis: true },
      { nomor: 4, teks: 'Pindahkan ayam geprek memakai solet ke piring dine in besar dengan rapi.', isKritis: true },
      { nomor: 5, teks: 'Tambahkan 2 slice timun segar DI SAMPING ayam geprek di atas piring lalu sajikan segera.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Apa komposisi bumbu ulek Geprek Ori dan ukuran sendok takar yang digunakan?', kunci: 'Cabai rawit segar sesuai pesanan, sedikit tomat segar, dan 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi).' },
      { tanya: 'Bagaimana standar platting Geprek Ori di atas piring saji?', kunci: 'Dipindahkan memakai solet ke piring besar dengan rapi lalu ditambahkan 2 slice timun segar di samping ayam geprek.' },
      { tanya: 'Apa yang wajib dikonfirmasi jika pelanggan memesan Geprek cabai 0 atau sambal pisah?', kunci: 'Cabai 0 wajib konfirmasi bersedia pakai cobek bekas cabai atau tunggu dicuci; sambal pisah konfirmasi ayamnya mau utuhan atau tetap digeprek.' }
    ]
  },
  {
    id: 'd1-s1-krisbar-geprek',
    nama: 'Krisbar Geprek',
    kode: 'HC-D1-S1-05',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Geprek',
    stdDetik: 390,
    targetWaktuMenit: 6.5,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai HC-SOP-11-PKP (Ayam Krisbar & Platting Makanan): Panaskan grill pan krisbar api sedang, celup ayam krispi ke bumbu krisbar lalu bakar sampai kecokelatan (WAJIB 2x celup & 2x bakar), geprek di cobek sambal (cabai + tomat + 1 ml mix garam & terasi), platting di piring besar + 2 slice timun di samping ayam; cuci grill pan setiap 3x pemakaian pakai busa kasar (dilarang kawat).',
    alatBahan: 'Alat: Kompor & Wajan Grill Pan Krisbar, Capitan Ayam, Wadah Bumbu Krisbar Bertutup, Saringan Bumbu, Cobek Batu & Ulekan, Sendok Ukur 1 ml, Solet, Piring Besar. Bahan: 1 pcs Ayam krispi matang, Bumbu Krisbar resmi HARA, Cabai rawit sesuai level, Sedikit tomat segar, Bumbu geprek 1 ml (mix garam & terasi), 2 slice Timun segar.',
    titikKritis: [
      'Panaskan grill pan krisbar api sedang & aduk perlahan bumbu krisbar; WAJIB 2x pencelupan ke bumbu krisbar dan 2x pembakaran di grill pan hingga kecokelatan harum',
      'Geprek ayam krisbar di cobek bersama ulekan cabai rawit + sedikit tomat + 1 ml (1/4 sdt) bumbu geprek (mix garam & terasi)',
      'Platting menggunakan solet di piring besar + 2 slice timun segar diletakkan DI SAMPING ayam',
      'Perawatan wajib: saring bumbu krisbar setiap pergantian shift/closing/banyak remahan, tutup wadah selama pemakaian (terbuka simpan showcase, belum terbuka simpan freezer maks 1 bulan), dan cuci Grill Pan Krisbar setiap 3x pemakaian pakai air & busa kasar (DILARANG busa kawat)'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 4.5,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 60,
      prosesMasakDetik: 270,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 1 mnt (Panaskan grill pan & aduk bumbu) | Celup & Bakar 2x + Uleg & Geprek: 4.5 mnt | Platting piring + 2 slice timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Panaskan wajan Grill Pan Krisbar di atas kompor dengan api sedang; buka wadah bumbu krisbar dan aduk perlahan agar karamel tidak mengendap.' },
      { nomor: 2, teks: 'Ambil ayam krispi matang dari warmer, celupkan seluruh permukaannya ke bumbu krisbar (pencelupan ke-1), lalu bakar di atas grill krisbar sampai berwarna kecokelatan.', isKritis: true },
      { nomor: 3, teks: 'Angkat ayam, celupkan kembali ke wadah bumbu krisbar untuk kedua kalinya (WAJIB 2x pencelupan), lalu bakar kembali di grill pan hingga kecokelatan harum.', isKritis: true },
      { nomor: 4, teks: 'Siapkan ulekan sambal di cobek batu: cabai rawit sesuai pesanan + sedikit tomat segar + 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi), ulek halus.', isKritis: true },
      { nomor: 5, teks: 'Pindahkan ayam krisbar panas ke cobek, geprek memar merata hingga sambal menyatu, lalu pindahkan pakai solet ke piring besar dan tambahkan 2 slice timun segar di samping ayam.', isKritis: true },
      { nomor: 6, teks: 'Tutup kembali wadah bumbu krisbar agar tidak ada lalat masuk (saring tiap pergantian shift/closing/banyak remahan; terbuka simpan showcase, belum terbuka simpan freezer 1 bulan) dan cuci Grill Pan Krisbar setiap 3x pemakaian menggunakan air & busa kasar (DILARANG busa kawat).', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Berapa kali pencelupan bumbu dan pembakaran yang wajib dilakukan pada Ayam Krisbar?', kunci: 'Wajib 2 kali pencelupan bumbu krisbar dan 2 kali pembakaran di grill pan hingga berwarna kecokelatan harum.' },
      { tanya: 'Setiap berapa kali pemakaian Grill Pan Krisbar wajib dicuci dan alat cuci apa yang dilarang?', kunci: 'Setiap 3 kali pemakaian langsung dicuci menggunakan air dan busa kasar (dilarang keras menggunakan busa kawat).' },
      { tanya: 'Di mana bumbu krisbar yang belum terbuka vs sudah terbuka wajib disimpan, dan kapan harus disaring?', kunci: 'Belum terbuka disimpan di freezer (tahan 1 bulan), sudah terbuka ditutup rapat di showcase; disaring setiap pergantian shift, closingan, atau saat banyak remahan.' }
    ]
  },
  {
    id: 'd1-s1-geprek-moza',
    nama: 'Geprek Moza',
    kode: 'HC-D1-S1-06',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Geprek',
    stdDetik: 420,
    targetWaktuMenit: 7.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai HC-SOP-11-PKP (Preparasi Material & Platting Makanan): Ulek cabai + tomat + 1 ml bumbu geprek (mix garam & terasi), geprek ayam di cobek batu, letakkan lembaran mozarella pipih di atas ayam saat MASIH DI COBEK, torch hingga meleleh, angkat hati-hati pakai solet ke piring besar + 2 slice timun di samping ayam.',
    alatBahan: 'Alat: Cobek Batu & Ulekan, Sendok Ukur 1 ml, Gas Portable & Torch, Solet, Piring Besar. Bahan: 1 pcs Ayam krispi hangat, Cabai rawit sesuai level, Sedikit tomat segar, Bumbu geprek 1 ml (mix garam & terasi), Lembaran Keju Mozarella pipih kotak (showcase), 2 slice Timun segar.',
    titikKritis: [
      'Preparasi Mozarella: setelah sedikit lentur giling pipih kotak -> simpan showcase -> gunting plastik pinggir agar mudah dibuka; DILARANG thawing di magicom, air panas, atau warmer ayam',
      'Ulek cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi), lalu geprek ayam merata di cobek batu',
      'Torching mozarella WAJIB dilakukan saat ayam masih di atas cobek batu (dilarang torch di atas piring), lalu angkat pakai solet ke piring besar',
      'Platting rapi di piring besar dengan posisi mozarella di atas ayam + 2 slice timun segar DI SAMPING ayam'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 4.5,
      finishingPlatingMenit: 1.5,
      persiapanDetik: 60,
      prosesMasakDetik: 270,
      finishingPlatingDetik: 90,
      keterangan: 'Prep: 1 mnt | Uleg, Geprek & Torch di Cobek: 4.5 mnt | Angkat dgn Solet ke piring + 2 slice timun: 1.5 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Siapkan lembaran mozarella pipih kotak dari showcase (DILARANG thawing mozarella di magicom, air panas, atau warmer ayam).' },
      { nomor: 2, teks: 'Ulek cabai rawit sesuai pesanan, sedikit tomat segar, dan 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi) di cobek batu hingga halus.' },
      { nomor: 3, teks: 'Ambil ayam krispi hangat dari warmer, letakkan di cobek dan geprek memar merata.' },
      { nomor: 4, teks: 'Letakkan lembaran keju mozarella di atas ayam SAAT MASIH DI COBEK BATU, nyalakan gas torch, dan bakar hingga mozarella meleleh lumer kecokelatan merata.', isKritis: true },
      { nomor: 5, teks: 'Pindahkan ayam geprek mozarella menggunakan solet secara hati-hati (posisi mozarella di atas) ke piring besar.', isKritis: true },
      { nomor: 6, teks: 'Tambahkan 2 slice timun segar di samping ayam lalu sajikan segera.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Di mana proses torching keju Mozarella wajib dilakukan?', kunci: 'Wajib di atas cobek batu sebelum dipindahkan menggunakan solet ke piring saji.' },
      { tanya: 'Tiga cara apa yang DILARANG KERAS untuk men-thawing keju Mozarella sesuai SOP Preparasi Material?', kunci: 'Dilarang men-thawing mozarella dengan cara dimasukkan ke magicom nasi, air panas, atau warmer ayam.' }
    ]
  },
  {
    id: 'd1-s3-sambal-1-variant',
    nama: 'Sambal Bawang',
    kode: 'HC-D1-S1-07',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kitchen',
    stdDetik: 1200,
    targetWaktuMenit: 20.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 30,
    gramaturLabel: '30g / porsi (1 resep = 6 porsi)',
    deskripsi: 'Membuat Sambal Bawang 1 resep (6 porsi @30 gr): rawit merah 150 gr, baput 35 gr, mix garam 7 gr, goreng 200 ml minyak 3-5 mnt, uleg halus (DILARANG diblender), siram 60 ml minyak bekas goreng, sajikan di mangkuk/piring saji (HC-SOP-11-PKP).',
    alatBahan: 'Alat: Pisau, Wajan, Cobek & Ulekan (dilarang blender), Mangkuk Stainless / Piring Saji, Timbangan Digital. Bahan (1 Resep = 6 Porsi): Cabai rawit merah 150 gr, Bawang putih 35 gr, Mix garam 7 gr, Minyak goreng bahan 200 ml, Minyak siram 60 ml.',
    titikKritis: [
      'Potong cabai rawit merah (150 gr) & baput (35 gr) jadi 2 bagian, goreng di 200 ml minyak api kecil 3-5 menit sampai layu',
      'Uleg halus bersama 7 gr mix garam — DILARANG DIBLENDER',
      'Panaskan 60 ml minyak bekas goreng bahan lalu siram ke sambal di mangkuk stainless, aduk rata & cicip',
      '1 resep = 6 porsi (@30 gr/porsi); setelah dingin pindahkan ke wadah/mangkuk saji display showcase (resep mentah 3 hari; matang 8 jam suhu ruang / 2 hari showcase; pastikan tidak beku saat disajikan)'
    ],
    tahapanWaktu: {
      persiapanMenit: 5.0,
      prosesMasakMenit: 12.0,
      finishingPlatingMenit: 3.0,
      persiapanDetik: 300,
      prosesMasakDetik: 720,
      finishingPlatingDetik: 180,
      keterangan: 'Prep: 5 mnt (Potong cabai & baput 2 bagian) | Masak: 12 mnt (Goreng layu 3-5 mnt, uleg manual + 7g mix garam, siram 60 ml minyak panas) | Platting/Display: 3 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Cuci bersih lalu potong cabai rawit merah (150 gr) dan bawang putih (35 gr) menjadi 2 bagian.' },
      { nomor: 2, teks: 'Panaskan 200 ml minyak goreng dengan api kecil, lalu goreng cabai dan bawang putih hingga layu selama 3–5 menit, kemudian tiriskan.', isKritis: true },
      { nomor: 3, teks: 'Uleg halus cabai dan bawang putih bersama 7 gr mix garam di cobek (DILARANG DIBLENDER).', isKritis: true },
      { nomor: 4, teks: 'Pindahkan sambal uleg ke mangkuk stainless.' },
      { nomor: 5, teks: 'Panaskan 60 ml minyak bekas menggoreng bahan tadi, siramkan ke sambal, aduk rata dan cicipi rasa.', isKritis: true },
      { nomor: 6, teks: 'Setelah dingin, pindahkan ke wadah/mangkuk saji display (1 resep = 6 porsi @30 gr; simpan showcase tahan 2 hari / 8 jam suhu ruang; pastikan tidak beku saat disajikan).', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Mengapa Sambal Bawang tidak boleh diblender dan berapa gram mix garam per resep?', kunci: 'SOP mewajibkan diuleg manual agar tekstur dan aroma khas terjaga; takaran mix garam adalah 7 gr untuk 150 gr rawit merah & 35 gr bawang putih.' },
      { tanya: 'Berapa porsi hasil 1 resep Sambal Bawang, berat per porsi, dan daya simpannya?', kunci: '1 resep menghasilkan 6 porsi @30 gr per porsi; tahan 8 jam di suhu ruang dan 2 hari di showcase (resep mentah 3 hari).' }
    ]
  },
  {
    id: 'd1-s3-geprek-keju-parut',
    nama: 'Geprek Keju Parut',
    kode: 'HC-D1-S1-08',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Geprek',
    stdDetik: 300,
    targetWaktuMenit: 5.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai HC-SOP-11-PKP (Platting Makanan): Ulek cabai + tomat + 1 ml bumbu geprek (mix garam & terasi), geprek ayam di cobek batu, pindah ke piring besar TERLEBIH DAHULU, parut keju cheddar langsung di atas piring (dilarang di cobek), rapikan pakai solet + 2 slice timun di samping ayam.',
    alatBahan: 'Alat: Cobek Batu & Ulekan, Sendok Ukur 1 ml, Solet, Parutan Keju Stainless, Piring Besar. Bahan: 1 pcs Ayam krispi hangat, Cabai rawit sesuai pesanan, Sedikit tomat segar, Bumbu geprek 1 ml (mix garam & terasi), Blok Keju Cheddar (simpan tertutup di showcase), 2 slice Timun segar.',
    titikKritis: [
      'Ulek cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi) lalu geprek ayam merata di cobek',
      'Pindahkan ayam geprek ke piring besar TERLEBIH DAHULU sebelum memarut keju',
      'PARUT KEJU LANGSUNG DI ATAS PIRING (DILARANG memarut di atas cobek batu), lalu rapikan ceceran keju dengan solet',
      'Tambahkan 2 slice timun DI SAMPING ayam; simpan kembali keju parut di showcase dalam keadaan tertutup'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 3.5,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 30,
      prosesMasakDetik: 210,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 30 dtk | Geprek & Pindah ke Piring + Parut Keju: 3.5 mnt | Rapikan solet + 2 slice timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Ulek cabai rawit sesuai pesanan, sedikit tomat segar, dan 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi) di cobek batu.' },
      { nomor: 2, teks: 'Ambil ayam krispi hangat dari warmer, letakkan di cobek dan geprek memar merata.' },
      { nomor: 3, teks: 'Pindahkan ayam geprek ke piring besar TERLEBIH DAHULU menggunakan solet.', isKritis: true },
      { nomor: 4, teks: 'Parut keju cheddar langsung di atas piring menutupi permukaan ayam (DILARANG memarut di atas cobek).', isKritis: true },
      { nomor: 5, teks: 'Rapikan ceceran keju dengan solet bersih, tambahkan 2 slice timun segar di samping ayam, lalu simpan kembali keju tertutup di showcase.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Di mana keju cheddar harus diparut untuk menu Geprek Keju Parut dan bagaimana cara merapikannya?', kunci: 'Diparut langsung di atas piring saji setelah ayam geprek dipindahkan (dilarang di atas cobek), lalu ceceran keju dirapikan dengan solet.' }
    ]
  },
  {
    id: 'd1-s3-geprek-ayoli',
    nama: 'Geprek Ayoli',
    kode: 'HC-D1-S1-09',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Geprek',
    stdDetik: 300,
    targetWaktuMenit: 5.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai SOP-SausAyoli-01 (13 Mei 2026): Ulek cabai + tomat + 1 ml bumbu geprek (mix garam & terasi), geprek ayam lalu pindah dulu ke piring besar, aduk 1 porsi saus ayoli (chili oil + mayones) memakai GARPU hingga rata, tuang di atas ayam tanpa dibakar torch + 2 slice timun di samping ayam.',
    alatBahan: 'Alat: Cobek & Ulekan, Sendok Ukur 1 ml, Capitan Ayam, Garpu Pengaduk, Piring Besar. Bahan: 1 pcs Ayam krispi hangat, Cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi), 1 cup Saus Ayoli (showcase, masa simpan 5 hari), 2 slice Timun segar.',
    titikKritis: [
      'Ulek cabai + tomat + 1 ml bumbu geprek (mix garam & terasi), geprek ayam lalu pindahkan ke piring besar TERLEBIH DAHULU sebelum dituang saus ayoli',
      'Wajib aduk 1 cup saus ayoli (chili oil + mayones) menggunakan GARPU agar menyatu rata',
      'Saus Ayoli dituang segar langsung di atas ayam tanpa dibakar torch + wajib 2 slice timun segar di samping ayam',
      'Daya simpan Saus Ayoli di showcase pendingin maksimal 5 hari dari pengiriman produksi'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 3.5,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 30,
      prosesMasakDetik: 210,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 30 dtk | Geprek, Pindah Piring & Aduk Ayoli dgn Garpu: 3.5 mnt | Tuang + 2 slice timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Ulek cabai rawit sesuai pesanan, sedikit tomat segar, dan 1 ml bumbu geprek (mix garam & terasi) di cobek batu, lalu geprek ayam krispi hangat hingga memar merata.' },
      { nomor: 2, teks: 'Pindahkan ayam geprek ke piring besar TERLEBIH DAHULU menggunakan solet.', isKritis: true },
      { nomor: 3, teks: 'Ambil 1 cup Saus Ayoli (chili oil + mayones) dari showcase (masa simpan maks 5 hari), lalu aduk merata menggunakan GARPU.', isKritis: true },
      { nomor: 4, teks: 'Tuangkan saus ayoli ke atas permukaan ayam geprek secara merata tanpa dibakar torch.', isKritis: true },
      { nomor: 5, teks: 'Tambahkan 2 slice timun segar di samping ayam geprek lalu sajikan segera.' }
    ],
    autoQuestions: [
      { tanya: 'Alat apa yang wajib digunakan untuk mengaduk saus ayoli dan berapa hari daya simpannya di showcase?', kunci: 'Wajib diaduk pakai garpu agar chili oil dan mayones menyatu rata; daya simpan Saus Ayoli di showcase adalah 5 hari.' },
      { tanya: 'Apakah saus ayoli perlu dibakar menggunakan gas torch setelah dituang di atas ayam?', kunci: 'Tidak perlu dibakar torch; saus ayoli langsung dituang segar setelah diaduk rata dengan garpu.' }
    ]
  },

  // =========================================================================
  // DAY 1 - STATION 2 (GORENG AYAM, TELUR, SPINACH, INDOMIE, NASHVILLE, DLL)
  // =========================================================================
  {
    id: 'd1-s2-goreng-ayam',
    nama: 'Goreng Ayam',
    kode: 'HC-D1-S2-01',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 1200,
    targetWaktuMenit: 20.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 2500,
    gramaturLabel: 'Min 2 kg - Maks 3 kg / batch',
    deskripsi: 'Penepungan (dusting 2x) ayam termarinasi dan penggorengan deep fryer (kompor 175°C, termometer minyak 160°C), 2-3 kg per batch, goyang keranjang tiap 3 menit, goreng 12 menit (HC-SOP-11-PKP).',
    alatBahan: 'Alat: Deep Fryer, Termometer Minyak, Meja Dusting, Keranjang Celup Air, Ayakan Tepung, Japitan Ayam, Kontainer Ayam Matang. Bahan: Ayam termarinasi (tidak beku, suhu normal) 2-3 kg, Tepung bumbu (2 kg tepung utk 7-8 kg ayam besar), Air celupan, Minyak goreng.',
    titikKritis: [
      'Pastikan tangan bersih & kering; tuang tepung secukupnya (jangan langsung 2 kg); cek ayam tidak beku & suhu normal',
      'Masukkan ayam ke tepung satu per satu sambil dihitung (dilarang langsung menuang); cubit & ketuk meja dusting bagian dalam',
      'Set kompor 175°C & cek termometer minyak 160°C (dilarang memercikkan tepung untuk cek suhu; jika berasap tunggu turun ke 160°C)',
      'Goreng 2–3 kg selama 12 menit, goyangkan keranjang tiap 3 menit, pindahkan ke kontainer pakai japitan (dilarang dituang)'
    ],
    tahapanWaktu: {
      persiapanMenit: 6.0,
      prosesMasakMenit: 12.0,
      finishingPlatingMenit: 2.0,
      persiapanDetik: 360,
      prosesMasakDetik: 720,
      finishingPlatingDetik: 120,
      keterangan: 'Prep & Dusting 2x: 6 mnt | Goreng 160°C (goyang tiap 3 mnt): 12 mnt | Tiriskan & pindah pakai japitan: 2 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Pastikan tangan bersih & kering; tuang tepung ke meja dusting secukupnya (jangan langsung 2 kg; 2 kg tepung untuk 7–8 kg ayam besar).' },
      { nomor: 2, teks: 'Keluarkan ayam termarinasi yang sudah tidak beku & suhu normal; cek kondisi ayam (warna, tekstur, aroma, ukuran/berat).' },
      { nomor: 3, teks: 'Masukkan ayam ke tepung satu per satu sambil dihitung & dicatat (dilarang langsung dituang), cubit ayam dalam tepung agar melekat kuat, lalu ketuk perlahan ke meja dusting bagian dalam.', isKritis: true },
      { nomor: 4, teks: 'Masukkan ayam satu per satu ke air celupan lalu tiriskan (bila minyak belum 175°C biarkan ayam di keranjang pencelup, belum masuk dusting ke-2; ganti air celupan tiap pergantian shift); masukkan kembali ke tepung dan aduk tanpa memegang erat agar kriuk & keriting, lalu ketuk perlahan.', isKritis: true },
      { nomor: 5, teks: 'Nyalakan api kompor putar ke 175°C dan cek suhu minyak dengan termometer hingga 160°C (jika termometer rusak: percikkan air, DILARANG memercikkan tepung; jika minyak berasap tunggu turun ke 160°C).', isKritis: true },
      { nomor: 6, teks: 'Masukkan ayam yang sudah ditepungi minimal 2 kg dan maksimal 3 kg (kondisi khusus 1/2-1 kg atur 150°C, matikan api jika muncul asap; tanda suhu turun/api mati = minyak berbusa).', isKritis: true },
      { nomor: 7, teks: 'Goreng selama 12 menit dan goyangkan keranjang penggorengan setiap 3 menit agar tidak lengket & matang merata.', isKritis: true },
      { nomor: 8, teks: 'Angkat, tiriskan minyak, lalu pindahkan ke kontainer/warmer menggunakan japitan ayam (dilarang dituang; kaca warmer dibuka sedikit 10 menit awal agar tidak mengembun). Ayak tepung jika sudah bergerigil (dilarang mengayak 1 saringan penuh sekaligus).' }
    ],
    autoQuestions: [
      { tanya: 'Berapa setelan suhu kompor dan suhu termometer minyak saat menggoreng ayam krispi (2-3 kg), serta apa tandanya jika api mati?', kunci: 'Setelan kompor 175°C dan cek termometer minyak 160°C (jika rusak percikkan air, dilarang percikkan tepung). Tanda suhu turun/api mati adalah minyak berbusa saat menggoreng.' },
      { tanya: 'Apa yang harus dilakukan jika minyak belum mencapai suhu tapi ayam sudah dicelup air?', kunci: 'Biarkan ayam tetap di keranjang pencelup (diangkat dari air, belum dimasukkan ke penepungan kedua) sampai suhu siap.' },
      { tanya: 'Berapa lama waktu goreng ayam krispi dan setiap berapa menit keranjang digoyangkan?', kunci: 'Goreng selama 12 menit dan goyangkan keranjang penggorengan setiap 3 menit sekali.' }
    ]
  },
  {
    id: 'd1-s2-scrembel',
    nama: 'Scrembel',
    kode: 'HC-D1-S2-02',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 180,
    targetWaktuMenit: 3.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Membuat Scramble Egg resmi HARA: 1 butir telur + 1/4 gr sendok takar mix garam + 1 sdm takar susu UHT, goreng di 3 sdm besi minyak baru api sedang sambil diaduk terus (1 telur = 2 porsi) sesuai HC-SOP-11-PKP.',
    alatBahan: 'Alat: Mangkuk, Garpu/Pengocok, Wajan, Spatula, Sendok Besi, Sendok Takar 1/4 gr & 1 sdm, Toples Warmer Bawah, Piring Kecil. Bahan: 1 butir Telur, Mix garam 1/4 gr sendok takar, Susu UHT 1 sdm takar, Minyak goreng baru 3 sdm besi.',
    titikKritis: [
      'Takaran baku: 1 butir telur + 1/4 gr sendok takar mix garam + 1 sdm takar susu UHT, kocok rata',
      'Panaskan 3 sdm besi minyak goreng baru dengan api sedang',
      'Masak sambil diaduk terus hingga berbentuk scramble',
      '1 butir telur = 2 porsi; display di toples warmer bawah (bertahan 8 jam di showcase) atau platting di piring kecil'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 1.5,
      finishingPlatingMenit: 0.5,
      persiapanDetik: 60,
      prosesMasakDetik: 90,
      finishingPlatingDetik: 30,
      keterangan: 'Prep: 1 mnt (Kocok 1 telur + 1/4g mix garam + 1 sdm UHT) | Masak: 1.5 mnt (3 sdm minyak baru api sedang, aduk terus) | Platting Piring Kecil: 30 dtk'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Pecahkan 1 butir telur ke wadah, tambahkan 1/4 gr sendok takar mix garam dan 1 sdm takar susu UHT, lalu kocok hingga rata.', isKritis: true },
      { nomor: 2, teks: 'Panaskan 3 sdm besi minyak goreng baru di wajan dengan api sedang.', isKritis: true },
      { nomor: 3, teks: 'Tuang kocokan telur dan masak sambil diaduk terus hingga matang berbentuk scramble.', isKritis: true },
      { nomor: 4, teks: 'Angkat (1 telur = 2 porsi), simpan di toples display warmer bawah (bertahan 8 jam di showcase) atau platting langsung di piring kecil.' }
    ],
    autoQuestions: [
      { tanya: 'Sebutkan takaran bahan 1 kali masak Scramble Egg dan berapa porsi yang dihasilkan!', kunci: '1 butir telur + 1/4 gr sendok takar mix garam + 1 sdm takar susu UHT, dimasak dengan 3 sdm besi minyak baru. Hasilnya 2 porsi.' },
      { tanya: 'Di mana Scramble Egg didisplay dan berapa lama daya tahannya di showcase?', kunci: 'Didisplay dalam toples di warmer bawah; di showcase bertahan maksimal 8 jam.' }
    ]
  },
  {
    id: 'd1-s2-spinach',
    nama: 'Spinach',
    kode: 'HC-D1-S2-03',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 1800,
    targetWaktuMenit: 30.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 100,
    gramaturLabel: '100g bayam petik / 2,5g bumbu kentang',
    deskripsi: 'Membuat Bayam Goreng (Spinach) resmi HARA (target waktu 30 menit diukur dari mulai petik sampai selesai goreng): petik daun bayam dari batang hingga terkumpul 100 gr, cuci bersih & iris tipis, goreng langsung di wajan 500 ml minyak api sedang selama 90 detik (1,5 menit), tabur bumbu kentang 1/2 sdt (2,5 gr), platting piring kecil sesuai HC-SOP-11-PKP.',
    alatBahan: 'Alat: Pisau & Talenan, Wajan, Saringan Minyak, Timbangan Digital, Sendok Takar 1/2 sdt (2,5 gr) & 1 sdm, Toples Warmer Bawah, Piring Kecil. Bahan: Bayam segar (dipetik daunnya 100 gr), Minyak goreng 500 ml, Bumbu kentang 1/2 sdt (2,5 gr).',
    titikKritis: [
      'Target waktu diukur penuh dari mulai petik daun bayam hingga selesai digoreng (total target 30 menit / 1800 detik)',
      'Petik daun bayam segar dari batang hingga terkumpul 100 gr, cuci bersih lalu iris tipis-tipis (tanpa adonan tepung)',
      'Goreng di wajan berisi 500 ml minyak dengan api sedang tepat 90 detik (1,5 menit) sampai kering krispi',
      'Tiriskan minyak lalu taburi 1/2 sdt (2,5 gr) bumbu kentang; 1 porsi = 2 sdm takar (display di toples warmer bawah max 1x24 jam suhu ruang atau platting di piring kecil)'
    ],
    tahapanWaktu: {
      persiapanMenit: 27.0,
      prosesMasakMenit: 1.5,
      finishingPlatingMenit: 1.5,
      persiapanDetik: 1620,
      prosesMasakDetik: 90,
      finishingPlatingDetik: 90,
      keterangan: 'Petik & Prep: 27 mnt (Petik 100g daun bayam dari batang, cuci bersih, tiriskan & iris tipis) | Goreng: 90 dtk (500 ml minyak api sedang sampai selesai goreng) | Finishing: 1.5 mnt (Tiriskan, tabur 2,5g bumbu kentang & platting piring kecil)'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Petik daun bayam segar dari batang hingga terkumpul 100 gr (timer diukur mulai dari proses petik), cuci bersih, tiriskan lalu iris tipis-tipis.', isKritis: true },
      { nomor: 2, teks: 'Panaskan 500 ml minyak goreng di wajan menggunakan api sedang.' },
      { nomor: 3, teks: 'Masukkan irisan daun bayam dan goreng selama 90 detik (1,5 menit) sampai selesai goreng kering krispi.', isKritis: true },
      { nomor: 4, teks: 'Angkat dan tiriskan minyak hingga tuntas, lalu taburkan 1/2 sdt (2,5 gr) bumbu kentang dan aduk rata.', isKritis: true },
      { nomor: 5, teks: 'Display dalam toples di warmer bawah (max 1x24 jam suhu ruang) atau platting 1 porsi = 2 sdm takar di piring kecil.' }
    ],
    autoQuestions: [
      { tanya: 'Berapa volume minyak, lama goreng, dan takaran bumbu untuk Bayam Goreng (Spinach)?', kunci: '500 ml minyak di wajan api sedang, digoreng selama 90 detik (1,5 menit), lalu ditaburi 1/2 sdt (2,5 gr) bumbu kentang (target waktu praktik 30 menit diukur dari mulai petik 100 gr daun bayam sampai selesai goreng).' },
      { tanya: 'Berapa takaran penyajian 1 porsi Bayam Goreng (Spinach) di piring?', kunci: '1 porsi = 2 sdm takar disajikan di piring kecil.' }
    ]
  },
  {
    id: 'd1-s2-indomie-geprek',
    nama: 'Indomie Geprek',
    kode: 'HC-D1-S2-04',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Geprek',
    stdDetik: 300,
    targetWaktuMenit: 5.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai HC-SOP-11-PKP (Indomie & Platting Makanan): Rebus 500 ml air mendidih, masukkan Indomie ± 2 menit, saring & dinginkan, aduk di mangkok bumbu; platting bersebelahan dengan ayam geprek (cabai + tomat + 1 ml mix garam & terasi) di piring besar + 2 slice timun segar di samping ayam.',
    alatBahan: 'Alat: Panci Rebus, Saringan Mi, Mangkok Aduk, Cobek & Ulekan, Sendok Ukur 1 ml, Piring Besar. Bahan: 500 ml Air, 1 bungkus Indomie, 1 pcs Ayam krispi hangat, Cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi), 2 slice Timun segar.',
    titikKritis: [
      'Rebus 500 ml air sampai mendidih, masukkan Indomie dan diamkan ± 2 menit sampai matang (tidak overcooked)',
      'Saring dan dinginkan sebentar lalu pindahkan ke mangkok berisi bumbu Indomie, aduk merata',
      'Ulek cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi) lalu geprek ayam krispi hangat merata',
      'Platting di piring besar: tata Indomie & ayam geprek bersebelahan rapi + 2 slice timun segar DI SAMPING ayam geprek'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 3.0,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 60,
      prosesMasakDetik: 180,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 1 mnt (Didihkan 500 ml air & tuang bumbu di mangkok) | Masak: 3 mnt (Rebus ± 2 mnt + geprek ayam) | Platting piring besar + 2 slice timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Rebus 500 ml air di dalam panci sampai mendidih.' },
      { nomor: 2, teks: 'Masukkan Indomie ke dalam panci air mendidih dan diamkan ± 2 menit sampai matang.', isKritis: true },
      { nomor: 3, teks: 'Saring dan dinginkan sebentar, lalu pindahkan ke mangkok yang sudah berisi bumbu Indomie dan aduk hingga merata.', isKritis: true },
      { nomor: 4, teks: 'Ulek cabai rawit sesuai pesanan, sedikit tomat segar, dan 1 ml bumbu geprek (mix garam & terasi) di cobek batu, lalu geprek ayam krispi hangat hingga merata.' },
      { nomor: 5, teks: 'Platting di piring besar: tata Indomie dan ayam geprek bersebelahan rapi, lalu tambahkan 2 slice timun segar DI SAMPING ayam geprek.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Berapa volume air dan durasi perebusan Indomie sesuai SOP Masak & Rebus?', kunci: '500 ml air mendidih, diamkan ± 2 menit sampai matang.' },
      { tanya: 'Bagaimana standar platting Indomie Ayam Geprek di atas piring saji?', kunci: 'Disajikan di piring besar dengan Indomie dan ayam geprek ditata bersebelahan serta ditambah 2 slice timun segar di samping ayam.' }
    ]
  },
  {
    id: 'd1-s2-nashville',
    nama: 'Nashville',
    kode: 'HC-D1-S2-05',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Geprek',
    stdDetik: 120,
    targetWaktuMenit: 2.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 30,
    gramaturLabel: '30g celupan + 1g boncabe',
    deskripsi: 'Sesuai HC-SOP-11-PKP (Pencelupan Hot Nashville & Platting Makanan): 30 gr celupan sesuai level (Biru Lv 1, Kuning Lv 2, Merah Lv 3), aduk bumbu & minyaknya, diamkan ayam 1 menit, tiriskan di peniris nashville, platting di piring besar + tabur boncabe 1 gr (sendok takar 1 ml) + saus botolan, waktu penyajian 2 menit.',
    alatBahan: 'Alat: Wadah Celupan Nashville, Wadah Kecil Boncabe, Japitan Ayam, Peniris Nashville, Sendok Takar 1 gr (1 ml), Piring Besar. Bahan: 1 pcs Ayam krispi matang, 30 gr bumbu celupan Hot Nashville (Biru Lv 1 / Kuning Lv 2 / Merah Lv 3; simpan suhu ruang tertutup rapat, 1 bks = 700 gr), Boncabe 1 gr, Saus botolan.',
    titikKritis: [
      'Siapkan 30 gr celupan Hot Nashville sesuai level (Biru Lv 1, Kuning Lv 2, Merah Lv 3) dan aduk bumbu beserta minyaknya hingga rata (simpan di suhu ruang biasa tertutup rapat)',
      'Masukkan ayam krispi dan diamkan tepat 1 menit, lalu angkat & tiriskan di peniris nashville sampai minyak berkurang',
      'Taburkan boncabe 1 gr (sendok takar 1 ml) secara merata (waktu penyajian 2 menit)',
      'Platting rapi di piring besar + saus botolan (jika ada extra scramble/spinach diletakkan di samping ayam di atas piring)'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 1.0,
      finishingPlatingMenit: 0.5,
      persiapanDetik: 30,
      prosesMasakDetik: 60,
      finishingPlatingDetik: 30,
      keterangan: 'Prep: 30 dtk (Aduk 30g bumbu & minyak) | Rendam: 1 mnt | Tiriskan, platting piring & tabur boncabe 1g: 30 dtk'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Ambil 1 pcs ayam krispi matang sesuai pesanan dari warmer.' },
      { nomor: 2, teks: 'Siapkan 30 gr bumbu celupan Hot Nashville sesuai level (Biru Lv 1, Kuning Lv 2, Merah Lv 3) lalu aduk bumbu dan minyaknya hingga rata.', isKritis: true },
      { nomor: 3, teks: 'Masukkan ayam ke dalam bumbu celupan dan diamkan selama 1 menit, kemudian angkat dan tiriskan di peniris nashville sampai minyak berkurang.', isKritis: true },
      { nomor: 4, teks: 'Platting ayam di atas piring besar (sajikan dengan saus botolan; jika ada extra scramble/spinach tata di samping ayam).', isKritis: true },
      { nomor: 5, teks: 'Taburkan boncabe 1 gr (sendok takar 1 ml) secara merata di atas ayam lalu siap disajikan (total waktu penyajian 2 menit). Tutup rapat kembali wadah bumbu di suhu ruang biasa.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Berapa gram bumbu celupan, lama perendaman, dan takaran boncabe untuk Ayam Hot Nashville potong?', kunci: '30 gr bumbu celupan, diamkan 1 menit, dan tabur boncabe 1 gr (sendok takar 1 ml) merata.' },
      { tanya: 'Sebutkan kode warna level kepedasan Hot Nashville dan cara penyimpanan bumbunya!', kunci: 'Biru = Level 1, Kuning = Level 2, Merah = Level 3; bumbu disimpan di suhu ruang biasa dalam wadah tertutup rapat (1 bungkus 700 gr).' }
    ]
  },
  {
    id: 'd1-s2-krispi-mentai',
    nama: 'Krispi Mentai',
    kode: 'HC-D1-S2-06',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Geprek',
    stdDetik: 300,
    targetWaktuMenit: 5.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai SOP-AyamSausMentai-01 (11 Mei 2026): Letakkan ayam krispi utuh di atas COBEK BATU (tanpa digeprek), beri saus mentai merata, bakar dengan gas torch di atas cobek hingga sedikit kecokelatan harum, lalu pindahkan memakai 2 BUAH SOLET ke piring besar + 2 slice timun di samping ayam.',
    alatBahan: 'Alat: Cobek Batu, Gas Portable & Torch, Capitan Ayam, 2 Buah Solet, Piring Besar. Bahan: 1 pcs Ayam krispi hangat utuh, Saus Mentai HARA (showcase, masa simpan 5 hari), 2 slice Timun segar.',
    titikKritis: [
      'Ayam krispi disajikan UTUH (tidak digeprek) dan diletakkan di atas COBEK BATU saat pemberian saus & torch',
      'Bakar saus mentai dengan gas torch merata hingga sedikit kecokelatan & harum (dilarang torch di atas piring)',
      'WAJIB gunakan 2 buah solet saat memindahkan ayam ke piring besar agar tetap utuh tidak rusak',
      'Sertakan 2 slice timun segar di samping ayam; daya simpan Saus Mentai di showcase maksimal 5 hari dari pengiriman produksi'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 3.0,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 60,
      prosesMasakDetik: 180,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 1 mnt | Saus Mentai & Torch di Cobek Batu: 3 mnt | Pindah 2 Solet ke piring + 2 slice timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Ambil ayam krispi hangat utuh sesuai pesanan, letakkan di atas COBEK BATU (TIDAK DIGEPREK).', isKritis: true },
      { nomor: 2, teks: 'Tambahkan Saus Mentai (simpan showcase, masa simpan maks 5 hari) secara merata di permukaan kulit ayam.' },
      { nomor: 3, teks: 'Bakar saus mentai menggunakan gas torch di atas cobek batu hingga sedikit kecokelatan dan beraroma harum merata.', isKritis: true },
      { nomor: 4, teks: 'Pindahkan ayam krispi mentai menggunakan 2 BUAH SOLET ke piring besar secara rapi + 2 slice timun segar di samping ayam.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Di mana ayam Krispi Mentai diletakkan saat di-torch dan alat apa untuk memindahkannya?', kunci: 'Diletakkan utuh (tidak digeprek) di atas cobek batu saat di-torch, lalu dipindahkan ke piring saji menggunakan 2 buah solet.' },
      { tanya: 'Berapa hari daya simpan Saus Mentai di dalam showcase?', kunci: '5 hari sejak pengiriman dari produksi Central Kitchen.' }
    ]
  },
  {
    id: 'd1-s2-geprek-mentai',
    nama: 'Geprek Mentai',
    kode: 'HC-D1-S2-07',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Geprek',
    stdDetik: 420,
    targetWaktuMenit: 7.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai SOP-AyamSausMentai-01 (11 Mei 2026): Ulek sambal (cabai + tomat + 1 ml mix garam & terasi), geprek ayam lalu sisihkan & padatkan perlahan di cobek batu, lumuri saus mentai, bakar gas torch di atas cobek hingga sedikit kecokelatan, angkat memakai 2 BUAH SOLET ke piring besar + 2 slice timun di samping ayam.',
    alatBahan: 'Alat: Cobek Batu & Ulekan, Sendok Ukur 1 ml, Gas Portable & Torch, Capitan Ayam, 2 Buah Solet, Piring Besar. Bahan: 1 pcs Ayam krispi hangat, Cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi), Saus Mentai HARA (showcase, masa simpan 5 hari), 2 slice Timun segar.',
    titikKritis: [
      'Sisihkan & padatkan ayam geprek perlahan di cobek batu agar rapi sebelum dilumuri saus mentai',
      'Bakar gas torch WAJIB di atas cobek batu hingga permukaan saus sedikit kecokelatan harum (dilarang torch di atas piring)',
      'WAJIB gunakan 2 buah solet saat mengangkat ayam ke piring besar agar tetap utuh tidak hancur',
      'Wajib sertakan 2 slice timun segar di samping ayam; daya simpan Saus Mentai di showcase 5 hari dari pengiriman produksi'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 4.5,
      finishingPlatingMenit: 1.5,
      persiapanDetik: 60,
      prosesMasakDetik: 270,
      finishingPlatingDetik: 90,
      keterangan: 'Prep: 1 mnt | Geprek, Padatkan, Mentai & Torch di Cobek: 4.5 mnt | Angkat 2 Solet ke piring + 2 slice timun: 1.5 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Siapkan bumbu sambal geprek di cobek batu: cabai rawit sesuai pesanan + sedikit tomat segar + 1 ml sendok ukur (1/4 sdt) bumbu geprek (mix garam & terasi), ulek hingga halus.' },
      { nomor: 2, teks: 'Geprek ayam krispi hangat hingga merata, lalu sisihkan dan padatkan perlahan agar rapi dan mudah dipindahkan.', isKritis: true },
      { nomor: 3, teks: 'Tambahkan Saus Mentai (showcase, masa simpan maks 5 hari) merata di atas ayam, lalu bakar menggunakan gas torch di atas cobek batu hingga sedikit kecokelatan harum.', isKritis: true },
      { nomor: 4, teks: 'Angkat ayam geprek mentai menggunakan 2 BUAH SOLET ke piring besar secara rapi, lalu tambahkan 2 slice timun segar di samping ayam.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Mengapa memindahkan Ayam Geprek Mentai harus menggunakan 2 buah solet?', kunci: 'Agar ayam yang sudah digeprek dan dipadatkan bersama saus mentai tetap utuh rapi dan tidak patah/hancur.' },
      { tanya: 'Berapa lama daya simpan Saus Mentai di showcase pendingin?', kunci: '5 hari sejak pengiriman dari produksi Central Kitchen.' }
    ]
  },
  {
    id: 'd1-s2-krisbar-ori',
    nama: 'Krisbar Ori',
    kode: 'HC-D1-S2-08',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 240,
    targetWaktuMenit: 4.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai HC-SOP-11-PKP (Ayam Krisbar Potong & Utuh): Panaskan grill pan krisbar api sedang, celup ayam krispi matang ke bumbu krisbar lalu bakar sampai kecokelatan (WAJIB 2x celup & 2x bakar), platting utuh tanpa digeprek di piring besar + 2 slice timun di samping ayam; cuci grill pan setiap 3x pemakaian pakai busa kasar (dilarang kawat).',
    alatBahan: 'Alat: Kompor & Wajan Grill Pan Krisbar, Capitan Ayam, Wadah Bumbu Krisbar Bertutup, Saringan Bumbu, Piring Besar. Bahan: 1 pcs Ayam krispi matang, Bumbu Krisbar resmi HARA, 2 slice Timun segar.',
    titikKritis: [
      'Panaskan grill pan krisbar api sedang & aduk perlahan bumbu krisbar; WAJIB 2x celup ke bumbu krisbar & 2x bakar di grill pan sampai kecokelatan harum',
      'Platting utuh (tanpa digeprek) di piring besar + 2 slice timun segar di samping ayam',
      'Saring bumbu krisbar tiap pergantian shift/closing/saat banyak remahan, tutup wadah selama pemakaian (terbuka simpan showcase, belum terbuka simpan freezer 1 bulan)',
      'Cuci Grill Pan Krisbar setiap 3 kali pemakaian menggunakan air dan busa kasar (DILARANG menggunakan busa kawat)'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 3.0,
      finishingPlatingMenit: 0.5,
      persiapanDetik: 30,
      prosesMasakDetik: 180,
      finishingPlatingDetik: 30,
      keterangan: 'Prep: 30 dtk (Panaskan grill pan & aduk bumbu) | Celup & Bakar Grill 2x: 3 mnt | Platting piring besar utuh + 2 timun: 30 dtk'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Panaskan wajan Grill Pan Krisbar dengan api sedang; buka wadah bumbu krisbar dan aduk perlahan agar karamel tidak mengendap.' },
      { nomor: 2, teks: 'Ambil ayam krispi matang dari warmer, celupkan ke bumbu krisbar (pencelupan ke-1), lalu bakar menggunakan grill krisbar sampai berwarna kecokelatan.', isKritis: true },
      { nomor: 3, teks: 'Angkat dan celupkan kembali ke bumbu krisbar (total WAJIB 2x pencelupan) lalu bakar kembali hingga kecokelatan harum.', isKritis: true },
      { nomor: 4, teks: 'Platting utuh (tanpa digeprek) di piring besar lalu tambahkan 2 slice timun segar di samping ayam.', isKritis: true },
      { nomor: 5, teks: 'Tutup kembali wadah bumbu krisbar (saring tiap pergantian shift/closing/banyak remahan; terbuka di showcase, belum terbuka di freezer 1 bulan) dan cuci Grill Pan Krisbar setiap 3x pemakaian pakai busa kasar (DILARANG busa kawat).' }
    ],
    autoQuestions: [
      { tanya: 'Berapa kali ayam Krisbar dicelup ke bumbu krisbar dan bagaimana cara perawatan grill pan-nya?', kunci: 'Wajib 2 kali celup dan 2 kali bakar di grill pan sampai kecokelatan; Grill Pan wajib dicuci setiap 3x pemakaian dengan air & busa kasar (dilarang busa kawat).' }
    ]
  },
  {
    id: 'd1-s2-krispi-ayoli',
    nama: 'Krispi Ayoli',
    kode: 'HC-D1-S2-09',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Geprek',
    stdDetik: 240,
    targetWaktuMenit: 4.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Sesuai SOP-SausAyoli-01 (13 Mei 2026): Ayam krispi utuh diletakkan di piring besar, aduk 1 cup saus ayoli (chili oil + mayones) memakai GARPU hingga rata, tuang segar tanpa dibakar torch + 2 slice timun di samping ayam.',
    alatBahan: 'Alat: Piring Besar, Capitan Ayam, Garpu Pengaduk. Bahan: 1 pcs Ayam krispi utuh, 1 cup Saus Ayoli (showcase, masa simpan 5 hari), 2 slice Timun segar.',
    titikKritis: [
      'Ayam disajikan utuh (tidak digeprek) dan diletakkan rapi di piring besar',
      'Wajib aduk 1 cup saus ayoli (chili oil + mayones) menggunakan GARPU hingga menyatu rata',
      'Saus ayoli langsung dituang segar di atas ayam tanpa dibakar torch + 2 slice timun segar di samping ayam',
      'Daya simpan Saus Ayoli di showcase pendingin maksimal 5 hari dari pengiriman produksi'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 2.5,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 30,
      prosesMasakDetik: 150,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 30 dtk | Aduk Saus Ayoli dgn Garpu: 2.5 mnt | Tuang di piring + 2 slice timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Letakkan ayam krispi hangat utuh (tidak digeprek) di atas piring besar dengan rapi.' },
      { nomor: 2, teks: 'Ambil 1 cup Saus Ayoli (chili oil + mayones) dari showcase (masa simpan maks 5 hari), aduk rata menggunakan GARPU.', isKritis: true },
      { nomor: 3, teks: 'Tuangkan saus ayoli merata di atas kulit ayam krispi tanpa dibakar torch, lalu tambahkan 2 slice timun segar di samping ayam.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Apakah saus ayoli perlu dibakar dengan gas torch dan berapa lama daya simpannya?', kunci: 'Tidak perlu di-torch; langsung diaduk pakai garpu dan dituang segar. Daya simpan Saus Ayoli di showcase adalah 5 hari.' }
    ]
  },
  {
    id: 'd1-s3-goreng-terong',
    nama: 'Goreng Terong',
    kode: 'HC-D1-S2-10',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 1200,
    targetWaktuMenit: 20.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Terong Krispi resmi HC-SOP-11-PKP: pilih terong ukuran sedang, potong 20 slice/buah (besar lurus, kecil miring), uleg halus 2 siung baput & 5 sdm (75 gr) mix garam + 1 L air marinasi 10 menit, penepungan 2x, goreng deep fryer 150°C 5 menit bolak-balik, platting 1 porsi = 10 slice di piring kecil (mentah disimpan ruang terbuka kering maks 3 hari, DILARANG di showcase).',
    alatBahan: 'Alat: Pisau & Talenan, Cobek & Ulekan, Wadah Marinasi Extra, Meja Dusting, Deep Fryer 150°C, Piring Kecil. Bahan: 1 buah Terong Ungu sedang (20 slice), 2 siung Bawang putih, 5 sdm (75 gr) Mix garam, 1 L Air marinasi, Tepung breader, Saos botol.',
    titikKritis: [
      'Terong mentah HANYA boleh disimpan di ruang terbuka & kering (DILARANG disimpan di showcase) maks 3 hari; terong matang di warmer maks 1 jam',
      '1 buah terong sedang dipotong menjadi 20 slice (bagian besar potong lurus, bagian kecil potong miring)',
      'Uleg halus 2 siung bawang putih & 5 sdm (75 gr) mix garam, larutkan di 1 L air pada wadah marinasi extra, rendam terong tepat 10 menit',
      'Penepungan 2x lalu goreng di deep fryer suhu 150°C selama 5 menit bolak-balik; platting 1 porsi isi 10 slice di piring kecil + saos botol'
    ],
    tahapanWaktu: {
      persiapanMenit: 12.0,
      prosesMasakMenit: 6.0,
      finishingPlatingMenit: 2.0,
      persiapanDetik: 720,
      prosesMasakDetik: 360,
      finishingPlatingDetik: 120,
      keterangan: 'Prep: 12 mnt (Potong 20 slice, uleg bumbu & marinasi 10 mnt) | Goreng: 6 mnt (Dusting 2x & goreng 150°C 5 mnt) | Platting piring kecil 10 slice: 2 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Cuci bersih dan pilih 1 buah terong ungu ukuran sedang, lalu potong menjadi 20 slice per buah (terong besar potong lurus, terong kecil potong miring).', isKritis: true },
      { nomor: 2, teks: 'Uleg 2 siung bawang putih dan 5 sdm (75 gr) mix garam sampai halus, pindahkan ke tempat marinasi extra, tambahkan 1 liter air dan aduk rata, lalu rendam terong selama 10 menit.', isKritis: true },
      { nomor: 3, teks: 'Lakukan penepungan 2x (masukkan ke tepung breader aduk pelan -> celup ke air angkat tiriskan -> masukkan kembali ke tepung kedua aduk pelan merata).' },
      { nomor: 4, teks: 'Goreng di deep fryer suhu 150°C selama 5 menit sambil dibolak-balik.', isKritis: true },
      { nomor: 5, teks: 'Angkat dan tiriskan minyak, lalu platting 1 porsi isi 10 slice terong krispi di piring kecil bersama saos botol.' }
    ],
    autoQuestions: [
      { tanya: 'Di mana terong mentah wajib disimpan dan mengapa dilarang masuk showcase?', kunci: 'Hanya boleh di ruangan terbuka dan kering (maks 3 hari); dilarang di showcase karena suhu dingin membuat terong cepat lembek & berbintik hitam.' },
      { tanya: 'Bagaimana cara membuat air marinasi extra terong dan berapa slice untuk 1 porsi saji?', kunci: 'Uleg halus 2 siung bawang putih + 5 sdm (75 gr) mix garam lalu larutkan di 1 L air, rendam 10 menit. 1 buah terong jadi 20 slice, 1 porsi saji isi 10 slice.' }
    ]
  },
  {
    id: 'd1-s3-goreng-ayam-utuh',
    nama: 'Goreng Ayam Utuh',
    kode: 'HC-D1-S2-11',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 1200,
    targetWaktuMenit: 20.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Menggoreng Ayam Utuh penepungan 2x pada suhu minyak 150°C, masukkan pelan posisi dimekarkan, goreng ± 12 menit, bolak-balik setiap 3 menit, lalu platting di piring besar posisi tengkurap rapi (dilarang terlentang) + sambal bawang, sambal daun jeruk & 5 potong timun (HC-SOP-11-PKP).',
    alatBahan: 'Alat: Deep Fryer 150°C, Termometer Minyak, Meja Dusting, Japitan Panjang, Piring Besar. Bahan: 1 ekor Ayam Utuh marinasi, Tepung bumbu, Sambal Bawang (30g), Sambal Daun Jeruk (30g), 5 potong Timun segar.',
    titikKritis: [
      'Suhu minyak deep fryer stabil di 150°C; lakukan penepungan 2x hingga ke rongga dada/paha',
      'Masukkan ayam utuh pelan-pelan dalam posisi dimekarkan',
      'Goreng ± 12 menit dan bolak-balik setiap 3 menit sekali agar matang merata; angkat saat mengambang/kering',
      'Platting di piring besar posisi tengkurap rapi (DILARANG terlentang) dilengkapi sambal bawang, sambal daun jeruk, dan 5 potong timun segar'
    ],
    tahapanWaktu: {
      persiapanMenit: 5.0,
      prosesMasakMenit: 12.0,
      finishingPlatingMenit: 3.0,
      persiapanDetik: 300,
      prosesMasakDetik: 720,
      finishingPlatingDetik: 180,
      keterangan: 'Prep & Dusting 2x: 5 mnt | Goreng 150°C (balik tiap 3 mnt): 12 mnt | Tiriskan & Platting Piring Besar: 3 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Pastikan suhu minyak deep fryer stabil di 150°C.', isKritis: true },
      { nomor: 2, teks: 'Lakukan penepungan 2x pada ayam utuh termarinasi secara merata hingga ke rongga paha dan sayap.' },
      { nomor: 3, teks: 'Masukkan ayam utuh pelan-pelan ke dalam minyak 150°C dalam posisi dimekarkan.', isKritis: true },
      { nomor: 4, teks: 'Goreng selama ± 12 menit sambil menjaga kestabilan suhu minyak, dan bolak-balik setiap 3 menit sekali agar matang merata.', isKritis: true },
      { nomor: 5, teks: 'Ketika ayam sudah mengambang/kering keemasan, angkat dan tiriskan.' },
      { nomor: 6, teks: 'Platting di piring besar dengan posisi ayam utuh tengkurap rapi (DILARANG terlentang), lengkapi dengan sambal bawang, sambal daun jeruk, dan 5 potong timun segar di sampingnya.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Berapa suhu minyak, durasi goreng, dan interval membalik Ayam Utuh?', kunci: 'Suhu minyak 150°C, digoreng ± 12 menit, dan dibolak-balik setiap 3 menit sekali.' },
      { tanya: 'Bagaimana posisi ayam utuh saat platting di piring dan apa saja pelengkap wajibnya?', kunci: 'Posisi ayam tengkurap rapi (dilarang terlentang), dilengkapi sambal bawang, sambal daun jeruk, dan 5 potong timun segar.' }
    ]
  },
  {
    id: 'd1-s3-nasgor-geprek',
    nama: 'Nasgor Geprek',
    kode: 'HC-D1-S2-12',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 420,
    targetWaktuMenit: 7.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 170,
    gramaturLabel: 'Nasi 170g & Bumbu ECO 20g (Wajib Timbang TARE)',
    deskripsi: 'Sesuai SOP-NasGorTelur-02 Revisi 02 (10 Okt 2025): Nasi 170 gr (WAJIB TIMBANG TARE), Minyak 15 ml, Mix sayur 30 gr, Bumbu Nasi Goreng ECO 20 gr (WAJIB TIMBANG TARE), masak API BESAR 3–4 menit + ayam geprek (cabai + tomat + 1 ml mix garam & terasi), platting di piring besar + WAJIB 2 slice timun.',
    alatBahan: 'Alat: Timbangan Digital (TARE/ZERO), Wajan Wok, Sutil/Spatula, Sendok Takar 15 ml & 1 ml, Cobek & Ulekan, Piring Besar. Bahan: Nasi putih dingin 170 gr (timbang), Minyak 15 ml, Mix sayur 30 gr, Bumbu Nasgor ECO 20 gr (timbang), 1 pcs Ayam krispi + cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi), 2 slice Timun segar.',
    titikKritis: [
      'WAJIB TIMBANG TARE/ZERO: Nasi putih dingin 170 gr dan Bumbu Nasi Goreng ECO 20 gr (jangan kira-kira)',
      'Tumis 30 gr mix sayur di 15 ml minyak (api sedang) -> masukkan 20 gr bumbu ECO tumis hingga harum',
      'Masukkan 170 gr nasi, tekan-tekan dengan sutil lalu ubah ke API BESAR, masak 3–4 menit hingga kering matang merata',
      'Geprek ayam dengan cabai + tomat + 1 ml bumbu geprek (mix garam & terasi), platting bersebelahan di piring besar + WAJIB 2 slice timun segar'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.5,
      prosesMasakMenit: 4.5,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 90,
      prosesMasakDetik: 270,
      finishingPlatingDetik: 60,
      keterangan: 'Prep & Timbang TARE: 1.5 mnt | Tumis Sayur+ECO, Masak Api Besar 3-4 mnt & Geprek Ayam: 4.5 mnt | Platting Piring Besar + 2 Timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'WAJIB TIMBANG (TARE/ZERO): Timbang 170 gr nasi putih dingin dan 20 gr bumbu nasi goreng ECO; siapkan 15 ml minyak & 30 gr mix sayur dengan sendok takar.', isKritis: true },
      { nomor: 2, teks: 'Panaskan wajan hingga benar-benar panas dengan api sedang, lalu tuangkan 15 ml minyak goreng.' },
      { nomor: 3, teks: 'Masukkan 30 gr mix sayur, tumis hingga sedikit layu, lalu masukkan 20 gr bumbu nasi goreng ECO dan tumis hingga harum beraroma sedap.', isKritis: true },
      { nomor: 4, teks: 'Masukkan 170 gr nasi putih dingin, aduk cepat dan tekan-tekan dengan sutil agar gumpalan pecah dan bumbu merata.' },
      { nomor: 5, teks: 'Ubah ke API BESAR, masak 3–4 menit sambil diaduk cepat hingga nasi matang kering sempurna (tidak lembek).', isKritis: true },
      { nomor: 6, teks: 'Ulek cabai rawit + sedikit tomat + 1 ml bumbu geprek (mix garam & terasi) di cobek batu, geprek ayam krispi hangat, lalu platting bersebelahan dengan nasi goreng di piring besar dan WAJIB tambahkan 2 slice timun segar.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Sebutkan takaran bahan 1 porsi Nasi Goreng sesuai SOP-NasGorTelur-02 Revisi 02!', kunci: 'Nasi putih 170 gr (wajib timbang), Bumbu Nasi Goreng ECO 20 gr (wajib timbang), Minyak goreng 15 ml, dan Mix sayur 30 gr.' },
      { tanya: 'Intensitas api apa yang digunakan setelah nasi dan bumbu ECO masuk wajan?', kunci: 'Ubah ke API BESAR dan masak 3–4 menit sambil diaduk cepat hingga matang kering merata.' }
    ]
  },
  {
    id: 'd1-s3-nasgor-telur',
    nama: 'Nasi Goreng Telur',
    kode: 'HC-D1-S2-13',
    day: 'Day 1',
    batch: 'Batch 1',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 360,
    targetWaktuMenit: 6.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 170,
    gramaturLabel: 'Nasi 170g & Bumbu ECO 20g (Wajib Timbang TARE)',
    deskripsi: 'Sesuai SOP-NasGorTelur-02 Revisi 02 (10 Okt 2025): Nasi 170 gr (WAJIB TIMBANG) + Bumbu ECO 20 gr (WAJIB TIMBANG) + 15 ml minyak + 30 gr mix sayur masak API BESAR + Telur Dadar (1 butir + 1 gr mix garam + 50 ml minyak), platting di piring besar + WAJIB 2 slice timun.',
    alatBahan: 'Alat: Timbangan Digital (TARE/ZERO), Wajan Wok, Sutil/Spatula, Sendok Takar, Mangkuk & Garpu/Whisk, Piring Besar. Bahan: Nasi putih dingin 170 gr (timbang), Minyak 15 ml, Mix sayur 30 gr, Bumbu Nasgor ECO 20 gr (timbang), 1 butir Telur segar, 1/2 sendok takar (1 gr) Mix garam, 50 ml Minyak goreng telur, 2 slice Timun segar.',
    titikKritis: [
      'WAJIB TIMBANG TARE/ZERO: Nasi putih dingin 170 gr dan Bumbu Nasi Goreng ECO 20 gr',
      'Tumis 30 gr mix sayur & 20 gr bumbu ECO di 15 ml minyak (api sedang) -> masuk nasi 170 gr -> masak API BESAR 3–4 menit',
      'Telur Dadar: 1 butir telur + 1/2 sendok takar (1 gr) mix garam kocok larut berbusa halus, goreng di 50 ml minyak api sedang hingga kecokelatan keemasan',
      'Platting rapi di piring besar dengan telur dadar di atas nasi goreng + WAJIB berikan 2 slice timun segar'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 4.0,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 60,
      prosesMasakDetik: 240,
      finishingPlatingDetik: 60,
      keterangan: 'Prep & Timbang TARE: 1 mnt | Masak Nasgor API BESAR & Telur Dadar: 4 mnt | Platting Piring Besar + 2 Timun: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'WAJIB TIMBANG (TARE/ZERO): Timbang 170 gr nasi putih dingin dan 20 gr bumbu nasi goreng ECO; siapkan 15 ml minyak & 30 gr mix sayur.', isKritis: true },
      { nomor: 2, teks: 'Panaskan wajan api sedang + 15 ml minyak, tumis 30 gr mix sayur hingga sedikit layu, lalu masukkan 20 gr bumbu nasi goreng ECO dan tumis hingga harum sedap.', isKritis: true },
      { nomor: 3, teks: 'Masukkan 170 gr nasi putih dingin, tekan-tekan & aduk cepat lalu masak dengan API BESAR 3–4 menit hingga matang kering sempurna.', isKritis: true },
      { nomor: 4, teks: 'Telur Dadar (SOP-NasGorTelur-02): Pecahkan 1 butir telur + 1/2 sendok takar (1 gr) mix garam, kocok pakai garpu/whisk hingga larut & sedikit berbusa; goreng di 50 ml minyak api sedang, balik saat bawah kuning keemasan & atas hampir set, masak sisi kedua lalu tiriskan.', isKritis: true },
      { nomor: 5, teks: 'Platting nasi goreng di piring besar, letakkan telur dadar di atasnya, dan WAJIB tambahkan 2 slice timun segar di sampingnya.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Bagaimana takaran bahan Telur Dadar pelengkap Nasi Goreng sesuai SOP-NasGorTelur-02 Revisi 02?', kunci: '1 butir telur ayam segar, 1/2 sendok takar (1 gram) mix garam dikocok larut berbusa halus, digoreng di 50 ml minyak api sedang.' },
      { tanya: 'Apakah Nasi Goreng Telur wajib disertai timun sesuai SOP Revisi 02?', kunci: 'WAJIB diberikan 2 slice timun segar untuk setiap pembelian nasi goreng, baik Nasgor Telur maupun Nasgor Ayam Geprek.' }
    ]
  },

  // =========================================================================
  // DAY 2 - STATION 1 (NASI, MINUMAN & SAMBAL)
  // =========================================================================
  {
    id: 'd2-s1-nasi-4cup',
    nama: 'Nasi 4 Cup (Day 2)',
    kode: 'HC-D2-S1-01',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kitchen',
    stdDetik: 2220,
    targetWaktuMenit: 37.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Praktik mandiri Day 2 menanak nasi 4 cup merk Miyako (rasio air 4:5), bilas min 3x, tombol api kecil kiri dulu lalu COOK kanan, diamkan 15 menit lalu pindah ke magicom (HC-SOP-11-PKP).',
    alatBahan: 'Alat: Rice Cooker Gas Miyako, Magicom Penghangat, Cup Takar Miyako. Bahan: Beras merk Miyako 4 cup (maks 6 cup), Air bersih 5 cup.',
    titikKritis: [
      'Cuci beras minimal 3 kali bilas',
      'Takaran air Miyako: 4 cup beras : 5 cup air',
      'Tekan tombol api kecil (kiri) dulu baru tombol COOK (kanan)',
      'Diamkan 15 menit setelah jegleg (maksimal 30 menit di rice cooker) lalu pindahkan ke magicom'
    ],
    tahapanWaktu: {
      persiapanMenit: 5.0,
      prosesMasakMenit: 30.0,
      finishingPlatingMenit: 2.0,
      persiapanDetik: 300,
      prosesMasakDetik: 1800,
      finishingPlatingDetik: 120,
      keterangan: 'Prep: 5 mnt | Masak & Resting 15 mnt: 30 mnt | Pindah Magicom: 2 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Ambil 4 cup beras merk Miyako (maksimal 6 cup).' },
      { nomor: 2, teks: 'Cuci bersih beras minimal 3 kali bilas lalu masukkan ke wadah rice cooker.' },
      { nomor: 3, teks: 'Tambahkan 5 cup air bersih sesuai perbandingan Miyako (4:5).', isKritis: true },
      { nomor: 4, teks: 'Cek tabung gas, buka tuas saluran gas, tekan tombol api kecil (kiri) dulu baru tombol COOK (kanan).', isKritis: true },
      { nomor: 5, teks: 'Tunggu sampai tombol COOK kembali ke atas (jegleg), diamkan 15 menit (dilarang < 15 mnt atau > 30 mnt), lalu pindahkan ke magicom.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Mengapa nasi tidak boleh dibiarkan di rice cooker gas lebih dari 30 menit setelah matang?', kunci: 'Agar tekstur nasi tidak mengeras; setelah diamkan 15 menit segera pindahkan ke magicom.' }
    ]
  },
  {
    id: 'd2-s1-milkshake',
    nama: 'Milkshake',
    kode: 'HC-D2-S1-02',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kasir',
    stdDetik: 240,
    targetWaktuMenit: 4.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Milkshake All Variant resmi HC-SOP-11-PKP (Pembuatan Minuman): 1 bungkus bubuk milkshake + 2 sdm (30 gr) gula + 150 ml susu UHT + 4–5 butir es batu, blender sampai halus & rata, tuang ke cup 14 oz / gelas plinser.',
    alatBahan: 'Alat: Blender, Gelas Ukur, Sendok Takar, Cup 14 oz & Cup Sealer (take away) / Gelas Plinser (dine in). Bahan: Bubuk Milkshake 1 bungkus, Gula 2 sdm (30 gr), Susu UHT 150 ml, Es batu 4–5 butir.',
    titikKritis: [
      'Takaran bahan baku resmi: 1 bungkus bubuk milkshake + 2 sdm (30 gr) gula + 150 ml susu UHT + 4–5 butir es batu',
      'Masukkan semua bahan ke dalam blender lalu blender sampai halus dan tercampur rata',
      'Tuang ke cup 14 oz (take away + cup sealer) atau gelas plinser (dine in)',
      'Catatan: tanpa es +200 ml air biasa, panas +200 ml air panas; cuci bersih blender setelah pakai'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 2.0,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 60,
      prosesMasakDetik: 120,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 1 mnt (Siapkan bubuk 1 bks, gula 30g, UHT 150 ml, es 4-5 butir) | Blender halus: 2 mnt | Tuang ke cup 14 oz / gelas plinser & cuci blender: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Pastikan tabung dan pisau blender dalam keadaan bersih dan terpasang rapat.' },
      { nomor: 2, teks: 'Masukkan semua bahan ke dalam blender: 1 bungkus bubuk milkshake, 2 sdm (30 gr) gula, 150 ml susu UHT, dan 4–5 butir es batu.', isKritis: true },
      { nomor: 3, teks: 'Blender semua bahan sampai halus dan tercampur rata.', isKritis: true },
      { nomor: 4, teks: 'Tuangkan ke dalam cup 14 oz (take away, tutup cup sealer suhu 160°C indikator merah) atau gelas plinser (dine in).', isKritis: true },
      { nomor: 5, teks: 'Untuk pesanan tanpa es penuhi dengan 200 ml air biasa; untuk pesanan panas penuhi dengan 200 ml air panas. Segera cuci bersih tabung blender setelah selesai (body mesin dilap kain setengah basah, dilarang disiram air).' }
    ],
    autoQuestions: [
      { tanya: 'Sebutkan takaran lengkap bahan Milkshake All Variant sesuai SOP Pembuatan Minuman!', kunci: '1 bungkus bubuk milkshake, 2 sdm (30 gr) gula, 150 ml susu UHT, dan 4–5 butir es batu.' },
      { tanya: 'Wadah apa yang digunakan untuk menyajikan Milkshake take away dan dine in?', kunci: 'Cup 14 oz (take away) dan gelas plinser (dine in).' }
    ]
  },
  {
    id: 'd2-s2-sucok',
    nama: 'Sucok',
    kode: 'HC-D2-S1-03',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kasir',
    stdDetik: 120,
    targetWaktuMenit: 2.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 46,
    gramaturLabel: '46g bubuk + 100 ml panas + 100 ml biasa',
    deskripsi: 'Es Susu Coklat resmi HC-SOP-11-PKP (Pembuatan Minuman): masukkan 1 porsi (46 gr) bubuk susu coklat ke gelas, tuang 100 ml air panas aduk rata, tambah 100 ml air biasa + es batu secukupnya.',
    alatBahan: 'Alat: Gelas / Cup 14 oz, Sendok Pengaduk, Gelas Ukur, Cup Sealer (160°C). Bahan: 1 porsi (46 gr) Bubuk susu coklat, 100 ml Air panas, 100 ml Air biasa, Es batu secukupnya.',
    titikKritis: [
      'Masukkan 1 porsi (46 gr) bubuk susu coklat ke gelas/cup',
      'Tuang 100 ml air panas terlebih dahulu lalu aduk sampai larut merata',
      'Tambahkan 100 ml air biasa dan es batu secukupnya (tanpa es penuhi air biasa; request panas penuhi air panas)',
      'Tutup cup sealer suhu 160°C (take away) atau sajikan di gelas (dine in)'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 1.0,
      finishingPlatingMenit: 0.5,
      persiapanDetik: 30,
      prosesMasakDetik: 60,
      finishingPlatingDetik: 30,
      keterangan: 'Prep: 30 dtk | Larutkan 46g bubuk dgn 100 ml air panas + 100 ml air biasa: 60 dtk | Es batu & Seal 160°C: 30 dtk'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Masukkan 1 porsi (46 gr) bubuk susu coklat ke dalam gelas atau cup 14 oz.', isKritis: true },
      { nomor: 2, teks: 'Tuang 100 ml air panas lalu aduk sampai larut merata tanpa gumpalan.', isKritis: true },
      { nomor: 3, teks: 'Tambahkan 100 ml air biasa dan es batu secukupnya (apabila tanpa es penuhi air biasa; apabila request panas penuhi air panas).', isKritis: true },
      { nomor: 4, teks: 'Tutup rapat dengan cup sealer suhu 160°C indikator merah (take away) atau sajikan langsung (dine in).' }
    ],
    autoQuestions: [
      { tanya: 'Berapa gram bubuk susu coklat dan perbandingan air panas vs air biasa untuk Es Susu Coklat?', kunci: '1 porsi (46 gr) bubuk susu coklat, dilarutkan dengan 100 ml air panas, lalu ditambah 100 ml air biasa + es batu secukupnya.' }
    ]
  },
  {
    id: 'd2-s2-teh-8lt',
    nama: 'Teh (8lt)',
    kode: 'HC-D2-S1-04',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kasir',
    stdDetik: 1800,
    targetWaktuMenit: 30.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 80,
    gramaturLabel: '1 bks teh (80g) + 1 kg gula / 8L',
    deskripsi: 'Pembuatan Es Teh (total air 8 liter) sesuai HC-SOP-11-PKP: rebus 4 L air + 1 bungkus teh (80 gr) + 1 kg gula, diamkan 20 menit ditutup, saring ganda ke jumbo, tambah 4 L air matang (tanpa packing cup/sealer).',
    alatBahan: 'Alat: Panci Rebus, Saringan Besar & Saringan Kecil, Jumbo Teh, Gelas Saji. Bahan: 1 bungkus teh (80 gr), Gula pasir 1 kg, Air 8 liter (4 L direbus + 4 L air matang), Es kristal.',
    titikKritis: [
      'Rebus 4 liter air mendidih bersama 1 bungkus teh (80 gr) dan 1 kg gula pasir',
      'Diamkan tepat 20 menit dalam kondisi panci ditutup',
      'Saring menggunakan saringan besar dan saringan kecil ke dalam jumbo, lalu tambah 4 L air matang',
      'Sajikan 200 ml air teh + es kristal di gelas; masa simpan di jumbo maksimal 12 jam (sisa closing pindah ke teko di showcase)'
    ],
    tahapanWaktu: {
      persiapanMenit: 5.0,
      prosesMasakMenit: 22.0,
      finishingPlatingMenit: 3.0,
      persiapanDetik: 300,
      prosesMasakDetik: 1320,
      finishingPlatingDetik: 180,
      keterangan: 'Prep: 5 mnt (Rebus 4 L air) | Seduh: 22 mnt (Masuk 80g teh & 1 kg gula, diamkan 20 mnt ditutup) | Saring & Saji: 3 mnt (Saring ganda + 4 L air matang)'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Rebus 4 liter air di dalam panci hingga mendidih.' },
      { nomor: 2, teks: 'Masukkan 1 bungkus teh (80 gr) dan 1 kg gula pasir ke dalam air mendidih, aduk hingga gula larut.', isKritis: true },
      { nomor: 3, teks: 'Matikan api, tutup panci rapat, dan diamkan selama 20 menit agar sari teh keluar sempurna.', isKritis: true },
      { nomor: 4, teks: 'Saring air teh menggunakan saringan besar dan saringan kecil ke dalam jumbo.' },
      { nomor: 5, teks: 'Tambahkan 4 liter air matang ke dalam jumbo, lalu aduk hingga merata.', isKritis: true },
      { nomor: 6, teks: 'Penyajian: buat dadakan di gelas saji dengan es kristal dan 200 ml air teh (tanpa es penuhi air biasa; panas penuhi air panas; sisa closing pindah ke teko di showcase).' }
    ],
    autoQuestions: [
      { tanya: 'Berapa takaran bahan Es Teh 8 liter sesuai SOP Pembuatan Minuman?', kunci: '1 bungkus teh (80 gr), gula pasir 1 kg, dan air 8 liter (4 L direbus + 4 L air matang).' },
      { tanya: 'Berapa lama teh didiamkan tertutup dan berapa ml takaran saji per porsi?', kunci: 'Didiamkan 20 menit sambil ditutup; takaran saji 200 ml air teh + es kristal.' }
    ]
  },
  {
    id: 'd2-s3-orange-1-porsi',
    nama: 'Orange 1 Porsi',
    kode: 'HC-D2-S1-05',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kasir',
    stdDetik: 120,
    targetWaktuMenit: 2.0,
    requiresOilTemp: false,
    requiresGramatur: false,
    deskripsi: 'Penyajian & pembuatan Orange sesuai HC-SOP-11-PKP (Pembuatan Minuman): resep Orange 10 cup (1 resep bubuk orange + 1 L air mendidih aduk rata + 1 L air galon -> saji 200 ml + es batu); catatan Es Jeruk 1 porsi Knorr lime = 1 sdt (5 gr) Knorr lime + 2 sdm (30 gr) gula + 200 ml air mendidih aduk rata + es batu.',
    alatBahan: 'Alat: Panci Rebus, Pengaduk, Teko, Cup 14 oz / Gelas, Cup Sealer (160°C). Bahan: 1 resep Bubuk orange + Air 2 liter (1 L mendidih + 1 L air galon) [atau Es Jeruk 1 Porsi: Knorr lime 1 sdt (5 gr) + Gula 2 sdm (30 gr) + 200 ml air panas], Es batu secukupnya.',
    titikKritis: [
      'Pembuatan biang Orange (10 cup): rebus 1 L air mendidih -> masukkan 1 resep bubuk orange aduk rata -> tambah 1 L air galon',
      'Penyajian 1 porsi: tuang 200 ml air orange ke dalam cup 14 oz / gelas + es batu secukupnya, tutup cup sealer 160°C',
      'Tanpa es penuhi air biasa; request panas penuhi air panas (untuk Es Jeruk 1 Porsi hangat: setengah panas + setengah air galon)',
      'Jika membuat Es Jeruk 1 porsi (Knorr lime): 1 sdt (5 gr) Knorr lime + 2 sdm (30 gr) gula pasir + 200 ml air mendidih aduk rata + es batu'
    ],
    tahapanWaktu: {
      persiapanMenit: 0.5,
      prosesMasakMenit: 1.0,
      finishingPlatingMenit: 0.5,
      persiapanDetik: 30,
      prosesMasakDetik: 60,
      finishingPlatingDetik: 30,
      keterangan: 'Prep: 30 dtk | Racik/Tuang 200 ml air orange: 60 dtk | Tambah es batu & cup sealer 160°C: 30 dtk'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Pastikan larutan orange sudah dibuat sesuai SOP 10 cup (rebus 1 L air hingga mendidih, masukkan 1 resep bubuk orange aduk rata, tambahkan 1 L air galon); jika Es Jeruk 1 porsi dadakan: campur 1 sdt (5 gr) Knorr lime + 2 sdm (30 gr) gula + 200 ml air mendidih aduk rata.' },
      { nomor: 2, teks: 'Tuangkan 200 ml air orange ke dalam cup 14 oz (take away) atau gelas (dine in).', isKritis: true },
      { nomor: 3, teks: 'Tambahkan es batu secukupnya (apabila tanpa es penuhi air biasa; apabila request panas penuhi air panas).', isKritis: true },
      { nomor: 4, teks: 'Tutup cup dengan cup sealer suhu 160°C (indikator merah) untuk take away atau sajikan untuk dine in.' }
    ],
    autoQuestions: [
      { tanya: 'Bagaimana langkah pembuatan 1 resep Orange (10 cup) dan berapa ml takaran penyajian 1 porsi?', kunci: 'Rebus 1 L air mendidih, masukkan 1 resep bubuk orange aduk rata, tambah 1 L air galon; penyajian 1 porsi 200 ml air orange + es batu secukupnya.' },
      { tanya: 'Apa takaran Es Jeruk 1 Porsi (Knorr lime) sesuai SOP Pembuatan Minuman?', kunci: 'Knorr lime 1 sdt (5 gr), gula pasir 2 sdm (30 gr), 200 ml air mendidih diaduk rata, lalu es batu secukupnya (hangat = setengah panas setengah air galon).' }
    ]
  },
  {
    id: 'd2-s2-sambal-matah',
    nama: 'Sambal Matah',
    kode: 'HC-D2-S1-08',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kitchen',
    stdDetik: 900,
    targetWaktuMenit: 15.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 30,
    gramaturLabel: '30g / porsi (Jogja 10 / Klaten-Skh 5)',
    deskripsi: 'Sambal Matah 1 resep resmi HC-SOP-11-PKP: rawit merah 115 gr, baput 18 gr, bamer 115 gr, serai 1 btg, daun jeruk 1 besar/2 kecil, jeruk nipis 1/4 buah, mix garam 15 gr, minyak goreng baru 75 ml, sajikan di mangkuk/wadah display.',
    alatBahan: 'Alat: Pisau Tajam, Talenan, Mangkuk Stainless / Piring Saji, Wajan Pemanas Minyak, Timbangan. Bahan: Cabai rawit merah 115 gr, Bawang putih 18 gr, Bawang merah 115 gr, Serai 1 batang, Daun jeruk 1 besar / 2 kecil, Jeruk nipis 1/4 buah, Mix garam 15 gr, Minyak goreng baru 75 ml.',
    titikKritis: [
      'Cuci bersih lalu potong lurus kecil & tipis semua bahan kecuali jeruk nipis',
      'Tambahkan perasan 1/4 buah jeruk nipis dan 15 gr mix garam, aduk rata',
      'Siram dengan 75 ml minyak goreng baru panas, aduk rata & cicipi rasa',
      'Setelah dingin pindahkan ke wadah/mangkuk saji display showcase (30 gr/porsi; Jogja 10 porsi, Klaten/Sukoharjo 5 porsi; resep mentah 3 hari; matang 8 jam suhu ruang / 2 hari showcase; pastikan tidak beku saat disajikan)'
    ],
    tahapanWaktu: {
      persiapanMenit: 8.0,
      prosesMasakMenit: 4.0,
      finishingPlatingMenit: 3.0,
      persiapanDetik: 480,
      prosesMasakDetik: 240,
      finishingPlatingDetik: 180,
      keterangan: 'Prep: 8 mnt (Cuci & potong lurus tipis semua bahan) | Racik & Siram 75 ml minyak baru panas: 4 mnt | Platting/Display: 3 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Cuci bersih semua bahan: rawit merah 115 gr, baput 18 gr, bamer 115 gr, serai 1 btg, daun jeruk 1 besar / 2 kecil.' },
      { nomor: 2, teks: 'Potong lurus kecil dan tipis semua bahan tersebut (kecuali jeruk nipis).', isKritis: true },
      { nomor: 3, teks: 'Tambahkan perasan 1/4 buah jeruk nipis dan 15 gr mix garam, lalu aduk rata.', isKritis: true },
      { nomor: 4, teks: 'Panaskan 75 ml minyak goreng baru, siramkan ke atas bahan sambal, aduk rata dan cicipi rasa.', isKritis: true },
      { nomor: 5, teks: 'Setelah dingin, pindahkan ke wadah/mangkuk saji display (30 gr/porsi; simpan showcase tahan 2 hari / 8 jam suhu ruang; pastikan tidak beku saat disajikan).', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Sebutkan takaran bahan 1 resep Sambal Matah sesuai SOP Masak & Rebus!', kunci: 'Rawit merah 115 gr, baput 18 gr, bamer 115 gr, serai 1 btg, daun jeruk 1 besar/2 kecil, jeruk nipis 1/4 buah, mix garam 15 gr, minyak goreng baru 75 ml.' },
      { tanya: 'Berapa lama daya tahan Sambal Matah di suhu ruang dan di showcase?', kunci: '8 jam di suhu ruang dan 2 hari di showcase (resep mentah 3 hari di showcase).' }
    ]
  },
  {
    id: 'd2-s2-sambal-daun-jeruk',
    nama: 'Sambal Daun Jeruk',
    kode: 'HC-D2-S1-09',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 1',
    stationLabel: 'Station 1',
    divisi: 'Kitchen',
    stdDetik: 900,
    targetWaktuMenit: 15.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 30,
    gramaturLabel: '30g / porsi (1 resep = 10 porsi)',
    deskripsi: 'Sambal Daun Jeruk 1 resep (10 porsi @30 gr) resmi HC-SOP-11-PKP: rawit merah 115 gr, rawit hijau 75 gr, baput 20 gr, bamer 20 gr, daun jeruk 10 besar/15 kecil, mix garam 15 gr, chopper pulse, siram 100 ml minyak goreng baru panas, sajikan di mangkuk/wadah display.',
    alatBahan: 'Alat: Chopper (tombol pulse), Pisau, Panci/Mangkuk Stainless / Piring Saji, Timbangan. Bahan: Rawit merah 115 gr, Rawit hijau 75 gr, Bawang putih 20 gr, Bawang merah 20 gr, Daun jeruk 10 besar / 15 kecil, Mix garam 15 gr, Minyak goreng baru 100 ml.',
    titikKritis: [
      'Petik & cuci bersih semua bahan, buang tangkai tengah daun jeruk lalu iris tipis memanjang',
      'Chopper cabai (rawit merah 115 gr & rawit hijau 75 gr) pakai tombol pulse; chopper baput 20 gr & bamer 20 gr pakai tombol pulse',
      'Satukan di panci/mangkuk stainless + 15 gr mix garam aduk rata, lalu siram 100 ml minyak goreng baru panas & cicip',
      'Setelah dingin pindahkan ke wadah/mangkuk saji display showcase (1 resep = 10 porsi @30 gr; resep mentah 3 hari; matang 8 jam suhu ruang / 2 hari showcase; pastikan tidak beku saat disajikan)'
    ],
    tahapanWaktu: {
      persiapanMenit: 6.0,
      prosesMasakMenit: 6.0,
      finishingPlatingMenit: 3.0,
      persiapanDetik: 360,
      prosesMasakDetik: 360,
      finishingPlatingDetik: 180,
      keterangan: 'Prep: 6 mnt (Petik, cuci, buang tangkai & iris tipis daun jeruk) | Chopper Pulse & Siram 100 ml minyak panas: 6 mnt | Platting/Display: 3 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Petik dan cuci bersih semua bahan; buang tangkai tengah daun jeruk (10 besar / 15 kecil) lalu iris tipis memanjang.', isKritis: true },
      { nomor: 2, teks: 'Chopper cabai rawit merah (115 gr) dan rawit hijau (75 gr) menggunakan tombol pulse.', isKritis: true },
      { nomor: 3, teks: 'Chopper bawang putih (20 gr) dan bawang merah (20 gr) menggunakan tombol pulse.' },
      { nomor: 4, teks: 'Satukan seluruh bahan di panci/mangkuk stainless, tambahkan 15 gr mix garam lalu aduk rata.' },
      { nomor: 5, teks: 'Panaskan 100 ml minyak goreng baru, siramkan ke sambal, aduk rata dan cicipi rasa.', isKritis: true },
      { nomor: 6, teks: 'Setelah dingin, pindahkan ke wadah/mangkuk saji display (1 resep = 10 porsi @30 gr; simpan showcase tahan 2 hari / 8 jam suhu ruang; pastikan tidak beku saat disajikan).', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Bagaimana teknik menghaluskan cabai dan bawang pada Sambal Daun Jeruk sesuai SOP?', kunci: 'Menggunakan chopper dengan tombol pulse agar teksturnya pas tidak terlalu halus.' },
      { tanya: 'Berapa ml minyak goreng baru yang disiramkan dan berapa porsi hasil 1 resep Sambal Daun Jeruk?', kunci: '100 ml minyak goreng baru panas; 1 resep menghasilkan 10 porsi @30 gr (tahan 8 jam suhu ruang / 2 hari showcase).' }
    ]
  },

  // =========================================================================
  // DAY 2 - STATION 2 (GORENG KULIT, AYAM, JAMUR ENOKI, KENTANG, EXTRA)
  // =========================================================================
  {
    id: 'd2-s1-goreng-kulit',
    nama: 'Goreng Kulit',
    kode: 'HC-D2-S2-01',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 1800,
    targetWaktuMenit: 30.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 60,
    gramaturLabel: 'Mentah 50g -> Matang 60g',
    deskripsi: 'Kulit Krispi resmi HC-SOP-11-PKP: berat 1 porsi mentah 50 gr -> matang 60 gr (order mentah 500 gr; 1 kg = 10 porsi), kompor & termometer 150°C, penepungan 2x, goreng 12 menit, tiriskan & platting di piring kecil.',
    alatBahan: 'Alat: Timbangan Digital, Meja Dusting, Deep Fryer 150°C, Termometer Minyak, Rak Tiris, Piring Kecil. Bahan: Kulit mentah (50 gr/porsi; order 500 gr), Tepung bumbu.',
    titikKritis: [
      'Berat 1 porsi mentah 50 gr menghasilkan 60 gr matang (order mentah 500 gr; simpan mentah di freezer)',
      'Putar suhu kompor 150°C dan cek termometer minyak tepat di 150°C',
      'Lakukan penepungan 2x lalu goreng di deep fryer selama 12 menit',
      'Angkat, tiriskan minyak hingga tuntas, lalu platting 60 gr/porsi di piring kecil (kulit matang bertahan 1,5 hari)'
    ],
    tahapanWaktu: {
      persiapanMenit: 10.0,
      prosesMasakMenit: 12.0,
      finishingPlatingMenit: 8.0,
      persiapanDetik: 600,
      prosesMasakDetik: 720,
      finishingPlatingDetik: 480,
      keterangan: 'Prep: 10 mnt (Timbang mentah 50g, cek 150°C, dusting 2x) | Goreng 150°C: 12 mnt | Tiriskan, timbang 60g & platting piring kecil: 8 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Siapkan kulit ayam mentah dari freezer (order mentah 500 gr; 1 porsi mentah 50 gr).', isKritis: true },
      { nomor: 2, teks: 'Putar suhu kompor ke 150°C dan cek suhu minyak menggunakan termometer di 150°C.', isKritis: true },
      { nomor: 3, teks: 'Tepungi kulit dengan 2x penepungan (tepung -> celup air -> tepung).' },
      { nomor: 4, teks: 'Goreng kulit di deep fryer selama 12 menit hingga matang renyah keemasan.', isKritis: true },
      { nomor: 5, teks: 'Angkat dan tiriskan minyak hingga tuntas.', isKritis: true },
      { nomor: 6, teks: 'Timbang 60 gr per porsi dan platting rapi di piring kecil (kulit matang bertahan 1,5 hari).', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Berapa berat 1 porsi kulit mentah, hasil matang, dan lama daya tahan kulit matang?', kunci: 'Mentah 50 gr, matang 60 gr per porsi, dan kulit matang bertahan 1,5 hari.' },
      { tanya: 'Berapa suhu minyak, jumlah penepungan, dan durasi goreng untuk Kulit Krispi?', kunci: 'Suhu minyak 150°C, penepungan 2 kali, dan digoreng selama 12 menit.' }
    ]
  },
  {
    id: 'd2-s3-menggoreng-ayam',
    nama: 'Menggoreng Ayam',
    kode: 'HC-D2-S2-02',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 1200,
    targetWaktuMenit: 20.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 2500,
    gramaturLabel: 'Min 2 kg - Maks 3 kg / batch',
    deskripsi: 'Praktik mandiri Day 2 penepungan & penggorengan ayam krispi: kompor 175°C, termometer minyak 160°C, 2-3 kg, goyang tiap 3 menit, goreng 12 menit, pindah pakai japitan (HC-SOP-11-PKP).',
    alatBahan: 'Alat: Deep Fryer, Termometer Minyak, Meja Dusting, Keranjang Celup Air, Japitan Ayam, Kontainer Ayam Matang. Bahan: Ayam termarinasi (tidak beku, suhu normal) 2-3 kg, Tepung bumbu, Air celupan.',
    titikKritis: [
      'Cek ayam tidak beku & suhu normal; masukkan ke tepung satu per satu sambil dihitung & dicatat (dilarang langsung dituang)',
      'Kompor 175°C, cek termometer minyak 160°C (jika rusak percikkan air, dilarang memercikkan tepung; tanda suhu turun/api mati = minyak berbusa)',
      'Goreng 2–3 kg selama 12 menit, goyang keranjang tiap 3 menit; ganti air celupan setiap pergantian shift',
      'Angkat, tiriskan, pindahkan ke kontainer/warmer pakai japitan ayam (dilarang dituang; buka kaca warmer sedikit 10 menit awal)'
    ],
    tahapanWaktu: {
      persiapanMenit: 6.0,
      prosesMasakMenit: 12.0,
      finishingPlatingMenit: 2.0,
      persiapanDetik: 360,
      prosesMasakDetik: 720,
      finishingPlatingDetik: 120,
      keterangan: 'Prep & Dusting 2x: 6 mnt | Goreng 160°C (goyang tiap 3 mnt): 12 mnt | Tiriskan & pindah pakai japitan: 2 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Pastikan tangan bersih & kering, cek ayam tidak beku & suhu normal, tuang tepung secukupnya ke meja dusting.' },
      { nomor: 2, teks: 'Masukkan ayam ke tepung satu per satu sambil dihitung & dicatat, cubit, ketuk meja dusting bagian dalam, celup air satu per satu lalu tiriskan (jika minyak belum 175°C biarkan ayam di keranjang pencelup).', isKritis: true },
      { nomor: 3, teks: 'Aduk kembali di tepung kedua tanpa memegang erat agar keriting kriuk, lalu ketuk perlahan.' },
      { nomor: 4, teks: 'Set kompor 175°C dan cek suhu minyak dengan termometer di 160°C (jika rusak percikkan air, DILARANG memercikkan tepung).', isKritis: true },
      { nomor: 5, teks: 'Goreng 2–3 kg ayam selama 12 menit dan goyangkan keranjang setiap 3 menit (pantau minyak tidak berbusa).', isKritis: true },
      { nomor: 6, teks: 'Angkat, tiriskan, dan pindahkan ke kontainer/warmer menggunakan japitan ayam (dilarang langsung dituang; buka kaca warmer sedikit 10 menit awal).' }
    ],
    autoQuestions: [
      { tanya: 'Bagaimana pengaturan suhu khusus jika hanya menggoreng 1/2 sampai 1 kg ayam?', kunci: 'Atur suhu 150°C, pantau & matikan api jika muncul asap, lalu nyalakan lagi jika waktu belum mencapai 12 menit.' }
    ]
  },
  {
    id: 'd2-s3-goreng-jamur',
    nama: 'Goreng Jamur',
    kode: 'HC-D2-S2-03',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 360,
    targetWaktuMenit: 6.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 50,
    gramaturLabel: '50g / porsi (1 bks 100g = 2 porsi)',
    deskripsi: 'Jamur Enoki Krispi resmi HC-SOP-11-PKP: 1 bungkus 100 gr dibagi 2 porsi (50 gr), potong sedikit pokok bawah, pipihkan mekar kipas, penepungan 2x, goreng deep fryer 150°C selama 3 menit bolak-balik, tabur bumbu kentang 1/2 sdt (2,5 gr), platting di piring kecil.',
    alatBahan: 'Alat: Pisau, Meja Dusting, Deep Fryer 150°C, Sendok Takar 2,5 ml (1/2 sdt), Piring Kecil. Bahan: 1 bungkus Jamur Enoki 100 gr (dibagi 2 porsi @50 gr), Tepung breader, Bumbu kentang 1/2 sdt (2,5 gr), Saos botol.',
    titikKritis: [
      'Penyimpanan showcase maks 3 hari (potong akar -> bungkus kertas -> bungkus plastik); di warmer maks 1 jam',
      '1 bungkus jamur enoki (100 gr) dibagi 2 porsi (50 gr/porsi), potong sedikit pokok bawah, pipihkan mekar seperti kipas',
      'Lakukan penepungan 2x (tepung -> celup air -> tepung), goreng di deep fryer suhu 150°C selama 3 menit bolak-balik',
      'Tiriskan lalu taburi bumbu kentang 1/2 sdt (2,5 gr / sendok ukur 2,5 ml); platting 1 porsi isi 1 di piring kecil + saos botol'
    ],
    tahapanWaktu: {
      persiapanMenit: 2.0,
      prosesMasakMenit: 3.0,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 120,
      prosesMasakDetik: 180,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 2 mnt (Bagi 2 @50g, pipihkan mekar kipas & dusting 2x) | Goreng 150°C: 3 mnt | Tabur 2,5g bumbu kentang & platting piring kecil: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Cuci jamur enoki menggunakan air bersih; bagi 1 bungkus (100 gr) menjadi 2 porsi (@50 gr), potong sedikit pokok bagian bawah.', isKritis: true },
      { nomor: 2, teks: 'Pipihkan jamur enoki supaya mekar berbentuk kipas.' },
      { nomor: 3, teks: 'Lakukan penepungan 2x (masukkan ke tepung breader -> celup air -> tepung kedua).', isKritis: true },
      { nomor: 4, teks: 'Goreng di deep fryer suhu 150°C selama 3 menit sambil dibolak-balik agar tidak gosong.', isKritis: true },
      { nomor: 5, teks: 'Angkat, tiriskan minyak, taburi 1/2 sdt (2,5 gr) bumbu kentang, lalu platting 1 porsi isi 1 di piring kecil bersama saos botol.', isKritis: true }
    ],
    autoQuestions: [
      { tanya: 'Bagaimana cara menyimpan jamur enoki di showcase dan berapa lama batas simpannya?', kunci: 'Potong akarnya, bungkus kertas lalu bungkus plastik, simpan di showcase bertahan maksimal 3 hari (di warmer maks 1 jam).' },
      { tanya: 'Berapa gram 1 porsi Jamur Enoki, berapa suhu & lama gorengnya, dan apa bumbu taburnya?', kunci: '50 gr/porsi (1 bungkus 100 gr = 2 porsi), digoreng di deep fryer 150°C selama 3 menit bolak-balik, lalu ditabur 1/2 sdt (2,5 gr) bumbu kentang.' }
    ]
  },
  {
    id: 'd2-s3-kentang',
    nama: 'Kentang',
    kode: 'HC-D2-S2-04',
    day: 'Day 2',
    batch: 'Batch 2',
    station: 'Station 2',
    stationLabel: 'Station 2',
    divisi: 'Kitchen',
    stdDetik: 420,
    targetWaktuMenit: 7.0,
    requiresOilTemp: false,
    requiresGramatur: true,
    targetGramatur: 100,
    gramaturLabel: '100g / porsi + 2,5g bumbu kentang',
    deskripsi: 'Kentang Goreng resmi HC-SOP-11-PKP: 1 pack 2 kg = 20 porsi (@100 gr, simpan di freezer), goreng di wajan berisi 500 ml minyak panas selama 5 menit, campur 2,5 gr bumbu kentang, platting di piring kecil + saos botol.',
    alatBahan: 'Alat: Wajan, Saringan Minyak, Sendok Takar 2,5 gr, Piring Kecil. Bahan: 1 porsi Kentang beku 100 gr (1 pack 2 kg = 20 porsi), 500 ml Minyak goreng, 2,5 gr Bumbu kentang, Saos botol.',
    titikKritis: [
      '1 pack 2 kg dibagi menjadi 20 porsi (1 porsi = 100 gr, disimpan di freezer)',
      'Siapkan wajan berisi 500 ml minyak, tunggu panas lalu masukkan kentang',
      'Goreng selama 5 menit hingga matang keemasan',
      'Angkat tiriskan lalu campur dengan 2,5 gr sendok takar bumbu kentang; platting rapi di piring kecil + saos botol'
    ],
    tahapanWaktu: {
      persiapanMenit: 1.0,
      prosesMasakMenit: 5.0,
      finishingPlatingMenit: 1.0,
      persiapanDetik: 60,
      prosesMasakDetik: 300,
      finishingPlatingDetik: 60,
      keterangan: 'Prep: 1 mnt (Siapkan 100g kentang & panaskan 500 ml minyak) | Goreng: 5 mnt | Campur 2,5g bumbu kentang & platting piring kecil: 1 mnt'
    },
    langkahSOP: [
      { nomor: 1, teks: 'Ambil 1 porsi (100 gr) kentang dari freezer (1 pack 2 kg = 20 porsi).' },
      { nomor: 2, teks: 'Siapkan wajan berisi 500 ml minyak goreng dan tunggu hingga panas.', isKritis: true },
      { nomor: 3, teks: 'Masukkan kentang dan goreng selama 5 menit sampai matang keemasan.', isKritis: true },
      { nomor: 4, teks: 'Angkat dan tiriskan minyak, lalu campur merata dengan 2,5 gr sendok takar bumbu kentang.', isKritis: true },
      { nomor: 5, teks: 'Platting kentang goreng di piring kecil bersama saos botol.' }
    ],
    autoQuestions: [
      { tanya: 'Berapa volume minyak, lama goreng, dan takaran bumbu Kentang Goreng sesuai SOP Masak & Rebus?', kunci: 'Wajan berisi 500 ml minyak panas, digoreng selama 5 menit, lalu dicampur 2,5 gr sendok takar bumbu kentang.' }
    ]
  }
];
