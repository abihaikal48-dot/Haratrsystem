import { Outlet } from '../types';
import { stripHaraPrefix } from './outletAutoCode';

export interface OutletGeoInfo {
  code: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  address: string;
  pic?: string;
  phone?: string;
}

/**
 * Geographic lookup table (coordinates & area) for HARA Chicken outlets (HC-xxx).
 * Operational records, scores, status, and crew counts always come from live DB tables.
 */
export const OUTLET_GEO_CATALOG: OutletGeoInfo[] = [
  { code: 'HC-PLG01', name: 'Palagan', area: 'Yogyakarta', lat: -7.7137, lng: 110.3820, address: 'Jl. Palagan Tentara Pelajar No.98, Waras, Sariharjo, Kec. Ngaglik, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55581', pic: 'Ristiana Indri Lestari' },
  { code: 'HC-DMI01', name: 'Damai', area: 'Yogyakarta', lat: -7.7215, lng: 110.3985, address: 'Jl. Damai, Banteng, Sinduharjo, Kec. Ngaglik, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55581', pic: "Tsabita Fauziya Ba'it" },
  { code: 'HC-MJL01', name: 'Monjali', area: 'Yogyakarta', lat: -7.7525, lng: 110.3690, address: 'Jl. Monjali No.40, Gemawang, Sinduadi, Kec. Mlati, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55284', pic: 'Nurul Azizah Halil' },
  { code: 'HC-NSI01', name: 'Nusa Indah', area: 'Yogyakarta', lat: -7.7565, lng: 110.4095, address: 'Jl. Nusa Indah, Dero, Condong Catur', pic: 'Azmi Laili Hardanti' },
  { code: 'HC-GTG01', name: 'Gitogati', area: 'Yogyakarta', lat: -7.7260, lng: 110.3680, address: 'Jl. Gito Gati, Banaran, Sendangadi, Kec. Mlati, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55581', pic: 'Faiza Monica putri' },
  { code: 'HC-JKK01', name: 'Jangkang', area: 'Yogyakarta', lat: -7.7050, lng: 110.4480, address: 'Dalem, Widodomartani, Kec. Ngemplak, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55584', pic: 'Nella Sari Pratiwi' },
  { code: 'HC-CDC01', name: 'Condongcatur', area: 'Yogyakarta', lat: -7.7540, lng: 110.3970, address: 'Jl. Sukoharjo, Sanggrahan, Condongcatur, Kec. Depok, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55281', pic: 'Hoirul Anam' },
  { code: 'HC-KLK01', name: 'Kalakijo', area: 'Yogyakarta', lat: -7.6945, lng: 110.3510, address: 'Jl. Sersan Kusdiyo, Kalah Ijo 1, Triharjo, Kec. Sleman, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55514', pic: '' },
  { code: 'HC-GDN01', name: 'Godean', area: 'Yogyakarta', lat: -7.7697, lng: 110.2939, address: 'Jl. Ngapak - Kentheng, Klajuran, Sidokarto, Kec. Godean, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55264', pic: '' },
  { code: 'HC-PDW01', name: 'Pandowo', area: 'Yogyakarta', lat: -7.6872, lng: 110.3435, address: 'Karang Asem, Pandowoharjo, Kec. Sleman, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55512', pic: '' },
  { code: 'HC-JMB01', name: 'Jambon', area: 'Yogyakarta', lat: -7.7685, lng: 110.3430, address: 'Jl. Jambon No.103, Trihanggo, Kec. Gamping, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55291', pic: 'Noor Ayu Latifah' },
  { code: 'HC-CBG01', name: 'Cebongan', area: 'Yogyakarta', lat: -7.7340, lng: 110.3260, address: '789G+2V4, Jl. Kebon Agung, Cabakan, Sumberadi, Kec. Mlati, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55288', pic: 'Andika Nurdiansyah Ramadhan' },
  { code: 'HC-MYG01', name: 'Mayungan', area: 'Klaten', lat: -7.6780, lng: 110.5880, address: 'Tirtomulyo, Mayungan, Kec. Ngawen, Kabupaten Klaten, Jawa Tengah 57466', pic: 'Tri Wahyuningsih' },
  { code: 'HC-MDL01', name: 'Mudal', area: 'Klaten', lat: -7.5420, lng: 110.6180, address: 'Jl. Nangka Gumulan, Jomboran, Kemiri, Kec. Mojosongo, Kabupaten Boyolali, Jawa Tengah 57482', pic: 'Chintia Puspitasari' },
  { code: 'HC-RSI01', name: 'RSI', area: 'Klaten', lat: -7.6880, lng: 110.6310, address: 'Jl. Raya Klaten-Solo, Sidorejo, Belang Wetan, Kec. Klaten Utara, Kabupaten Klaten, Jawa Tengah 57438', pic: 'Ataya Islami Almutakabbiru' },
  { code: 'HC-GYP01', name: 'Gayamprit', area: 'Klaten', lat: -7.7100, lng: 110.6020, address: 'Jl. Tentara Pelajar, Gayamprit, Kec. Klaten Tengah, Kabupaten Klaten, Jawa Tengah 57411', pic: 'Nuranitasari' },
  { code: 'HC-KPY01', name: 'Krapyak', area: 'Klaten', lat: -7.7280, lng: 110.6160, address: 'Ruko Perum Citra Indah, Jl. Kuntowijayandanu No.11, Krapyak, Merbung, Kec. Klaten Sel., Kabupaten Klaten, Jawa Tengah 57424', pic: 'Syukri Zarkasi' },
  { code: 'HC-BKI01', name: 'Baki', area: 'Sukoharjo', lat: -7.5856, lng: 110.7847, address: 'Jl. WR. Supratman, Dusun II, Kadilangu, Kec. Baki, Kabupaten Sukoharjo, Jawa Tengah 57556', pic: 'Aprila Dwi Damayanti' },
  { code: 'HC-WTS01', name: 'Wates 1 (Kemiri)', area: 'Yogyakarta', lat: -7.8560, lng: 110.1620, address: 'Jl. Jogoyudan, RT.05/RW.04, Terbah, Wates, Kec. Wates, Kabupaten Kulon Progo, Daerah Istimewa Yogyakarta 55651', pic: 'Rendy Yudistiro' },
  { code: 'HC-BRJ01', name: 'Brajan', area: 'Yogyakarta', lat: -7.8230, lng: 110.3260, address: 'Brajan, Tamantirto, Kec. Kasihan, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55184', pic: 'Sunarto' },
  { code: 'HC-JKL13', name: 'Jakal 13', area: 'Yogyakarta', lat: -7.6940, lng: 110.4150, address: 'Jl. Kaliurang No.Km.13, Besi, Sardonoharjo, Kec. Ngaglik, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55581', pic: 'Tri Belawati' },
  { code: 'HC-KGD01', name: 'Kotagede', area: 'Yogyakarta', lat: -7.8260, lng: 110.3990, address: 'Jl. Kemasan No.24-30, Prenggan, Kec. Kotagede, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55172', pic: 'Bayu Putranto' },
  { code: 'HC-PLR01', name: 'Pleret', area: 'Yogyakarta', lat: -7.8480, lng: 110.4140, address: 'Jl. Pleret, Banjardadap, Potorono, Kec. Banguntapan, Kabupaten Bantul, Daerah Istimewa Yogyakarta', pic: 'Moch Chahyadie' },
  { code: 'HC-WTS03', name: 'Wates (3) Bendungan', area: 'Yogyakarta', lat: -7.8780, lng: 110.1480, address: '444W+5QP, Klopo Sepuluh, Bendungan, Kec. Wates, Kabupaten Kulon Progo, Daerah Istimewa Yogyakarta 55651', pic: 'Ibnu Fajar Winahyu Setiawan' },
  { code: 'HC-WTS02', name: 'Wates Sutijab (2) Kota', area: 'Yogyakarta', lat: -7.8640, lng: 110.1560, address: 'Wates, Kabupaten Kulon Progo, Daerah Istimewa Yogyakarta', pic: 'Arum Bekti Listiyani' },
  { code: 'HC-UAD01', name: 'UAD (Sorogenen)', area: 'Yogyakarta', lat: -7.8210, lng: 110.3820, address: 'Jl. Sorogenen, Sorosutan, Kec. Umbulharjo, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55162', pic: 'Ade Eva Nuralita' },
  { code: 'HC-GLG01', name: 'Glagahsari', area: 'Yogyakarta', lat: -7.8065, lng: 110.3875, address: 'Jl. Glagahsari No.546-260, Warungboto, Kec. Umbulharjo, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55164', pic: 'Putri Nazwa Riskia' },
  { code: 'HC-JKL06', name: 'Jakal Pandega', area: 'Yogyakarta', lat: -7.7520, lng: 110.3820, address: 'Jl. Kaliurang, Jl. Pandega Marta CT 1 No.2 Km.6, Caturtunggal, Kec. Depok, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55281', pic: '' },
  { code: 'HC-KMD01', name: 'Kamdanen', area: 'Yogyakarta', lat: -7.7160, lng: 110.4080, address: 'Lojajar, Sinduharjo, Kec. Ngaglik, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55581', pic: "Arba'ati Wulandari" },
  { code: 'HC-SDY01', name: 'Sedayu', area: 'Yogyakarta', lat: -7.8130, lng: 110.2580, address: 'Bandut Lor, Argorejo, Kec. Sedayu, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55752', pic: 'Dhiky Arya Saputra' },
  { code: 'HC-IMT01', name: 'Imogiri Timur', area: 'Yogyakarta', lat: -7.8520, lng: 110.3880, address: 'Jl. Imogiri Tim. No.km 7, Grojogan, Wirokerten, Kec. Banguntapan, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55194', pic: 'Ferdi Armaulana' },
  { code: 'HC-NLG01', name: 'Nologaten', area: 'Yogyakarta', lat: -7.7770, lng: 110.4050, address: 'Jl. Nologaten, Nologaten, Caturtunggal, Kec. Depok, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55281', pic: 'Naraya Naisyila Vinkan Susilo' },
  { code: 'HC-PTP01', name: 'Patangpuluhan', area: 'Yogyakarta', lat: -7.8080, lng: 110.3510, address: 'Jl. Patangpuluhan No.35, Patangpuluhan, Wirobrajan, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55251', pic: 'Nikita Sovyet KafelNikov' },
  { code: 'HC-BTL01', name: 'Bantul Karang', area: 'Yogyakarta', lat: -7.8900, lng: 110.3300, address: 'Jl. Kh Wahid Hasyim No.80, Bantul Karang, Bantul, Kec. Bantul, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55711', pic: 'Harlis Dhika Redhianawati' },
  { code: 'HC-PRS01', name: 'Parangtritis', area: 'Yogyakarta', lat: -7.8440, lng: 110.3630, address: 'Jl. Parangtritis No.212, Randubelang, Bangunharjo, Kec. Sewon, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55188', pic: 'Oktafia Putri Anggraini' },
  { code: 'HC-MDR01', name: 'Madurejo', area: 'Yogyakarta', lat: -7.7950, lng: 110.4820, address: 'Jl. Raya Piyungan - Prambanan No.45, Potrojayan, Madurejo, Kec. Prambanan, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55572', pic: 'Alvani Nurvita Sari' },
  { code: 'HC-NGS01', name: 'Ngasem', area: 'Yogyakarta', lat: -7.8075, lng: 110.3605, address: 'Jl. Ngasem, Kadipaten, Kecamatan Kraton, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55132', pic: 'Idham Bagus Ramadhan' },
  { code: 'HC-BBD01', name: 'Borobudur', area: 'Magelang', lat: -7.6078, lng: 110.2039, address: 'Jl. Pramudyawardhani, Dusun XVI, Borobudur, Kec. Borobudur, Kabupaten Magelang, Jawa Tengah 56553', pic: 'Efferist Ilhan Cahyo Muchti' },
  { code: 'HC-PGD01', name: 'Pasar Godean', area: 'Yogyakarta', lat: -7.7680, lng: 110.2980, address: 'Pasar Godean, Jl. Ngapak - Kentheng, Jetis, Sidoagung, Kec. Godean, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55264', pic: 'Fajri Rizkika Nugroho' },
  { code: 'HC-SML01', name: 'Samalo', area: 'Yogyakarta', lat: -7.9120, lng: 110.3540, address: 'Jl. Parangtritis No.13, Jetis, Patalan, Kec. Jetis, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55781', pic: 'Resti Anisa Setyaningsih' },
  { code: 'HC-MGL01', name: 'Magelang Tidar', area: 'Magelang', lat: -7.4813, lng: 110.2138, address: 'Jl. Beringin I No.26, Tidar Utara, Kec. Magelang Sel., Kota Magelang, Jawa Tengah 56125', pic: 'Eko Panji Oktananto' },
  { code: 'HC-KDS01', name: 'Kadisoka', area: 'Yogyakarta', lat: -7.7590, lng: 110.4360, address: 'Jl. Kadisoka No.6, Banjeng, Maguwoharjo, Kec. Depok, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55281', pic: 'Zodia Serika Pasha' },
  { code: 'HC-TMG01', name: 'Temanggung', area: 'Temanggung', lat: -7.3150, lng: 110.1786, address: 'M5M9+VXW, Pandean, Temanggung II, Kec. Temanggung, Kabupaten Temanggung, Jawa Tengah 56229', pic: 'Nensi Elsa Anandita' },
  { code: 'HC-WNS07', name: 'Jalan Wonosari KM 7', area: 'Yogyakarta', lat: -7.8240, lng: 110.4250, address: 'Jl. Wonosari No.Km. 7, Mantup, Baturetno, Kec. Banguntapan, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55198', pic: 'Arfian Saifullah' },
  { code: 'HC-NGL01', name: 'Nanggulan', area: 'Yogyakarta', lat: -7.7540, lng: 110.2060, address: 'Soronangolin, Jati Sarono, Kec. Nanggulan, Kabupaten Kulon Progo, Daerah Istimewa Yogyakarta 55671', pic: 'Tri Cahyo Nugroho' },
  { code: 'HC-PWJ01', name: 'Purworejo', area: 'Purworejo', lat: -7.7000, lng: 110.0062, address: 'Jl. Dewi Sartika, Rw. V, Sindurjan, Kec. Purworejo, Kabupaten Purworejo, Jawa Tengah 54113', pic: 'Ahmad Nur Amirulloh' },
  { code: 'HC-PRK01', name: 'Parakan', area: 'Temanggung', lat: -7.2840, lng: 110.1050, address: 'Jetis Kauman, Parakan Kauman, Kec. Parakan, Kabupaten Temanggung, Jawa Tengah', pic: 'Elsa Cahya Ningrum' },
  { code: 'HC-PYG01', name: 'Piyungan', area: 'Yogyakarta', lat: -7.8350, lng: 110.4720, address: 'Sandeyan, Srimulyo, Kec. Piyungan, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55792', pic: 'Fikri Ilham Murianto' },
  { code: 'HC-KRT01', name: 'Kertek', area: 'Wonosobo', lat: -7.3920, lng: 109.9680, address: 'Krakalsantren, Karangluhur, Kec. Kertek, Kabupaten Wonosobo, Jawa Tengah', pic: 'Triyanti Nofi Kartikasari' },
  { code: 'HC-SCG01', name: 'Secang', area: 'Magelang', lat: -7.3950, lng: 110.2440, address: 'Secang, Kec. Secang, Kabupaten Magelang, Jawa Tengah', pic: 'Muchammad Fani Alfaizi' },
  { code: 'HC-IMB01', name: 'Imogiri Barat', area: 'Yogyakarta', lat: -7.8640, lng: 110.3690, address: 'Jl. Imogiri Barat No.KM.6, Bakung, Bangunharjo, Kec. Sewon, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55188', pic: 'Muhammad Sulkhan Zuhri' },
  { code: 'HC-WNS01', name: 'Wonosari', area: 'Yogyakarta', lat: -7.9660, lng: 110.6020, address: 'Jl. Brigjen Katamso No.32, Gadungsari, Wonosari, Kec. Wonosari, Kabupaten Gunungkidul, Daerah Istimewa Yogyakarta 55851', pic: 'Herry Setyawan' },
  { code: 'HC-NGR01', name: 'Ngadirejo', area: 'Temanggung', lat: -7.2480, lng: 110.0680, address: 'Jl. Raya Ngadirejo, Gondang Duwur, Petirejo, Kec. Ngadirejo, Kabupaten Temanggung, Jawa Tengah 56254', pic: 'Dao Chalim' },
  { code: 'HC-BLO01', name: 'Blok O', area: 'Yogyakarta', lat: -7.7980, lng: 110.4100, address: 'Jl. Maguwo No.141, Karang Bendo, Banguntapan, Kec. Banguntapan, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55198', pic: 'Tri Wahyu Hidayah Sunhaji' },
  { code: 'HC-WSB01', name: 'Ronggolawe (Wonosobo)', area: 'Wonosobo', lat: -7.3620, lng: 109.9030, address: 'Jl. Pasukan Ronggolawe, Wonosobo Timur, Wonosobo Tim., Kec. Wonosobo, Kabupaten Wonosobo, Jawa Tengah 56311', pic: '' },
  { code: 'HC-BRB01', name: 'Berbah', area: 'Yogyakarta', lat: -7.8040, lng: 110.4520, address: 'Jl. Sanggrahan-Berbah, Berbah, Tegaltirto, Kec. Berbah, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55573', pic: 'Lita Dwi Oktavianti' },
  { code: 'HC-SYG01', name: 'Seyegan', area: 'Yogyakarta', lat: -7.7280, lng: 110.3020, address: 'Kasulan, Margodadi, Kec. Seyegan, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55561', pic: 'Widya Nur Qolby' },
  { code: 'HC-PRB01', name: 'Prambanan', area: 'Yogyakarta', lat: -7.7521, lng: 110.4914, address: 'Jl. Raya Solo - Yogyakarta.18 C, Koplak, Kb. Dalem Kidul, Kec. Prambanan, Kabupaten Klaten, Jawa Tengah 57454, Kabupaten Klaten, Jawa Tengah 55581', pic: 'Wahyu Ramadhana' },
  { code: 'HC-PLY01', name: 'Playen', area: 'Yogyakarta', lat: -7.9540, lng: 110.5507, address: 'Siyono Wetan, Logandeng, Kec. Playen, Kabupaten Gunungkidul, Daerah Istimewa Yogyakarta', pic: 'Aryanti' },
  { code: 'HC-GRB01', name: 'Grabag', area: 'Magelang', lat: -7.3760, lng: 110.3120, address: 'J8HF+9PQ, Puntingan, Grabag, Kec. Grabag, Kabupaten Magelang, Jawa Tengah', pic: 'Okta Devi Nugraheni' },
  { code: 'HC-KRG01', name: 'Kronggahan', area: 'Yogyakarta', lat: -7.7530, lng: 110.3400, address: 'Jl. Kebon Agung No.184, Kranggahan I, Trihanggo, Kec. Gamping, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55291', pic: '' },
  { code: 'HC-TJM01', name: 'Tajem', area: 'Yogyakarta', lat: -7.7370, lng: 110.4340, address: '7C4M+6JR, Kenayan, Wedomartani, Kec. Ngemplak, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55584', pic: '' },
  { code: 'HC-MTJ01', name: 'Mantrijeron', area: 'Yogyakarta', lat: -7.8155, lng: 110.3610, address: 'Jl. Mayjend Sutoyo No.83B, Mantrijeron, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55131', pic: '' },
  { code: 'HC-GDN05', name: 'Godean KM 5', area: 'Yogyakarta', lat: -7.7760, lng: 110.3240, address: 'Jalan Godean Km 5 (Ruko Telagareja No 4), Area Sawah, Banyuraden, Gamping, Sleman, Daerah Istimewa Yogyakarta 55293', pic: '' },
  { code: 'HC-NTN01', name: 'Bantul Niten', area: 'Yogyakarta', lat: -7.8380, lng: 110.3510, address: 'Jl. Bantul, Nyemengan, Tirtonirmolo, Kec. Kasihan, Kabupaten Bantul, Daerah Istimewa Yogyakarta 55184', pic: '' },
  { code: 'HC-GDM01', name: 'Godean Munggur', area: 'Yogyakarta', lat: -7.7650, lng: 110.2850, address: 'Godean, Sleman, Daerah Istimewa Yogyakarta', pic: '' },
];

const BY_CODE = new Map<string, OutletGeoInfo>();
const BY_NAME = new Map<string, OutletGeoInfo>();

function normName(raw: string): string {
  return stripHaraPrefix(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

OUTLET_GEO_CATALOG.forEach((g) => {
  BY_CODE.set(g.code.toUpperCase(), g);
  BY_NAME.set(normName(g.name), g);
});

export function resolveOutletGeo(outlet: Pick<Outlet, 'kode_outlet' | 'nama_outlet' | 'alamat'>): OutletGeoInfo | null {
  const code = (outlet.kode_outlet || '').trim().toUpperCase();
  if (code && BY_CODE.has(code)) {
    return BY_CODE.get(code)!;
  }

  const normalized = normName(outlet.nama_outlet || '');
  if (normalized && BY_NAME.has(normalized)) {
    return BY_NAME.get(normalized)!;
  }

  // Fuzzy substring match fallback (prefer longer exact match first)
  let best: OutletGeoInfo | null = null;
  for (const g of OUTLET_GEO_CATALOG) {
    const gn = normName(g.name);
    if (!gn || !normalized) continue;
    if (normalized.includes(gn) || gn.includes(normalized)) {
      if (!best || gn.length > normName(best.name).length) {
        best = g;
      }
    }
  }
  return best;
}

export function inferAreaFromAddress(address?: string): string {
  const low = (address || '').toLowerCase();
  if (low.includes('wonosobo') || low.includes('kertek')) return 'Wonosobo';
  if (low.includes('temanggung') || low.includes('parakan') || low.includes('ngadirejo')) return 'Temanggung';
  if (low.includes('magelang') || low.includes('borobudur') || low.includes('secang') || low.includes('grabag')) return 'Magelang';
  if (low.includes('purworejo')) return 'Purworejo';
  if (low.includes('klaten') || low.includes('boyolali')) return 'Klaten';
  if (low.includes('sukoharjo') || low.includes('baki')) return 'Sukoharjo';
  return 'Yogyakarta';
}
