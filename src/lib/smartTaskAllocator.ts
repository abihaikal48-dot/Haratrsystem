/**
 * HARA TROS — Smart Onboarding Station & Task Allocator Engine
 * Rule-based constraint engine grounded in SOP HARA Chicken (HC-SOP-11-PKP).
 */

import type {
  GenderKru,
  OnboardingBatch,
  OnboardingTaskAllocationSnapshot,
} from '../types';

export type AllocatorDay = 'Day I' | 'Day II';
export type StationSK = 'SK I' | 'SK II';
export type ItemCategory = 'wajib_sk' | 'wajib_all_crew' | 'auto_scale';
export type EquipmentTag =
  | 'Fryer 160°C'
  | 'Fryer 150°C'
  | 'Wajan 500ml'
  | 'Kompor'
  | 'Rice Cooker Miyako'
  | 'Wok'
  | 'Grill Pan 180°C'
  | 'Torch'
  | 'Cobek Batu'
  | 'Chopper'
  | 'Blender'
  | 'Cup Sealer 160°C'
  | 'Meja Prep';

export interface EquipmentCapacityConfig {
  deep_fryer: number;
  kompor_dua_tungku: number;
  rice_cooker_gas: number;
  meja_preparasi: number;
  wastafel: number;
  blender: number;
}

export const DEFAULT_EQUIPMENT_CAPACITY: EquipmentCapacityConfig = {
  deep_fryer: 2,
  kompor_dua_tungku: 2,
  rice_cooker_gas: 1,
  meja_preparasi: 2,
  wastafel: 4,
  blender: 1,
};

export interface SopProductMeta {
  id: string;
  name: string;
  shortName: string;
  day: AllocatorDay;
  section: 'Day I Bag. I' | 'Day I Bag. II' | 'Day II All Crew' | 'Day II Utama' | 'Day II Minuman';
  category: ItemCategory;
  activeMin: number;
  passiveMin: number;
  totalMinLabel: string;
  equipment: EquipmentTag[];
  killSwitch: string;
  sopCode: 'HC-SOP-11-PKP';
  isDoublePriority?: boolean; // Day I Bag. II menu ganda (skala 2 pada 9-10 orang)
  isReducedOn16?: boolean; // Menu rakit cepat yang diturunkan 2 -> 1 pada mode default 16 porsi
  flavorWave?: 'Vanilla' | 'Strawberry' | 'Coklat';
  isFirstMandatoryDay2?: boolean;
}

export const SOP_ALLOCATOR_PRODUCTS: ReadonlyArray<SopProductMeta> = [
  // ===================== DAY I — BAGIAN I =====================
  {
    id: 'nasi_putih_d1',
    name: 'Nasi Putih',
    shortName: 'Nasi',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 5,
    passiveMin: 33,
    totalMinLabel: '37–40 mnt (5 mnt aktif)',
    equipment: ['Rice Cooker Miyako'],
    killSwitch: 'Wajib diamkan tanak 15 mnt setelah jegleg sebelum pindah Magicom. Tidak memakai tungku kompor.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'teh_racikan_d1',
    name: 'Teh Racikan',
    shortName: 'Teh',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 10,
    passiveMin: 25,
    totalMinLabel: '35–38 mnt (20 mnt steeping)',
    equipment: ['Kompor'],
    killSwitch: 'Rebus air 4L 10 mnt, wajib steeping tertutup 20 mnt pasif di luar tungku, lalu saring 2×.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'sup_sayur_d1',
    name: 'Sup Sayur',
    shortName: 'Sup',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 20,
    passiveMin: 15,
    totalMinLabel: '35 mnt',
    equipment: ['Kompor', 'Cobek Batu'],
    killSwitch: 'Uleg bawang putih & kapulaga 12 mnt. Rebus wortel 2 mnt → kol 2 mnt → matikan api baru seledri/daun bawang → Slow Cooker.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'sambal_bawang_d1',
    name: 'Sambal Bawang',
    shortName: 'Sbl Bawang',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 22,
    passiveMin: 3,
    totalMinLabel: '25 mnt',
    equipment: ['Kompor', 'Cobek Batu'],
    killSwitch: 'Goreng layu 3–5 mnt. WAJIB uleg manual cobek batu — DILARANG blender/chopper. Siram 60 ml minyak panas.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'ayam_krispi_d1',
    name: 'Ayam Krispi',
    shortName: 'Ayam Krispi',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 8,
    passiveMin: 12,
    totalMinLabel: '20 mnt',
    equipment: ['Fryer 160°C'],
    killSwitch: 'Minyak 160°C (awal 175°C), goreng 12 mnt, double dusting tanpa diremas.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'ayam_utuh_d1',
    name: 'Ayam Utuh',
    shortName: 'Ayam Utuh',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 6,
    passiveMin: 12,
    totalMinLabel: '18 mnt',
    equipment: ['Fryer 150°C'],
    killSwitch: 'Minyak 150°C, goreng 12 mnt, mekarkan dengan 2 jepitan, balik tiap 3 mnt.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'terong_krispi_d1',
    name: 'Terong Krispi',
    shortName: 'Terong',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 7,
    passiveMin: 15,
    totalMinLabel: '22 mnt (marinasi 10 mnt)',
    equipment: ['Fryer 150°C'],
    killSwitch: 'Wajib rendam marinasi 10 mnt sebelum goreng di Deep Fryer 150°C selama 5 mnt.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'spinach_d1',
    name: 'Spinach (Bayam Krispi)',
    shortName: 'Spinach',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 18,
    passiveMin: 2,
    totalMinLabel: '20 mnt',
    equipment: ['Wajan 500ml'],
    killSwitch: 'Prep petik & rajang 15 mnt. Goreng di Wajan Kompor 500 ml minyak api sedang 90 dtk/batch — BUKAN deep fryer.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'scramble_egg_d1',
    name: 'Scramble Egg',
    shortName: 'Scramble',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 5,
    passiveMin: 0,
    totalMinLabel: '5 mnt',
    equipment: ['Kompor'],
    killSwitch: 'Api sedang-kecil 2,5 mnt dengan spatula silikon.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'indomie_d1',
    name: 'Indomie',
    shortName: 'Indomie',
    day: 'Day I',
    section: 'Day I Bag. I',
    category: 'wajib_sk',
    activeMin: 5,
    passiveMin: 3,
    totalMinLabel: '8 mnt',
    equipment: ['Kompor'],
    killSwitch: 'Rebus tepat 2 menit agar al dente.',
    sopCode: 'HC-SOP-11-PKP',
  },

  // ===================== DAY I — BAGIAN II (12 VARIAN) =====================
  {
    id: 'geprek_ori',
    name: 'Geprek Ori',
    shortName: 'Geprek Ori',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 2,
    passiveMin: 0,
    totalMinLabel: '2 mnt',
    equipment: ['Cobek Batu'],
    killSwitch: 'Ulek sambal 30g di cobek batu (tare/zero), 2 slice timun miring 45°.',
    sopCode: 'HC-SOP-11-PKP',
    isDoublePriority: true,
    isReducedOn16: true,
  },
  {
    id: 'hot_nashville',
    name: 'Hot Nashville',
    shortName: 'Nashville',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 2,
    passiveMin: 0,
    totalMinLabel: '2 mnt',
    equipment: ['Meja Prep'],
    killSwitch: 'Rendam minyak bumbu Nashville 1 mnt + WAJIB alas 1 lembar plastik khusus Nashville.',
    sopCode: 'HC-SOP-11-PKP',
    isDoublePriority: true,
  },
  {
    id: 'krisbar_ori',
    name: 'Krisbar Ori',
    shortName: 'Krisbar Ori',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 6.5,
    passiveMin: 0,
    totalMinLabel: '6,5 mnt',
    equipment: ['Grill Pan 180°C'],
    killSwitch: 'WAJIB 2× celup & 2× bakar di grill pan 180°C. Cuci busa kasar setiap 3× pakai.',
    sopCode: 'HC-SOP-11-PKP',
    isDoublePriority: true,
  },
  {
    id: 'krisbar_geprek',
    name: 'Krisbar Geprek',
    shortName: 'Krisbar Gpr',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 6.5,
    passiveMin: 0,
    totalMinLabel: '6,5 mnt',
    equipment: ['Grill Pan 180°C', 'Cobek Batu'],
    killSwitch: 'WAJIB 2× celup & 2× bakar di grill pan 180°C sebelum digeprek.',
    sopCode: 'HC-SOP-11-PKP',
    isDoublePriority: true,
  },
  {
    id: 'geprek_keju_parut',
    name: 'Geprek Keju Parut',
    shortName: 'Keju Parut',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 3,
    passiveMin: 0,
    totalMinLabel: '3 mnt',
    equipment: ['Cobek Batu'],
    killSwitch: 'Parut keju langsung di atas piring/box — DILARANG diparut di atas cobek.',
    sopCode: 'HC-SOP-11-PKP',
    isDoublePriority: true,
    isReducedOn16: true,
  },
  {
    id: 'geprek_mozarella',
    name: 'Geprek Mozarella',
    shortName: 'Mozarella',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 4.5,
    passiveMin: 0,
    totalMinLabel: '4,5 mnt',
    equipment: ['Torch', 'Cobek Batu'],
    killSwitch: 'Torch jarak 10 cm langsung di atas cobek batu hingga meleleh rata.',
    sopCode: 'HC-SOP-11-PKP',
    isDoublePriority: true,
  },
  {
    id: 'mentai_krispi',
    name: 'Mentai Krispi',
    shortName: 'Mentai Krp',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 5.5,
    passiveMin: 0,
    totalMinLabel: '5,5 mnt',
    equipment: ['Torch'],
    killSwitch: 'Torch merata, angkat WAJIB pakai 2 solet agar ayam tidak hancur.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'geprek_mentai',
    name: 'Geprek Mentai',
    shortName: 'Mentai Gpr',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 5.5,
    passiveMin: 0,
    totalMinLabel: '5,5 mnt',
    equipment: ['Torch', 'Cobek Batu'],
    killSwitch: 'Torch merata, angkat WAJIB pakai 2 solet.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'ayoli_krispi',
    name: 'Ayoli Krispi',
    shortName: 'Ayoli Krp',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 3.5,
    passiveMin: 0,
    totalMinLabel: '3,5 mnt',
    equipment: ['Meja Prep'],
    killSwitch: '25g mayo + 10g chili oil WAJIB diaduk pakai garpu (bukan sendok).',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'geprek_ayoli',
    name: 'Geprek Ayoli',
    shortName: 'Ayoli Gpr',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 3.5,
    passiveMin: 0,
    totalMinLabel: '3,5 mnt',
    equipment: ['Cobek Batu'],
    killSwitch: '25g mayo + 10g chili oil WAJIB diaduk pakai garpu.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'nasgor_ori',
    name: 'Nasi Goreng Ori',
    shortName: 'Nasgor Ori',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 15,
    passiveMin: 0,
    totalMinLabel: '15 mnt',
    equipment: ['Wok'],
    killSwitch: 'Wok api besar (wok hei), 170g nasi dingin + 20g bumbu (tare/zero), TANPA timun.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'nasgor_geprek',
    name: 'Nasi Goreng Geprek',
    shortName: 'Nasgor Gpr',
    day: 'Day I',
    section: 'Day I Bag. II',
    category: 'auto_scale',
    activeMin: 15,
    passiveMin: 0,
    totalMinLabel: '15 mnt',
    equipment: ['Wok', 'Cobek Batu'],
    killSwitch: 'Wok api besar (wok hei), 170g nasi dingin + 20g bumbu, WAJIB + 2 slice timun.',
    sopCode: 'HC-SOP-11-PKP',
  },

  // ===================== DAY II — ALL CREW =====================
  {
    id: 'jamur_enoki',
    name: 'Jamur Enoki Krispi',
    shortName: 'Enoki',
    day: 'Day II',
    section: 'Day II All Crew',
    category: 'wajib_all_crew',
    activeMin: 5,
    passiveMin: 3,
    totalMinLabel: '8 mnt (WAJIB PERTAMA)',
    equipment: ['Fryer 150°C'],
    killSwitch: 'WAJIB PERTAMA di Day II! Deep Fryer 150°C selama 3 mnt, pipihkan mekar kipas, double dusting.',
    sopCode: 'HC-SOP-11-PKP',
    isFirstMandatoryDay2: true,
  },
  {
    id: 'kentang_goreng',
    name: 'Kentang Goreng',
    shortName: 'Kentang',
    day: 'Day II',
    section: 'Day II All Crew',
    category: 'wajib_all_crew',
    activeMin: 3,
    passiveMin: 5,
    totalMinLabel: '8 mnt',
    equipment: ['Wajan 500ml'],
    killSwitch: 'Goreng langsung kondisi BEKU (DILARANG thawing!) di Wajan Kompor 500 ml api sedang 5 mnt — BUKAN deep fryer.',
    sopCode: 'HC-SOP-11-PKP',
  },

  // ===================== DAY II — PRODUK UTAMA =====================
  {
    id: 'nasi_putih_d2',
    name: 'Nasi Putih',
    shortName: 'Nasi',
    day: 'Day II',
    section: 'Day II Utama',
    category: 'wajib_sk',
    activeMin: 5,
    passiveMin: 33,
    totalMinLabel: '37–40 mnt (5 mnt aktif)',
    equipment: ['Rice Cooker Miyako'],
    killSwitch: 'Diamkan tanak 15 mnt setelah jegleg sebelum pindah Magicom.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'teh_racikan_d2',
    name: 'Teh Racikan',
    shortName: 'Teh',
    day: 'Day II',
    section: 'Day II Utama',
    category: 'wajib_sk',
    activeMin: 10,
    passiveMin: 25,
    totalMinLabel: '35–38 mnt (20 mnt steeping)',
    equipment: ['Kompor'],
    killSwitch: 'Rebus air 4L 10 mnt, wajib steeping tertutup 20 mnt pasif di luar tungku, saring 2×.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'ayam_krispi_d2',
    name: 'Ayam Krispi',
    shortName: 'Ayam Krispi',
    day: 'Day II',
    section: 'Day II Utama',
    category: 'wajib_sk',
    activeMin: 8,
    passiveMin: 12,
    totalMinLabel: '20 mnt',
    equipment: ['Fryer 160°C'],
    killSwitch: 'Minyak 160°C (awal 175°C), goreng 12 mnt, double dusting tanpa diremas.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'kulit_krispi_d2',
    name: 'Kulit Krispi',
    shortName: 'Kulit',
    day: 'Day II',
    section: 'Day II Utama',
    category: 'wajib_sk',
    activeMin: 13,
    passiveMin: 12,
    totalMinLabel: '25 mnt',
    equipment: ['Fryer 150°C'],
    killSwitch: 'Minyak 150°C, goreng 12 mnt, masukkan SELEMbar demi selembar agar tidak menggumpal.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'sambal_matah_d2',
    name: 'Sambal Matah',
    shortName: 'Sbl Matah',
    day: 'Day II',
    section: 'Day II Utama',
    category: 'wajib_sk',
    activeMin: 20,
    passiveMin: 3,
    totalMinLabel: '20–25 mnt',
    equipment: ['Meja Prep', 'Kompor'],
    killSwitch: 'WAJIB iris tipis 1mm seluruh bahan (12–15 mnt), siram 75 ml minyak baru panas.',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'sambal_daun_jeruk_d2',
    name: 'Sambal Daun Jeruk',
    shortName: 'Sbl Daun Jeruk',
    day: 'Day II',
    section: 'Day II Utama',
    category: 'wajib_sk',
    activeMin: 15,
    passiveMin: 2,
    totalMinLabel: '15–18 mnt',
    equipment: ['Chopper', 'Kompor'],
    killSwitch: 'Buang tulang tengah daun jeruk, chopper mode PULSE 3–4× tekan, siram 100 ml minyak baru panas.',
    sopCode: 'HC-SOP-11-PKP',
  },

  // ===================== DAY II — MINUMAN =====================
  {
    id: 'ms_vanilla',
    name: 'Milkshake Vanilla',
    shortName: 'MS Vanilla',
    day: 'Day II',
    section: 'Day II Minuman',
    category: 'auto_scale',
    activeMin: 4,
    passiveMin: 0,
    totalMinLabel: '4 mnt',
    equipment: ['Blender', 'Cup Sealer 160°C'],
    killSwitch: 'Larutkan 30g powder dengan 50 ml air hangat dulu sebelum air dingin & es batu. Gelombang 1 Blender.',
    sopCode: 'HC-SOP-11-PKP',
    flavorWave: 'Vanilla',
  },
  {
    id: 'ms_strawberry',
    name: 'Milkshake Strawberry',
    shortName: 'MS Strawberry',
    day: 'Day II',
    section: 'Day II Minuman',
    category: 'auto_scale',
    activeMin: 4,
    passiveMin: 0,
    totalMinLabel: '4 mnt',
    equipment: ['Blender', 'Cup Sealer 160°C'],
    killSwitch: 'Larutkan 30g powder dengan 50 ml air hangat dulu. Gelombang 2 Blender (setelah 1× bilas).',
    sopCode: 'HC-SOP-11-PKP',
    flavorWave: 'Strawberry',
  },
  {
    id: 'ms_coklat',
    name: 'Milkshake Coklat',
    shortName: 'MS Coklat',
    day: 'Day II',
    section: 'Day II Minuman',
    category: 'auto_scale',
    activeMin: 4,
    passiveMin: 0,
    totalMinLabel: '4 mnt',
    equipment: ['Blender', 'Cup Sealer 160°C'],
    killSwitch: 'Larutkan 30g powder dengan 50 ml air hangat dulu. Gelombang 3 Blender (setelah 1× bilas).',
    sopCode: 'HC-SOP-11-PKP',
    flavorWave: 'Coklat',
  },
  {
    id: 'susu_coklat',
    name: 'Susu Coklat',
    shortName: 'Susu Coklat',
    day: 'Day II',
    section: 'Day II Minuman',
    category: 'auto_scale',
    activeMin: 3,
    passiveMin: 0,
    totalMinLabel: '3 mnt',
    equipment: ['Cup Sealer 160°C'],
    killSwitch: '30g powder WAJIB dilarutkan dulu dengan 50 ml air hangat sebelum ditambah air dingin & es batu (non-blender).',
    sopCode: 'HC-SOP-11-PKP',
  },
  {
    id: 'orange_ice',
    name: 'Orange',
    shortName: 'Orange',
    day: 'Day II',
    section: 'Day II Minuman',
    category: 'auto_scale',
    activeMin: 2.5,
    passiveMin: 0,
    totalMinLabel: '2,5 mnt',
    equipment: ['Cup Sealer 160°C'],
    killSwitch: 'Buat larutan biang sekaligus, tuang 200 ml + es batu, press Cup Sealer 160°C (non-blender).',
    sopCode: 'HC-SOP-11-PKP',
  },
];

export const PRODUCT_BY_ID: Record<string, SopProductMeta> = Object.fromEntries(
  SOP_ALLOCATOR_PRODUCTS.map((p) => [p.id, p])
);

export const DAY1_BAG2_IDS: string[] = SOP_ALLOCATOR_PRODUCTS
  .filter((p) => p.section === 'Day I Bag. II')
  .map((p) => p.id);

export const DAY2_DRINK_IDS: string[] = SOP_ALLOCATOR_PRODUCTS
  .filter((p) => p.section === 'Day II Minuman')
  .map((p) => p.id);

export const DAY1_SK1_MANDATORY = [
  'nasi_putih_d1', 'ayam_krispi_d1', 'ayam_utuh_d1', 'sup_sayur_d1',
  'terong_krispi_d1', 'scramble_egg_d1', 'indomie_d1', 'spinach_d1',
];

export const DAY1_SK2_MANDATORY = [
  'teh_racikan_d1', 'ayam_krispi_d1', 'ayam_utuh_d1', 'sambal_bawang_d1',
  'terong_krispi_d1', 'scramble_egg_d1', 'indomie_d1', 'spinach_d1',
];

export const DAY2_SK1_MANDATORY = [
  'nasi_putih_d2', 'ayam_krispi_d2', 'kulit_krispi_d2', 'sambal_matah_d2',
];

export const DAY2_SK2_MANDATORY = [
  'teh_racikan_d2', 'ayam_krispi_d2', 'kulit_krispi_d2', 'sambal_daun_jeruk_d2',
];

export interface AllocatorParticipantState {
  kru_id: string;
  nama_kru: string;
  jenis_kelamin?: GenderKru;
  status_kru?: 'baru' | 'lama';
  kode_outlet: string;
  hadir: boolean;
  sk: StationSK;
}

export interface SKComposition {
  total: number;
  L: number;
  P: number;
  belumGender: number;
  baru: number;
  lama: number;
}

export interface AssignedTaskItem {
  productId: string;
  name: string;
  shortName: string;
  qty: number;
  activeMin: number; // per unit or allocated slice
  equipment: EquipmentTag[];
  section: SopProductMeta['section'];
  killSwitch: string;
  isFirstMandatoryDay2?: boolean;
  flavorWave?: 'Vanilla' | 'Strawberry' | 'Coklat';
}

export interface ParticipantAllocationResult {
  kru_id: string;
  nama_kru: string;
  kode_outlet: string;
  sk: StationSK;
  effectiveSK: StationSK; // always SK I when merged
  day1Bag1: AssignedTaskItem[];
  day1Bag2: AssignedTaskItem[];
  day2AllCrew: AssignedTaskItem[];
  day2Main: AssignedTaskItem[];
  day2Drinks: AssignedTaskItem[];
  activeMinutesDay1: number;
  activeMinutesDay2: number;
  blenderUsesDay2: number;
  balancerNotes: string[];
}

export interface BlenderWaveEntry {
  wave: 1 | 2 | 3;
  flavor: 'Vanilla' | 'Strawberry' | 'Coklat';
  rizeAfterLabel: string | null;
  assignments: { nama_kru: string; sk: StationSK; qty: number }[];
}

export interface EquipmentTimelineStep {
  order: number;
  title: string;
  tempOrZone: string;
  duration: string;
  detail: string;
  isCritical?: boolean;
}

export interface AllocationPlanResult {
  presentCount: number;
  totalCount: number;
  isMergedSingleSK: boolean;
  sk1Count: number;
  sk2Count: number;
  ratioLabel: string;
  quantities: Record<string, number>;
  day1Bag2Total: number;
  day2DrinksTotal: number;
  autoScaleTierLabel: string;
  participants: ParticipantAllocationResult[];
  blenderWaves: BlenderWaveEntry[];
  fryerTimelineDay1: EquipmentTimelineStep[];
  fryerTimelineDay2: EquipmentTimelineStep[];
  stoveAndSinkDay1: EquipmentTimelineStep[];
  stoveAndSinkDay2: EquipmentTimelineStep[];
  killSwitchesDay1: string[];
  killSwitchesDay2: string[];
  forbiddenWarnings: string[];
}

/**
 * Derive initial participant list from an OnboardingBatch (restoring snapshot if available).
 */
export function buildInitialParticipantStates(batch: OnboardingBatch | null): AllocatorParticipantState[] {
  if (!batch) return [];
  const snapMap = new Map(
    (batch.task_allocation_snapshot?.participants || []).map((p) => [p.kru_id, p])
  );
  const raw: AllocatorParticipantState[] = (batch.peserta || []).map((p, idx) => {
    const snap = snapMap.get(p.kru_id);
    const derivedTenure: 'baru' | 'lama' =
      p.tipe === 'Retraining Karyawan Lama' || (snap?.tipe_peserta === 'Retraining Karyawan Lama')
        ? 'lama'
        : 'baru';
    return {
      kru_id: p.kru_id,
      nama_kru: p.nama_kru,
      jenis_kelamin: p.jenis_kelamin || snap?.jenis_kelamin,
      status_kru: derivedTenure,
      kode_outlet: p.kode_outlet || '-',
      hadir: snap ? snap.hadir : true,
      sk: snap ? snap.sk : idx % 2 === 0 ? 'SK I' : 'SK II',
    };
  });
  return batch.task_allocation_snapshot ? raw : autoBalanceSK(raw);
}

/**
 * Compute live headcount, gender (L/P), and tenure (baru/lama) composition for a group.
 */
export function computeSKComposition(participants: Array<Pick<AllocatorParticipantState, 'jenis_kelamin' | 'status_kru'>>): SKComposition {
  let L = 0;
  let P = 0;
  let belumGender = 0;
  let baru = 0;
  let lama = 0;
  participants.forEach((p) => {
    if (p.jenis_kelamin === 'L') L += 1;
    else if (p.jenis_kelamin === 'P') P += 1;
    else belumGender += 1;

    if (p.status_kru === 'lama') lama += 1;
    else baru += 1;
  });
  return { total: participants.length, L, P, belumGender, baru, lama };
}

export function formatSKCompositionLabel(comp: SKComposition): string {
  const parts: string[] = [`${comp.total} org`];
  if (comp.L > 0 || comp.P > 0) {
    parts.push(`${comp.L}L ${comp.P}P${comp.belumGender > 0 ? ` ${comp.belumGender}?` : ''}`);
  }
  if (comp.baru > 0 && comp.lama > 0) {
    parts.push(`${comp.baru} Baru · ${comp.lama} Lama`);
  } else if (comp.lama > 0) {
    parts.push(`${comp.lama} Lama`);
  } else if (comp.baru > 0 && comp.total > 0) {
    parts.push(`${comp.baru} Baru`);
  }
  return parts.join(' · ');
}

/**
 * Auto-Balance SK (Stratified):
 * Splits present participants between SK I and SK II while balancing:
 *   1. Headcount (max diff 1: 10=5:5, 9=5:4, 8=4:4, 7=4:3, 6=3:3, 5=3:2)
 *   2. Gender L/P (max diff 1 whenever possible)
 *   3. Tenure Baru/Lama (max diff 1 whenever possible)
 * If <= 4 present, places all present into SK I (Auto-Merge 1 SK).
 */
export function autoBalanceSK(participants: AllocatorParticipantState[]): AllocatorParticipantState[] {
  const presentIndices = participants
    .map((p, i) => (p.hadir ? i : -1))
    .filter((i) => i >= 0);

  const presentCount = presentIndices.length;
  const merge = presentCount <= 4;
  const sk1Target = merge ? presentCount : Math.ceil(presentCount / 2);
  const sk2Target = presentCount - sk1Target;

  const next = participants.map((p) => ({ ...p }));
  if (merge) {
    presentIndices.forEach((pIdx) => {
      next[pIdx].sk = 'SK I';
    });
    return next;
  }

  // Group into strata by (tenure, gender) so each stratum alternates cleanly across SK I & SK II
  const stratumKey = (p: AllocatorParticipantState) => {
    const t = p.status_kru === 'lama' ? 1 : 0; // Baru first
    const g = p.jenis_kelamin === 'L' ? 0 : p.jenis_kelamin === 'P' ? 1 : 2;
    return t * 3 + g;
  };

  const orderedIndices = [...presentIndices].sort((a, b) => {
    const sa = stratumKey(next[a]);
    const sb = stratumKey(next[b]);
    if (sa !== sb) return sa - sb;
    return a - b;
  });

  const stats: Record<StationSK, { total: number; L: number; P: number; U: number; baru: number; lama: number }> = {
    'SK I': { total: 0, L: 0, P: 0, U: 0, baru: 0, lama: 0 },
    'SK II': { total: 0, L: 0, P: 0, U: 0, baru: 0, lama: 0 },
  };

  const bump = (sk: StationSK, p: AllocatorParticipantState) => {
    stats[sk].total += 1;
    if (p.jenis_kelamin === 'L') stats[sk].L += 1;
    else if (p.jenis_kelamin === 'P') stats[sk].P += 1;
    else stats[sk].U += 1;
    if (p.status_kru === 'lama') stats[sk].lama += 1;
    else stats[sk].baru += 1;
  };

  const pickCost = (sk: StationSK, p: AllocatorParticipantState) => {
    const s = stats[sk];
    const sameGender = p.jenis_kelamin === 'L' ? s.L : p.jenis_kelamin === 'P' ? s.P : s.U;
    const sameTenure = p.status_kru === 'lama' ? s.lama : s.baru;
    // Prioritize keeping exact gender & tenure balance first, then total headcount
    return sameGender * 10 + sameTenure * 10 + s.total * 2;
  };

  orderedIndices.forEach((pIdx) => {
    const p = next[pIdx];
    const can1 = stats['SK I'].total < sk1Target;
    const can2 = stats['SK II'].total < sk2Target;
    let chosen: StationSK = 'SK I';
    if (can1 && !can2) {
      chosen = 'SK I';
    } else if (!can1 && can2) {
      chosen = 'SK II';
    } else {
      const c1 = pickCost('SK I', p);
      const c2 = pickCost('SK II', p);
      if (c1 < c2) chosen = 'SK I';
      else if (c2 < c1) chosen = 'SK II';
      else chosen = stats['SK I'].total <= stats['SK II'].total ? 'SK I' : 'SK II';
    }
    p.sk = chosen;
    bump(chosen, p);
  });

  return next;
}

export function toggleParticipantPresence(
  participants: AllocatorParticipantState[],
  kruId: string
): AllocatorParticipantState[] {
  return participants.map((p) => (p.kru_id === kruId ? { ...p, hadir: !p.hadir } : p));
}

export function swapParticipantSK(
  participants: AllocatorParticipantState[],
  kruId: string
): AllocatorParticipantState[] {
  return participants.map((p) =>
    p.kru_id === kruId ? { ...p, sk: p.sk === 'SK I' ? 'SK II' : 'SK I' } : p
  );
}

export function updateParticipantGender(
  participants: AllocatorParticipantState[],
  kruId: string,
  gender: GenderKru | undefined
): AllocatorParticipantState[] {
  return participants.map((p) => (p.kru_id === kruId ? { ...p, jenis_kelamin: gender } : p));
}

export function updateParticipantTenure(
  participants: AllocatorParticipantState[],
  kruId: string,
  tenure: 'baru' | 'lama'
): AllocatorParticipantState[] {
  return participants.map((p) => (p.kru_id === kruId ? { ...p, status_kru: tenure } : p));
}

/**
 * Auto-scaling matrix (Category 1, 2, 3) with optional Full 18 toggle & manual overrides.
 */
export function computeAutoScaledQuantities(
  presentCount: number,
  options: { full18Day1Bag2?: boolean; manualOverrides?: Record<string, number> } = {}
): {
  quantities: Record<string, number>;
  day1Bag2Total: number;
  day2DrinksTotal: number;
  tierLabel: string;
} {
  const n = Math.max(0, presentCount);
  const quantities: Record<string, number> = {};

  // Category 1 — Wajib per SK
  const skCount = n <= 4 ? (n > 0 ? 1 : 0) : 2;
  DAY1_SK1_MANDATORY.forEach((id) => {
    quantities[id] = (quantities[id] || 0) + (n > 0 ? 1 : 0);
  });
  if (skCount === 2) {
    DAY1_SK2_MANDATORY.forEach((id) => {
      quantities[id] = (quantities[id] || 0) + 1;
    });
  } else if (n > 0) {
    // Auto-Merge: keep distinct SK II items mandatory
    quantities['teh_racikan_d1'] = 1;
    quantities['sambal_bawang_d1'] = 1;
  }

  DAY2_SK1_MANDATORY.forEach((id) => {
    quantities[id] = (quantities[id] || 0) + (n > 0 ? 1 : 0);
  });
  if (skCount === 2) {
    DAY2_SK2_MANDATORY.forEach((id) => {
      quantities[id] = (quantities[id] || 0) + 1;
    });
  } else if (n > 0) {
    quantities['teh_racikan_d2'] = 1;
    quantities['sambal_daun_jeruk_d2'] = 1;
  }

  // Category 2 — Wajib All Crew (1:1)
  quantities['jamur_enoki'] = n;
  quantities['kentang_goreng'] = n;

  // Category 3 — Auto-Scaling Matrix
  let tierLabel = '≤ 4 Orang (1 SK Merge)';
  if (n >= 9) {
    tierLabel = '9–10 Orang (2 SK · Skala Penuh)';
    DAY1_BAG2_IDS.forEach((id) => {
      quantities[id] = PRODUCT_BY_ID[id].isDoublePriority ? 2 : 1;
    });
    quantities['ms_vanilla'] = 3;
    quantities['ms_strawberry'] = 3;
    quantities['ms_coklat'] = 3;
    quantities['susu_coklat'] = 3;
    quantities['orange_ice'] = 6;
  } else if (n >= 7) {
    tierLabel = options.full18Day1Bag2
      ? '7–8 Orang (2 SK · Full 18 Porsi)'
      : '7–8 Orang (2 SK · Auto-Scale 16)';
    DAY1_BAG2_IDS.forEach((id) => {
      const meta = PRODUCT_BY_ID[id];
      if (!meta.isDoublePriority) {
        quantities[id] = 1;
      } else if (!options.full18Day1Bag2 && meta.isReducedOn16) {
        quantities[id] = 1;
      } else {
        quantities[id] = 2;
      }
    });
    quantities['ms_vanilla'] = 2;
    quantities['ms_strawberry'] = 2;
    quantities['ms_coklat'] = 2;
    quantities['susu_coklat'] = 3;
    quantities['orange_ice'] = 4;
  } else if (n >= 5) {
    tierLabel = '5–6 Orang (2 SK · Ringkas 12)';
    DAY1_BAG2_IDS.forEach((id) => {
      quantities[id] = 1;
    });
    quantities['ms_vanilla'] = 1;
    quantities['ms_strawberry'] = 1;
    quantities['ms_coklat'] = 1;
    quantities['susu_coklat'] = 2;
    quantities['orange_ice'] = 4;
  } else {
    tierLabel = '≤ 4 Orang (1 SK Merge)';
    DAY1_BAG2_IDS.forEach((id) => {
      quantities[id] = n > 0 ? 1 : 0;
    });
    quantities['ms_vanilla'] = n > 0 ? 1 : 0;
    quantities['ms_strawberry'] = n > 0 ? 1 : 0;
    quantities['ms_coklat'] = n > 0 ? 1 : 0;
    quantities['susu_coklat'] = n > 0 ? 2 : 0;
    quantities['orange_ice'] = n > 0 ? 2 : 0;
  }

  // Apply manual overrides for Category 3 items (minimum 0)
  if (options.manualOverrides) {
    Object.entries(options.manualOverrides).forEach(([id, val]) => {
      if (PRODUCT_BY_ID[id]?.category === 'auto_scale' && Number.isFinite(val)) {
        quantities[id] = Math.max(0, Math.round(val));
      }
    });
  }

  const day1Bag2Total = DAY1_BAG2_IDS.reduce((s, id) => s + (quantities[id] || 0), 0);
  const day2DrinksTotal = DAY2_DRINK_IDS.reduce((s, id) => s + (quantities[id] || 0), 0);

  return { quantities, day1Bag2Total, day2DrinksTotal, tierLabel };
}

function makeAssignedItem(productId: string, qty: number): AssignedTaskItem {
  const m = PRODUCT_BY_ID[productId];
  return {
    productId: m.id,
    name: m.name,
    shortName: m.shortName,
    qty,
    activeMin: m.activeMin * qty,
    equipment: [...m.equipment],
    section: m.section,
    killSwitch: m.killSwitch,
    isFirstMandatoryDay2: m.isFirstMandatoryDay2,
    flavorWave: m.flavorWave,
  };
}

/**
 * Constraint-based distributor for Day I Bag. I per SK.
 * Guarantees passive-window pairings and zero forbidden heavy pairs when team size allows.
 */
function assignDay1Bag1ForGroup(
  group: ParticipantAllocationResult[],
  sk: StationSK,
  merged: boolean
): void {
  const count = group.length;
  if (count === 0) return;

  const push = (idx: number, id: string, note?: string) => {
    if (!group[idx]) return;
    group[idx].day1Bag1.push(makeAssignedItem(id, 1));
    if (note && !group[idx].balancerNotes.includes(note)) {
      group[idx].balancerNotes.push(note);
    }
  };

  if (merged) {
    // 1 SK Merge (<=4): include all mandatory items + Teh & Sambal Bawang
    const mergedPool = [
      'nasi_putih_d1', 'teh_racikan_d1', 'terong_krispi_d1',
      'sup_sayur_d1', 'scramble_egg_d1',
      'sambal_bawang_d1', 'indomie_d1',
      'spinach_d1', 'ayam_krispi_d1', 'ayam_utuh_d1',
    ];
    if (count === 1) {
      mergedPool.forEach((id) => push(0, id, 'Mode 1 SK Merge (solo)'));
      return;
    }
    if (count === 2) {
      ['nasi_putih_d1', 'teh_racikan_d1', 'terong_krispi_d1', 'ayam_krispi_d1', 'ayam_utuh_d1'].forEach((id) =>
        push(0, id, 'Passive-window + Fryer (1 SK)')
      );
      ['sup_sayur_d1', 'sambal_bawang_d1', 'spinach_d1', 'scramble_egg_d1', 'indomie_d1'].forEach((id) =>
        push(1, id, 'Prep & Kompor (1 SK)')
      );
      return;
    }
    // 3 or 4 people in merged 1 SK
    const pFryer = count - 1;
    push(0, 'nasi_putih_d1', 'Passive-window tanak');
    push(0, 'teh_racikan_d1', 'Passive-window steeping 20 mnt');
    push(0, 'terong_krispi_d1', 'Marinasi 10 mnt');
    push(1, 'sup_sayur_d1', 'Berat + cepat');
    push(1, 'scramble_egg_d1', 'Cepat (2,5 mnt)');
    push(pFryer, 'ayam_krispi_d1', 'Spesialis Deep Fryer');
    push(pFryer, 'ayam_utuh_d1', 'Spesialis Deep Fryer');
    if (count >= 4) {
      push(2, 'sambal_bawang_d1', 'Cobek batu manual');
      push(2, 'indomie_d1', 'Rebus 2 mnt');
      push(pFryer, 'spinach_d1', 'Wajan 500 ml api sedang');
    } else {
      push(1, 'sambal_bawang_d1', 'Cobek batu manual');
      push(0, 'spinach_d1', 'Wajan 500 ml');
      push(1, 'indomie_d1', 'Rebus 2 mnt');
    }
    return;
  }

  // Normal 2 SK Active
  const isSK1 = sk === 'SK I';
  const anchor = isSK1 ? 'nasi_putih_d1' : 'teh_racikan_d1';
  const heavy = isSK1 ? 'sup_sayur_d1' : 'sambal_bawang_d1';

  if (count === 3) {
    if (isSK1) {
      push(0, 'nasi_putih_d1', 'Passive-window tanak + marinasi');
      push(0, 'terong_krispi_d1');
      push(0, 'indomie_d1');
      push(1, 'sup_sayur_d1', 'Berat + cepat');
      push(1, 'scramble_egg_d1');
      push(1, 'spinach_d1');
      push(2, 'ayam_krispi_d1', 'Spesialis Deep Fryer');
      push(2, 'ayam_utuh_d1');
    } else {
      // Exact Master Prompt SK II 3-person rule: 3 - 3 - 2
      push(0, 'teh_racikan_d1', 'Passive-window steeping 20 mnt');
      push(0, 'spinach_d1');
      push(0, 'scramble_egg_d1');
      push(1, 'sambal_bawang_d1', 'Cobek batu + marinasi Terong');
      push(1, 'terong_krispi_d1');
      push(1, 'indomie_d1');
      push(2, 'ayam_krispi_d1', 'Spesialis Deep Fryer');
      push(2, 'ayam_utuh_d1');
    }
    return;
  }

  if (count === 4) {
    push(0, anchor, isSK1 ? 'Passive-window: Nasi + Terong' : 'Passive-window: Teh + Terong');
    push(0, 'terong_krispi_d1');
    push(1, heavy, isSK1 ? 'Berat + cepat: Sup + Scramble' : 'Berat + cepat: Sambal + Scramble');
    push(1, 'scramble_egg_d1');
    push(2, 'spinach_d1', 'Prep rajang + rebus cepat');
    push(2, 'indomie_d1');
    push(3, 'ayam_krispi_d1', 'Spesialis Deep Fryer');
    push(3, 'ayam_utuh_d1');
    return;
  }

  if (count >= 5) {
    // 5+ people: separate Ayam Krispi & Ayam Utuh to 2 different participants!
    push(0, anchor, isSK1 ? 'Passive-window: Nasi + Terong' : 'Passive-window: Teh + Terong');
    push(0, 'terong_krispi_d1');
    push(1, heavy, 'Berat + cepat');
    push(1, 'scramble_egg_d1');
    push(2, 'spinach_d1', 'Prep rajang + rebus cepat');
    push(2, 'indomie_d1');
    push(3, 'ayam_krispi_d1', 'Fryer 160°C (dipisah)');
    push(4, 'ayam_utuh_d1', 'Fryer 150°C (dipisah)');
    return;
  }

  // Fallback for manual asymmetric 1–2 person SK
  const pool = isSK1 ? DAY1_SK1_MANDATORY : DAY1_SK2_MANDATORY;
  pool.forEach((id, i) => push(i % count, id, 'Asimetris manual'));
}

/**
 * Constraint-based distributor for Day II Main Products per SK.
 */
function assignDay2MainForGroup(
  group: ParticipantAllocationResult[],
  sk: StationSK,
  merged: boolean
): void {
  const count = group.length;
  if (count === 0) return;

  const push = (idx: number, id: string, note?: string) => {
    if (!group[idx]) return;
    group[idx].day2Main.push(makeAssignedItem(id, 1));
    if (note && !group[idx].balancerNotes.includes(note)) {
      group[idx].balancerNotes.push(note);
    }
  };

  if (merged) {
    const items = [
      'nasi_putih_d2',
      'teh_racikan_d2',
      'sambal_daun_jeruk_d2',
      'sambal_matah_d2',
      'kulit_krispi_d2',
      'ayam_krispi_d2',
    ];
    items.forEach((id, i) => push(i % count, id, '1 SK Merge Day II'));
    return;
  }

  const isSK1 = sk === 'SK I';
  if (count === 3) {
    if (isSK1) {
      push(0, 'nasi_putih_d2', 'Tanam pasif + Fryer');
      push(0, 'kulit_krispi_d2');
      push(1, 'sambal_matah_d2', 'Prioritas bebas blender');
      push(2, 'ayam_krispi_d2', 'Fryer 160°C');
    } else {
      // Exact Master Prompt rule: Teh + Sambal Daun Jeruk paired on 1 person!
      push(0, 'teh_racikan_d2', 'Steeping 20 mnt menutup Daun Jeruk');
      push(0, 'sambal_daun_jeruk_d2');
      push(1, 'kulit_krispi_d2', 'Fryer 150°C');
      push(2, 'ayam_krispi_d2', 'Fryer 160°C');
    }
    return;
  }

  const pool = isSK1 ? DAY2_SK1_MANDATORY : DAY2_SK2_MANDATORY;
  pool.forEach((id, i) => {
    const note =
      id === 'sambal_matah_d2'
        ? 'Prioritas bebas blender'
        : id === 'sambal_daun_jeruk_d2'
        ? 'Chopper PULSE'
        : undefined;
    push(i % count, id, note);
  });
}

function sumActiveMinutesDay1(p: ParticipantAllocationResult): number {
  const b1 = p.day1Bag1.reduce((s, t) => s + t.activeMin, 0);
  const b2 = p.day1Bag2.reduce((s, t) => s + t.activeMin, 0);
  return Math.round((b1 + b2) * 10) / 10;
}

function sumActiveMinutesDay2(p: ParticipantAllocationResult): number {
  const ac = p.day2AllCrew.reduce((s, t) => s + t.activeMin, 0);
  const mn = p.day2Main.reduce((s, t) => s + t.activeMin, 0);
  const dr = p.day2Drinks.reduce((s, t) => s + t.activeMin, 0);
  return Math.round((ac + mn + dr) * 10) / 10;
}

/**
 * Main Constraint Engine entrypoint.
 */
export function allocateOnboardingTasks(params: {
  participants: AllocatorParticipantState[];
  full18Day1Bag2?: boolean;
  manualOverrides?: Record<string, number>;
  equipmentCapacity?: EquipmentCapacityConfig;
}): AllocationPlanResult {
  const capacity = params.equipmentCapacity || DEFAULT_EQUIPMENT_CAPACITY;
  const presentStates = params.participants.filter((p) => p.hadir);
  const presentCount = presentStates.length;
  const totalCount = params.participants.length;
  const isMergedSingleSK = presentCount <= 4;

  const { quantities, day1Bag2Total, day2DrinksTotal, tierLabel } = computeAutoScaledQuantities(
    presentCount,
    {
      full18Day1Bag2: params.full18Day1Bag2,
      manualOverrides: params.manualOverrides,
    }
  );

  const results: ParticipantAllocationResult[] = presentStates.map((p) => ({
    kru_id: p.kru_id,
    nama_kru: p.nama_kru,
    kode_outlet: p.kode_outlet,
    sk: p.sk,
    effectiveSK: isMergedSingleSK ? 'SK I' : p.sk,
    day1Bag1: [],
    day1Bag2: [],
    day2AllCrew: [],
    day2Main: [],
    day2Drinks: [],
    activeMinutesDay1: 0,
    activeMinutesDay2: 0,
    blenderUsesDay2: 0,
    balancerNotes: [],
  }));

  const sk1Group = isMergedSingleSK ? results : results.filter((p) => p.sk === 'SK I');
  const sk2Group = isMergedSingleSK ? [] : results.filter((p) => p.sk === 'SK II');
  const sk1Count = sk1Group.length;
  const sk2Count = sk2Group.length;
  const ratioLabel = isMergedSingleSK
    ? `1 SK Merge (${presentCount})`
    : `SK I : SK II (${sk1Count}:${sk2Count})`;

  // 1. Day I Bag. I
  if (isMergedSingleSK) {
    assignDay1Bag1ForGroup(sk1Group, 'SK I', true);
  } else {
    assignDay1Bag1ForGroup(sk1Group, 'SK I', false);
    assignDay1Bag1ForGroup(sk2Group, 'SK II', false);
  }

  // 2. Day I Bag. II — Sesi terpisah: WAJIB semua orang dapat, dibagi adil (selisih maks 1), dan 1 orang TIDAK BOLEH dapat produk yang sama
  if (results.length > 0) {
    const wokHolderSK1 =
      sk1Group.find((p) => p.day1Bag1.some((t) => t.productId === 'nasi_putih_d1')) || sk1Group[0];
    const wokHolderSK2 =
      sk2Group.find((p) => p.day1Bag1.some((t) => t.productId === 'teh_racikan_d1')) ||
      sk2Group[0] ||
      wokHolderSK1;

    const torchSpecialistSK1 =
      sk1Group.find((p) => p.day1Bag1.some((t) => t.productId === 'ayam_krispi_d1')) ||
      sk1Group[sk1Group.length - 1];
    const torchSpecialistSK2 =
      sk2Group.find((p) => p.day1Bag1.some((t) => t.productId === 'ayam_krispi_d1')) ||
      sk2Group[sk2Group.length - 1] ||
      torchSpecialistSK1;

    const totalBag2Items = DAY1_BAG2_IDS.reduce((s, id) => s + (quantities[id] || 0), 0);
    const maxBag2PerPerson = Math.max(1, Math.ceil(totalBag2Items / results.length));

    const hasBag2Product = (p: ParticipantAllocationResult, productId: string) =>
      p.day1Bag2.some((t) => t.productId === productId);

    const sumBag2ActiveMin = (p: ParticipantAllocationResult) =>
      p.day1Bag2.reduce((s, t) => s + t.activeMin, 0);

    const pickFairBag2Target = (
      productId: string,
      preferredIds: string[],
      preferNote?: string
    ): ParticipantAllocationResult => {
      // 1. Utamakan peserta yang BELUM memegang produk ini (anti-duplikat per orang)
      const noDupPool = results.filter((p) => !hasBag2Product(p, productId));
      const basePool = noDupPool.length > 0 ? noDupPool : results;

      // 2. Jaga keadilan jumlah tugas Bag. II per orang (selisih maksimal 1)
      const minCount = Math.min(...basePool.map((p) => p.day1Bag2.length));
      const underCap = basePool.filter((p) => p.day1Bag2.length < maxBag2PerPerson);
      const fairPool = underCap.length > 0 ? underCap : basePool;

      // 3. Jika spesialis alat masih di bawah batas adil, utamakan spesialis
      if (preferredIds.length > 0) {
        const prefEligible = fairPool.filter(
          (p) => preferredIds.includes(p.kru_id) && p.day1Bag2.length <= minCount + 1
        );
        if (prefEligible.length > 0) {
          const picked = [...prefEligible].sort((a, b) => {
            const cntDiff = a.day1Bag2.length - b.day1Bag2.length;
            if (cntDiff !== 0) return cntDiff;
            const b2Diff = sumBag2ActiveMin(a) - sumBag2ActiveMin(b);
            if (b2Diff !== 0) return b2Diff;
            return sumActiveMinutesDay1(a) - sumActiveMinutesDay1(b);
          })[0];
          if (preferNote && !picked.balancerNotes.includes(preferNote)) {
            picked.balancerNotes.push(preferNote);
          }
          return picked;
        }
      }

      // 4. Pilih peserta dengan jumlah item Bag. II paling sedikit -> beban menit Bag. II terendah -> total Day I terendah
      return [...fairPool].sort((a, b) => {
        const cntDiff = a.day1Bag2.length - b.day1Bag2.length;
        if (cntDiff !== 0) return cntDiff;
        const b2Diff = sumBag2ActiveMin(a) - sumBag2ActiveMin(b);
        if (b2Diff !== 0) return b2Diff;
        return sumActiveMinutesDay1(a) - sumActiveMinutesDay1(b);
      })[0];
    };

    const assignBag2Unit = (productId: string, preferredIds: string[] = [], note?: string) => {
      const target = pickFairBag2Target(productId, preferredIds, note);
      const existing = target.day1Bag2.find((t) => t.productId === productId);
      if (existing) {
        existing.qty += 1;
        existing.activeMin = Math.round((existing.activeMin + PRODUCT_BY_ID[productId].activeMin) * 10) / 10;
      } else {
        target.day1Bag2.push(makeAssignedItem(productId, 1));
      }
    };

    // Assign Wok items (tetap anti-duplikat & adil jumlah Bag. II)
    const nasgorUnits: string[] = [];
    for (let i = 0; i < (quantities['nasgor_ori'] || 0); i++) nasgorUnits.push('nasgor_ori');
    for (let i = 0; i < (quantities['nasgor_geprek'] || 0); i++) nasgorUnits.push('nasgor_geprek');
    nasgorUnits.forEach((id, idx) => {
      const preferred = idx % 2 === 0 ? [wokHolderSK1.kru_id, wokHolderSK2.kru_id] : [wokHolderSK2.kru_id, wokHolderSK1.kru_id];
      assignBag2Unit(id, preferred, 'Zona Wok (Nasi Goreng)');
    });

    // Assign Torch items (spesialis diprioritaskan selama tidak dobel & masih adil)
    const torchUnits: string[] = [];
    ['mentai_krispi', 'geprek_mentai', 'geprek_mozarella'].forEach((id) => {
      for (let i = 0; i < (quantities[id] || 0); i++) torchUnits.push(id);
    });
    torchUnits.forEach((id, idx) => {
      const preferred =
        idx % 2 === 0
          ? [torchSpecialistSK1.kru_id, torchSpecialistSK2.kru_id]
          : [torchSpecialistSK2.kru_id, torchSpecialistSK1.kru_id];
      assignBag2Unit(id, preferred, 'Spesialis Torch');
    });

    // Remaining Bag. II items sorted heaviest-first -> strictly unique per person & fair count
    const handledBag2 = new Set([
      'nasgor_ori', 'nasgor_geprek', 'mentai_krispi', 'geprek_mentai', 'geprek_mozarella',
    ]);
    const remainingBag2Units: string[] = [];
    DAY1_BAG2_IDS.forEach((id) => {
      if (handledBag2.has(id)) return;
      for (let i = 0; i < (quantities[id] || 0); i++) remainingBag2Units.push(id);
    });
    remainingBag2Units.sort((a, b) => PRODUCT_BY_ID[b].activeMin - PRODUCT_BY_ID[a].activeMin);

    remainingBag2Units.forEach((id) => {
      assignBag2Unit(id);
    });
  }

  // 3. Day II All Crew (1:1 Jamur Enoki FIRST + Kentang)
  results.forEach((p) => {
    p.day2AllCrew.push(makeAssignedItem('jamur_enoki', 1));
    p.day2AllCrew.push(makeAssignedItem('kentang_goreng', 1));
  });

  // 4. Day II Produk Utama
  if (isMergedSingleSK) {
    assignDay2MainForGroup(sk1Group, 'SK I', true);
  } else {
    assignDay2MainForGroup(sk1Group, 'SK I', false);
    assignDay2MainForGroup(sk2Group, 'SK II', false);
  }

  // 5. Day II Minuman — Non-Blender Priority, Coklat Pairing, Anti-Duplikat & Pembagian Adil
  if (results.length > 0) {
    const hasHeavyKnife = (p: ParticipantAllocationResult) =>
      p.day2Main.some((t) => t.productId === 'sambal_matah_d2');
    const hasDaunJeruk = (p: ParticipantAllocationResult) =>
      p.day2Main.some((t) => t.productId === 'sambal_daun_jeruk_d2');
    const hasDrinkProduct = (p: ParticipantAllocationResult, productId: string) =>
      p.day2Drinks.some((d) => d.productId === productId);

    // Step A: Pair MS Coklat + Susu Coklat on same participants (efficiency 50 ml warm water)
    const msCoklatQty = quantities['ms_coklat'] || 0;
    const susuCoklatQty = quantities['susu_coklat'] || 0;
    const msVanillaQty = quantities['ms_vanilla'] || 0;
    const msStrawberryQty = quantities['ms_strawberry'] || 0;
    const orangeQty = quantities['orange_ice'] || 0;

    const totalMilkshakes = msCoklatQty + msVanillaQty + msStrawberryQty;
    const maxBlenderPerPerson = totalMilkshakes <= results.length ? 1 : 99;

    const addDrink = (p: ParticipantAllocationResult, id: string, note?: string) => {
      const existing = p.day2Drinks.find((d) => d.productId === id);
      if (existing) {
        existing.qty += 1;
        existing.activeMin = Math.round((existing.activeMin + PRODUCT_BY_ID[id].activeMin) * 10) / 10;
      } else {
        p.day2Drinks.push(makeAssignedItem(id, 1));
      }
      if (PRODUCT_BY_ID[id].flavorWave) {
        p.blenderUsesDay2 += 1;
      }
      if (note && !p.balancerNotes.includes(note)) {
        p.balancerNotes.push(note);
      }
    };

    const pickBlenderHolder = (productId: string): ParticipantAllocationResult => {
      const noDup = results.filter((p) => !hasDrinkProduct(p, productId));
      const dupSafe = noDup.length > 0 ? noDup : results;
      const eligible = dupSafe.filter((p) => p.blenderUsesDay2 < maxBlenderPerPerson);
      const pool = eligible.length > 0 ? eligible : dupSafe;
      return [...pool].sort((a, b) => {
        // Strictly prioritize NOT Sambal Matah first, then NOT Daun Jeruk, then fewest blender uses, then fewest drinks, then lowest Day 2 load
        const pDiff =
          (hasHeavyKnife(a) ? 2 : hasDaunJeruk(a) ? 1 : 0) -
          (hasHeavyKnife(b) ? 2 : hasDaunJeruk(b) ? 1 : 0);
        if (pDiff !== 0) return pDiff;
        const bDiff = a.blenderUsesDay2 - b.blenderUsesDay2;
        if (bDiff !== 0) return bDiff;
        const dDiff = a.day2Drinks.length - b.day2Drinks.length;
        if (dDiff !== 0) return dDiff;
        return sumActiveMinutesDay2(a) - sumActiveMinutesDay2(b);
      })[0];
    };

    let remSusuCoklat = susuCoklatQty;
    for (let i = 0; i < msCoklatQty; i++) {
      const target = pickBlenderHolder('ms_coklat');
      addDrink(target, 'ms_coklat');
      if (remSusuCoklat > 0 && !hasDrinkProduct(target, 'susu_coklat')) {
        addDrink(target, 'susu_coklat', 'Efisiensi bubuk coklat (50 ml air hangat)');
        remSusuCoklat -= 1;
      }
    }

    for (let i = 0; i < msVanillaQty; i++) {
      addDrink(pickBlenderHolder('ms_vanilla'), 'ms_vanilla');
    }
    for (let i = 0; i < msStrawberryQty; i++) {
      addDrink(pickBlenderHolder('ms_strawberry'), 'ms_strawberry');
    }

    // Step B: Remaining Susu Coklat & Orange (Non-blender) -> anti-duplicate & fair count
    const pickNonBlenderHolder = (productId: string): ParticipantAllocationResult => {
      const noDup = results.filter((p) => !hasDrinkProduct(p, productId));
      const pool = noDup.length > 0 ? noDup : results;
      return [...pool].sort((a, b) => {
        // Prioritize participants without blender use first, especially Sambal Matah holders
        const aNoBlendHeavy = a.blenderUsesDay2 === 0 && (hasHeavyKnife(a) || hasDaunJeruk(a)) ? 0 : a.blenderUsesDay2 === 0 ? 1 : 2;
        const bNoBlendHeavy = b.blenderUsesDay2 === 0 && (hasHeavyKnife(b) || hasDaunJeruk(b)) ? 0 : b.blenderUsesDay2 === 0 ? 1 : 2;
        if (aNoBlendHeavy !== bNoBlendHeavy) return aNoBlendHeavy - bNoBlendHeavy;
        const dDiff = a.day2Drinks.length - b.day2Drinks.length;
        if (dDiff !== 0) return dDiff;
        return sumActiveMinutesDay2(a) - sumActiveMinutesDay2(b);
      })[0];
    };

    for (let i = 0; i < remSusuCoklat; i++) {
      const target = pickNonBlenderHolder('susu_coklat');
      addDrink(target, 'susu_coklat', hasHeavyKnife(target) ? 'Bebas blender (fokus iris Matah)' : undefined);
    }
    for (let i = 0; i < orangeQty; i++) {
      const target = pickNonBlenderHolder('orange_ice');
      addDrink(target, 'orange_ice', hasHeavyKnife(target) ? 'Bebas blender (fokus iris Matah)' : undefined);
    }
  }

  // Finalize active minute totals
  results.forEach((p) => {
    p.activeMinutesDay1 = sumActiveMinutesDay1(p);
    p.activeMinutesDay2 = sumActiveMinutesDay2(p);
  });

  // 6. Blender Wave Queue (3 waves, 2 rinses total)
  const buildWave = (
    wave: 1 | 2 | 3,
    flavor: 'Vanilla' | 'Strawberry' | 'Coklat',
    rizeAfterLabel: string | null
  ): BlenderWaveEntry => {
    const productId = flavor === 'Vanilla' ? 'ms_vanilla' : flavor === 'Strawberry' ? 'ms_strawberry' : 'ms_coklat';
    const assignments: { nama_kru: string; sk: StationSK; qty: number }[] = [];
    results.forEach((p) => {
      const match = p.day2Drinks.find((d) => d.productId === productId);
      if (match) {
        assignments.push({ nama_kru: p.nama_kru, sk: p.effectiveSK, qty: match.qty });
      }
    });
    return { wave, flavor, rizeAfterLabel, assignments };
  };

  const blenderWaves: BlenderWaveEntry[] = [
    buildWave(1, 'Vanilla', 'Bilas 1×'),
    buildWave(2, 'Strawberry', 'Bilas 1×'),
    buildWave(3, 'Coklat', null),
  ];

  // 7. Equipment Timelines
  const enokiBatches = Math.max(1, Math.ceil(presentCount / Math.max(1, capacity.deep_fryer * 3)));
  const fryerTimelineDay1: EquipmentTimelineStep[] = [
    {
      order: 1,
      title: 'Ayam Krispi (Semua SK)',
      tempOrZone: 'Deep Fryer 160°C',
      duration: '12 mnt',
      detail: 'Setelan awal kompor 175°C, minyak masuk 160°C, double dusting tanpa diremas.',
      isCritical: true,
    },
    {
      order: 2,
      title: 'Ayam Utuh',
      tempOrZone: 'Deep Fryer 150°C',
      duration: '12 mnt',
      detail: 'Turunkan suhu ke 150°C. Mekarkan pakai 2 jepitan, balik tiap 3 mnt.',
    },
    {
      order: 3,
      title: 'Terong Krispi',
      tempOrZone: 'Deep Fryer 150°C',
      duration: '5 mnt',
      detail: 'Pastikan sudah marinasi minimal 10 mnt sebelum digoreng.',
    },
  ];

  const fryerTimelineDay2: EquipmentTimelineStep[] = [
    {
      order: 1,
      title: `Jamur Enoki All Crew (${presentCount} porsi · ${enokiBatches} kloter)`,
      tempOrZone: 'Deep Fryer 150°C',
      duration: '3 mnt / kloter',
      detail: 'WAJIB PERTAMA di Day II! Maks 2–3 orang/fryer per kloter agar minyak tetap jernih.',
      isCritical: true,
    },
    {
      order: 2,
      title: 'Kulit Krispi',
      tempOrZone: 'Deep Fryer 150°C',
      duration: '12 mnt',
      detail: 'Masukkan selembar demi selembar supaya tidak menggumpal.',
    },
    {
      order: 3,
      title: 'Ayam Krispi',
      tempOrZone: 'Deep Fryer 160°C',
      duration: '12 mnt',
      detail: 'Naikkan suhu minyak ke 160°C setelah kloter 150°C selesai.',
    },
  ];

  const stoveAndSinkDay1: EquipmentTimelineStep[] = [
    {
      order: 1,
      title: 'Rice Cooker Gas Miyako',
      tempOrZone: `${capacity.rice_cooker_gas} unit mandiri`,
      duration: '37–40 mnt',
      detail: 'Nasi Putih tidak memakai tungku kompor; diamkan tanak 15 mnt setelah jegleg.',
    },
    {
      order: 2,
      title: `Kompor (${capacity.kompor_dua_tungku * 2} tungku aktif)`,
      tempOrZone: 'Wajan 500 ml + Panci',
      duration: 'Paralel',
      detail: 'Jalur Spinach di wajan 500 ml (90 dtk/batch). Teh, Sup, Sambal, Scramble & Indomie berbagi tungku.',
    },
    {
      order: 3,
      title: `Wastafel (${capacity.wastafel} kotak)`,
      tempOrZone: '2 Bahan · 2 Alat Kotor',
      duration: 'Konstan',
      detail: 'Pisahkan cuci bahan segar dari cobek/grill pan (grill pan cuci busa kasar tiap 3× pakai).',
    },
  ];

  const stoveAndSinkDay2: EquipmentTimelineStep[] = [
    {
      order: 1,
      title: 'Rice Cooker Gas Miyako',
      tempOrZone: `${capacity.rice_cooker_gas} unit mandiri`,
      duration: '37–40 mnt',
      detail: 'Nasi Putih berjalan mandiri; tidak berebut tungku kompor.',
    },
    {
      order: 2,
      title: `Kompor (${capacity.kompor_dua_tungku * 2} tungku aktif)`,
      tempOrZone: 'Wajan 500 ml + Rebus Teh',
      duration: 'Paralel',
      detail: 'Kentang Goreng beku di wajan 500 ml minyak api sedang (5 mnt) — BUKAN deep fryer.',
    },
    {
      order: 3,
      title: `Blender Bersama (${capacity.blender} unit)`,
      tempOrZone: '3 Gelombang Rasa',
      duration: '2× Bilas total',
      detail: 'Vanilla → bilas → Strawberry → bilas → Coklat. Orange & Susu Coklat bebas blender.',
    },
  ];

  const killSwitchesDay1 = [
    'Spinach (Bayam Krispi) WAJIB di wajan kompor 500 ml (90 dtk/batch) — BUKAN deep fryer.',
    'Sambal Bawang WAJIB uleg manual cobek batu — DILARANG blender/chopper.',
    'Mentai Krispi & Geprek Mentai angkat WAJIB pakai 2 solet.',
    'Hot Nashville WAJIB alas 1 lembar plastik khusus Nashville.',
    'Krisbar WAJIB 2× celup & 2× bakar di grill pan 180°C (cuci busa kasar tiap 3× pakai).',
    'Geprek Keju Parut diparut langsung di atas piring/box (DILARANG di cobek).',
  ];

  const killSwitchesDay2 = [
    'Jamur Enoki Krispi WAJIB dikerjakan PALING PERTAMA di Day II (150°C · 3 mnt).',
    'Kentang Goreng DILARANG thawing! Goreng beku di wajan 500 ml (5 mnt) — BUKAN deep fryer.',
    'Kulit Krispi masukkan selembar demi selembar agar tidak menggumpal.',
    'Sambal Matah WAJIB iris tipis 1mm; siram 75 ml minyak baru panas.',
    'Sambal Daun Jeruk buang tulang tengah daun, chopper mode PULSE 3–4×.',
    'Susu Coklat & Milkshake: larutkan 30g powder dengan 50 ml air hangat dulu.',
  ];

  // Validate forbidden pairs on 4+ person SKs
  const forbiddenWarnings: string[] = [];
  if (!isMergedSingleSK) {
    results.forEach((p) => {
      const ids = new Set(p.day1Bag1.map((t) => t.productId));
      const teamSize = p.effectiveSK === 'SK I' ? sk1Count : sk2Count;
      if (teamSize >= 4) {
        if (ids.has('sup_sayur_d1') && ids.has('terong_krispi_d1')) {
          forbiddenWarnings.push(`${p.nama_kru}: Sup + Terong`);
        }
        if (ids.has('sambal_bawang_d1') && ids.has('spinach_d1')) {
          forbiddenWarnings.push(`${p.nama_kru}: Sambal Bawang + Spinach`);
        }
        if (ids.has('indomie_d1') && ids.has('scramble_egg_d1')) {
          forbiddenWarnings.push(`${p.nama_kru}: Indomie + Scramble`);
        }
      }
    });
  }

  return {
    presentCount,
    totalCount,
    isMergedSingleSK,
    sk1Count,
    sk2Count,
    ratioLabel,
    quantities,
    day1Bag2Total,
    day2DrinksTotal,
    autoScaleTierLabel: tierLabel,
    participants: results,
    blenderWaves,
    fryerTimelineDay1,
    fryerTimelineDay2,
    stoveAndSinkDay1,
    stoveAndSinkDay2,
    killSwitchesDay1,
    killSwitchesDay2,
    forbiddenWarnings,
  };
}

export function buildAllocationSnapshot(params: {
  dayActive: AllocatorDay;
  full18Day1Bag2: boolean;
  manualOverrides: Record<string, number>;
  equipmentCapacity: EquipmentCapacityConfig;
  allStates: AllocatorParticipantState[];
  plan: AllocationPlanResult;
}): OnboardingTaskAllocationSnapshot {
  const byId = new Map(params.plan.participants.map((p) => [p.kru_id, p]));
  return {
    updated_at: new Date().toISOString(),
    day_active: params.dayActive,
    is_merged_single_sk: params.plan.isMergedSingleSK,
    present_count: params.plan.presentCount,
    total_count: params.plan.totalCount,
    ratio_label: params.plan.ratioLabel,
    full_18_day1_bag2: params.full18Day1Bag2,
    manual_overrides: params.manualOverrides,
    equipment_capacity: params.equipmentCapacity,
    participants: params.allStates.map((s) => {
      const alloc = byId.get(s.kru_id);
      return {
        kru_id: s.kru_id,
        nama_kru: s.nama_kru,
        jenis_kelamin: s.jenis_kelamin,
        tipe_peserta: s.status_kru === 'lama' ? 'Retraining Karyawan Lama' : 'Karyawan Baru (1-45 Hari)',
        kode_outlet: s.kode_outlet,
        hadir: s.hadir,
        sk: s.sk,
        active_minutes_day1: alloc?.activeMinutesDay1 || 0,
        active_minutes_day2: alloc?.activeMinutesDay2 || 0,
        day1_tasks: alloc
          ? [...alloc.day1Bag1, ...alloc.day1Bag2].map((t) => (t.qty > 1 ? `${t.name} ×${t.qty}` : t.name))
          : [],
        day2_tasks: alloc
          ? [...alloc.day2AllCrew, ...alloc.day2Main, ...alloc.day2Drinks].map((t) =>
              t.qty > 1 ? `${t.name} ×${t.qty}` : t.name
            )
          : [],
        balancer_note: alloc?.balancerNotes.join(' · '),
      };
    }),
  };
}

/**
 * Generates clean WhatsApp-ready distribution summary text.
 */
export function formatAllocationForWhatsApp(params: {
  batchName: string;
  batchNumber?: string;
  day: AllocatorDay;
  plan: AllocationPlanResult;
}): string {
  const { batchName, batchNumber, day, plan } = params;
  const header = [
    `*PEMBAGIAN TUGAS PRAKTIK ONBOARDING — ${day.toUpperCase()}*`,
    batchNumber ? `Batch: ${batchNumber} · ${batchName}` : `Batch: ${batchName}`,
    `Hadir: ${plan.presentCount}/${plan.totalCount} orang · Formasi: ${plan.ratioLabel}`,
    day === 'Day I'
      ? `Total Bag. II: ${plan.day1Bag2Total} porsi (${plan.autoScaleTierLabel})`
      : `All Crew: Enoki ${plan.presentCount} + Kentang ${plan.presentCount} · Minuman: ${plan.day2DrinksTotal} gelas`,
    '',
  ];

  const renderGroup = (label: string, group: ParticipantAllocationResult[]) => {
    if (group.length === 0) return [];
    const lines = [`*${label}*`];
    group.forEach((p, idx) => {
      if (day === 'Day I') {
        const b1 = p.day1Bag1.map((t) => t.shortName).join(', ');
        const b2 = p.day1Bag2.map((t) => (t.qty > 1 ? `${t.shortName} ×${t.qty}` : t.shortName)).join(', ');
        lines.push(`${idx + 1}. *${p.nama_kru}* (${p.kode_outlet}) — ${p.activeMinutesDay1} mnt`);
        lines.push(`   Bag I: ${b1 || '-'}`);
        if (b2) lines.push(`   Bag II: ${b2}`);
      } else {
        const mn = p.day2Main.map((t) => t.shortName).join(', ');
        const dr = p.day2Drinks.map((t) => (t.qty > 1 ? `${t.shortName} ×${t.qty}` : t.shortName)).join(', ');
        lines.push(`${idx + 1}. *${p.nama_kru}* (${p.kode_outlet}) — ${p.activeMinutesDay2} mnt`);
        lines.push(`   Utama: Enoki + Kentang${mn ? ` + ${mn}` : ''}`);
        if (dr) lines.push(`   Minuman: ${dr}`);
      }
    });
    lines.push('');
    return lines;
  };

  const sk1 = plan.isMergedSingleSK
    ? plan.participants
    : plan.participants.filter((p) => p.sk === 'SK I');
  const sk2 = plan.isMergedSingleSK
    ? []
    : plan.participants.filter((p) => p.sk === 'SK II');

  const body = [
    ...renderGroup(plan.isMergedSingleSK ? 'SK I (MERGE — 1 SK AKTIF)' : 'STATION KERJA I (SK I)', sk1),
    ...renderGroup('STATION KERJA II (SK II)', sk2),
  ];

  if (day === 'Day II') {
    body.push('*ANTRIAN 1 BLENDER (2× BILAS)*');
    plan.blenderWaves.forEach((w) => {
      const names =
        w.assignments.length > 0
          ? w.assignments.map((a) => `${a.nama_kru} (${a.qty}×)`).join(', ')
          : '—';
      body.push(`• Gel ${w.wave} (${w.flavor}): ${names}${w.rizeAfterLabel ? ` → ${w.rizeAfterLabel}` : ''}`);
    });
    body.push('');
  }

  const ks = day === 'Day I' ? plan.killSwitchesDay1 : plan.killSwitchesDay2;
  body.push('*KILL-SWITCH SOP (HC-SOP-11-PKP)*');
  ks.slice(0, 4).forEach((k) => body.push(`- ${k}`));

  return [...header, ...body].join('\n');
}

/**
 * Exact 1-to-1 mapping from Smart Task Allocator product IDs to official
 * `HARA_ONBOARDING_PRODUCTS_MASTER` product names used in Penilaian Praktik.
 */
export const ALLOCATOR_TO_SOP_PRODUCT_NAME: Record<string, string> = {
  // Day I Bag. I
  nasi_putih_d1: 'Nasi 4 Cup',
  teh_racikan_d1: 'Teh (10lt)',
  sup_sayur_d1: 'Sup Sayur',
  sambal_bawang_d1: 'Sambal Bawang',
  ayam_krispi_d1: 'Goreng Ayam',
  ayam_utuh_d1: 'Goreng Ayam Utuh',
  terong_krispi_d1: 'Goreng Terong',
  spinach_d1: 'Spinach',
  scramble_egg_d1: 'Scrembel',
  indomie_d1: 'Indomie Geprek',
  // Day I Bag. II
  geprek_ori: 'Geprek Ori',
  hot_nashville: 'Nashville',
  krisbar_ori: 'Krisbar Ori',
  krisbar_geprek: 'Krisbar Geprek',
  geprek_keju_parut: 'Geprek Keju Parut',
  geprek_mozarella: 'Geprek Moza',
  mentai_krispi: 'Krispi Mentai',
  geprek_mentai: 'Geprek Mentai',
  ayoli_krispi: 'Krispi Ayoli',
  geprek_ayoli: 'Geprek Ayoli',
  nasgor_ori: 'Nasi Goreng Telur',
  nasgor_geprek: 'Nasgor Geprek',
  // Day II All Crew
  jamur_enoki: 'Goreng Jamur',
  kentang_goreng: 'Kentang',
  // Day II Utama
  nasi_putih_d2: 'Nasi 4 Cup (Day 2)',
  teh_racikan_d2: 'Teh (8lt)',
  ayam_krispi_d2: 'Menggoreng Ayam',
  kulit_krispi_d2: 'Goreng Kulit',
  sambal_matah_d2: 'Sambal Matah',
  sambal_daun_jeruk_d2: 'Sambal Daun Jeruk',
  // Day II Minuman
  ms_vanilla: 'Milkshake',
  ms_strawberry: 'Milkshake',
  ms_coklat: 'Milkshake',
  susu_coklat: 'Sucok',
  orange_ice: 'Orange 1 Porsi',
};

const REVERSE_SOP_NAME_TO_LABEL: Record<string, string> = Object.entries(
  ALLOCATOR_TO_SOP_PRODUCT_NAME
).reduce<Record<string, string>>((acc, [allocId, sopName]) => {
  if (!acc[sopName]) {
    acc[sopName] = PRODUCT_BY_ID[allocId]?.name || sopName;
  }
  return acc;
}, {});

export function resolveSopProductName(allocatorProductId: string): string | null {
  return ALLOCATOR_TO_SOP_PRODUCT_NAME[allocatorProductId] || null;
}

export function resolveSopProductNameFromLabel(taskLabel: string): string | null {
  const clean = (taskLabel || '').replace(/\s*[×x]\d+$/i, '').trim().toLowerCase();
  if (!clean) return null;
  for (const prod of SOP_ALLOCATOR_PRODUCTS) {
    if (
      prod.name.toLowerCase() === clean ||
      prod.shortName.toLowerCase() === clean
    ) {
      return ALLOCATOR_TO_SOP_PRODUCT_NAME[prod.id] || null;
    }
  }
  // Already an official SOP product name
  if (REVERSE_SOP_NAME_TO_LABEL[taskLabel.trim()]) {
    return taskLabel.trim();
  }
  return null;
}

const SOP_NAME_TO_ALLOCATOR_ID: Record<string, string> = {
  // Day I Bag. I
  'nasi 4 cup': 'nasi_putih_d1',
  'nasi putih': 'nasi_putih_d1',
  'teh (4lt)': 'teh_racikan_d1',
  'teh racikan': 'teh_racikan_d1',
  'sop sayur': 'sup_sayur_d1',
  'sup sayur': 'sup_sayur_d1',
  'sambal bawang': 'sambal_bawang_d1',
  'goreng ayam': 'ayam_krispi_d1',
  'ayam krispi': 'ayam_krispi_d1',
  'goreng ayam utuh': 'ayam_utuh_d1',
  'ayam utuh': 'ayam_utuh_d1',
  'goreng terong': 'terong_krispi_d1',
  'terong krispi': 'terong_krispi_d1',
  'spinach': 'spinach_d1',
  'scrembel': 'scramble_egg_d1',
  'scramble egg': 'scramble_egg_d1',
  'indomie geprek': 'indomie_d1',
  'indomie': 'indomie_d1',
  // Day I Bag. II
  'geprek ori': 'geprek_ori',
  'nashville': 'hot_nashville',
  'hot nashville': 'hot_nashville',
  'krisbar ori': 'krisbar_ori',
  'krisbar geprek': 'krisbar_geprek',
  'geprek keju parut': 'geprek_keju_parut',
  'geprek moza': 'geprek_mozarella',
  'geprek mozarella': 'geprek_mozarella',
  'krispi mentai': 'mentai_krispi',
  'geprek mentai': 'geprek_mentai',
  'krispi ayoli': 'ayoli_krispi',
  'geprek ayoli': 'geprek_ayoli',
  'nasi goreng telur': 'nasgor_ori',
  'nasgor ori': 'nasgor_ori',
  'nasgor geprek': 'nasgor_geprek',
  // Day II All Crew
  'goreng jamur': 'jamur_enoki',
  'jamur enoki': 'jamur_enoki',
  'jamur enoki krispi': 'jamur_enoki',
  'enoki': 'jamur_enoki',
  'kentang': 'kentang_goreng',
  'kentang goreng': 'kentang_goreng',
  // Day II Utama
  'nasi 4 cup (day 2)': 'nasi_putih_d2',
  'teh (8lt)': 'teh_racikan_d2',
  'menggoreng ayam': 'ayam_krispi_d2',
  'goreng kulit': 'kulit_krispi_d2',
  'kulit krispi': 'kulit_krispi_d2',
  'sambal matah': 'sambal_matah_d2',
  'sambal daun jeruk': 'sambal_daun_jeruk_d2',
  // Day II Minuman
  'ms vanilla': 'ms_vanilla',
  'milkshake vanilla': 'ms_vanilla',
  'ms strawberry': 'ms_strawberry',
  'milkshake strawberry': 'ms_strawberry',
  'ms coklat': 'ms_coklat',
  'milkshake coklat': 'ms_coklat',
  'sucok': 'susu_coklat',
  'susu coklat': 'susu_coklat',
  'orange 1 porsi': 'orange_ice',
  'orange ice': 'orange_ice',
  'orange': 'orange_ice',
};

export function resolveAllocatorProductIdFromLabel(
  taskLabel: string,
  day: AllocatorDay,
  balancerNote?: string
): { productId: string; qty: number } | null {
  const raw = (taskLabel || '').trim();
  if (!raw) return null;
  const qtyMatch = raw.match(/[×x]\s*(\d+)\s*$/i);
  const qty = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10) || 1) : 1;
  const clean = raw.replace(/\s*[×x]\s*\d+\s*$/i, '').trim().toLowerCase();

  // Generic "Milkshake" uses balancerNote flavor hint (MC/MS/MV)
  if (clean === 'milkshake') {
    const note = (balancerNote || '').toLowerCase();
    if (note.includes('(mc)') || note.includes('milkshake coklat')) {
      return { productId: 'ms_coklat', qty };
    }
    if (note.includes('(ms)') || note.includes('milkshake strawberry')) {
      return { productId: 'ms_strawberry', qty };
    }
    return { productId: 'ms_vanilla', qty };
  }

  // Day-aware disambiguation for generic names that exist on both days
  if (day === 'Day II') {
    if (clean === 'nasi putih' || clean === 'nasi' || clean === 'nasi 4 cup') {
      return { productId: 'nasi_putih_d2', qty };
    }
    if (clean === 'teh racikan' || clean === 'teh') {
      return { productId: 'teh_racikan_d2', qty };
    }
    if (clean === 'ayam krispi' || clean === 'ayam' || clean === 'goreng ayam') {
      return { productId: 'ayam_krispi_d2', qty };
    }
    if (clean === 'kulit') {
      return { productId: 'kulit_krispi_d2', qty };
    }
  }

  const mapped = SOP_NAME_TO_ALLOCATOR_ID[clean];
  if (mapped && PRODUCT_BY_ID[mapped]) {
    return { productId: mapped, qty };
  }

  const prodMatch = SOP_ALLOCATOR_PRODUCTS.find(
    (p) =>
      p.day === day &&
      (p.name.toLowerCase() === clean || p.shortName.toLowerCase() === clean)
  );
  if (prodMatch) {
    return { productId: prodMatch.id, qty };
  }

  return null;
}

/**
 * Checks whether a saved snapshot contains explicit task labels for the given day.
 */
export function snapshotHasExplicitTasksForDay(
  snapshot: OnboardingTaskAllocationSnapshot | null | undefined,
  day: AllocatorDay
): boolean {
  if (!snapshot || !Array.isArray(snapshot.participants) || snapshot.participants.length === 0) {
    return false;
  }
  return snapshot.participants.some((p) =>
    p.hadir &&
    Array.isArray(day === 'Day I' ? p.day1_tasks : p.day2_tasks) &&
    (day === 'Day I' ? p.day1_tasks : p.day2_tasks).length > 0
  );
}

/**
 * Overlays saved snapshot tasks (e.g. handwritten Day II assignments) verbatim onto an AllocationPlanResult
 * so the SmartTaskAllocator UI displays the exact assigned tasks per crew member instead of re-randomizing them.
 */
export function applySnapshotTasksToPlan(
  basePlan: AllocationPlanResult,
  snapshot: OnboardingTaskAllocationSnapshot | null | undefined,
  day: AllocatorDay
): AllocationPlanResult {
  if (!snapshotHasExplicitTasksForDay(snapshot, day) || !snapshot) {
    return basePlan;
  }

  const byId = new Map(snapshot.participants.map((p) => [p.kru_id, p]));
  const byNormName = new Map(
    snapshot.participants.map((p) => [(p.nama_kru || '').trim().toLowerCase(), p])
  );

  let appliedCount = 0;
  const participants = basePlan.participants.map((p) => {
    const entry =
      byId.get(p.kru_id) || byNormName.get((p.nama_kru || '').trim().toLowerCase());
    if (!entry) return p;

    const labels = day === 'Day I' ? entry.day1_tasks : entry.day2_tasks;
    if (!Array.isArray(labels) || labels.length === 0) return p;

    appliedCount += 1;
    const next: ParticipantAllocationResult = {
      ...p,
      day1Bag1: day === 'Day I' ? [] : p.day1Bag1,
      day1Bag2: day === 'Day I' ? [] : p.day1Bag2,
      day2AllCrew: day === 'Day II' ? [] : p.day2AllCrew,
      day2Main: day === 'Day II' ? [] : p.day2Main,
      day2Drinks: day === 'Day II' ? [] : p.day2Drinks,
      blenderUsesDay2: day === 'Day II' ? 0 : p.blenderUsesDay2,
      balancerNotes: entry.balancer_note ? [entry.balancer_note] : p.balancerNotes,
    };

    labels.forEach((lbl) => {
      const resolved = resolveAllocatorProductIdFromLabel(lbl, day, entry.balancer_note);
      if (!resolved) return;
      const item = makeAssignedItem(resolved.productId, resolved.qty);
      const meta = PRODUCT_BY_ID[resolved.productId];
      if (!meta) return;

      if (day === 'Day I') {
        if (meta.section === 'Day I Bag. I') next.day1Bag1.push(item);
        else next.day1Bag2.push(item);
      } else {
        if (meta.section === 'Day II All Crew') next.day2AllCrew.push(item);
        else if (meta.section === 'Day II Utama') next.day2Main.push(item);
        else if (meta.section === 'Day II Minuman') {
          next.day2Drinks.push(item);
          if (meta.flavorWave) next.blenderUsesDay2 += resolved.qty;
        }
      }
    });

    if (day === 'Day I') {
      next.activeMinutesDay1 = sumActiveMinutesDay1(next);
    } else {
      next.activeMinutesDay2 = sumActiveMinutesDay2(next);
    }
    return next;
  });

  if (appliedCount === 0) return basePlan;

  const quantities = { ...basePlan.quantities };
  if (day === 'Day II') {
    const countedIds = [
      'jamur_enoki',
      'kentang_goreng',
      'nasi_putih_d2',
      'teh_racikan_d2',
      'ayam_krispi_d2',
      'kulit_krispi_d2',
      'sambal_matah_d2',
      'sambal_daun_jeruk_d2',
      ...DAY2_DRINK_IDS,
    ];
    countedIds.forEach((id) => {
      quantities[id] = 0;
    });
    participants.forEach((p) => {
      [...p.day2AllCrew, ...p.day2Main, ...p.day2Drinks].forEach((t) => {
        quantities[t.productId] = (quantities[t.productId] || 0) + t.qty;
      });
    });
  } else {
    const countedIds = [...DAY1_BAG2_IDS];
    countedIds.forEach((id) => {
      quantities[id] = 0;
    });
    participants.forEach((p) => {
      p.day1Bag2.forEach((t) => {
        quantities[t.productId] = (quantities[t.productId] || 0) + t.qty;
      });
    });
  }

  const day2DrinksTotal = DAY2_DRINK_IDS.reduce((s, id) => s + (quantities[id] || 0), 0);
  const day1Bag2Total = DAY1_BAG2_IDS.reduce((s, id) => s + (quantities[id] || 0), 0);

  const buildWave = (
    wave: 1 | 2 | 3,
    flavor: 'Vanilla' | 'Strawberry' | 'Coklat',
    rizeAfterLabel: string | null
  ): BlenderWaveEntry => {
    const productId =
      flavor === 'Vanilla' ? 'ms_vanilla' : flavor === 'Strawberry' ? 'ms_strawberry' : 'ms_coklat';
    const assignments: { nama_kru: string; sk: StationSK; qty: number }[] = [];
    participants.forEach((p) => {
      const match = p.day2Drinks.find((d) => d.productId === productId);
      if (match) {
        assignments.push({ nama_kru: p.nama_kru, sk: p.effectiveSK, qty: match.qty });
      }
    });
    return { wave, flavor, rizeAfterLabel, assignments };
  };

  const blenderWaves: BlenderWaveEntry[] =
    day === 'Day II'
      ? [
          buildWave(1, 'Vanilla', 'Bilas 1×'),
          buildWave(2, 'Strawberry', 'Bilas 1×'),
          buildWave(3, 'Coklat', null),
        ]
      : basePlan.blenderWaves;

  return {
    ...basePlan,
    participants,
    quantities,
    day1Bag2Total,
    day2DrinksTotal,
    blenderWaves,
  };
}

export function buildSopQueueForParticipant(
  participant: ParticipantAllocationResult,
  day: AllocatorDay
): string[] {
  const rawItems =
    day === 'Day I'
      ? [...participant.day1Bag1, ...participant.day1Bag2]
      : [...participant.day2AllCrew, ...participant.day2Main, ...participant.day2Drinks];

  const seen = new Set<string>();
  const queue: string[] = [];
  rawItems.forEach((item) => {
    const sopName = resolveSopProductName(item.productId);
    if (sopName && !seen.has(sopName)) {
      seen.add(sopName);
      queue.push(sopName);
    }
  });
  return queue;
}

/**
 * Given a saved OnboardingBatch snapshot, return the SK label and deduplicated
 * official SOP product queue for a specific crew member and day.
 */
export function resolveSnapshotTasksForCrew(
  batch: OnboardingBatch | undefined | null,
  kruId: string,
  namaKru: string
): { skLabel: string; day: AllocatorDay; day1Queue: string[]; day2Queue: string[] } | null {
  const snap = batch?.task_allocation_snapshot;
  if (!snap || !Array.isArray(snap.participants)) return null;
  const normName = (namaKru || '').trim().toLowerCase();
  const entry = snap.participants.find(
    (p) =>
      (kruId && p.kru_id === kruId) ||
      (normName && (p.nama_kru || '').trim().toLowerCase() === normName)
  );
  if (!entry || !entry.hadir) return null;

  const toQueue = (labels: string[]) => {
    const seen = new Set<string>();
    const out: string[] = [];
    (labels || []).forEach((lbl) => {
      const mapped = resolveSopProductNameFromLabel(lbl);
      if (mapped && !seen.has(mapped)) {
        seen.add(mapped);
        out.push(mapped);
      }
    });
    return out;
  };

  return {
    skLabel: snap.is_merged_single_sk ? '1 SK' : entry.sk,
    day: snap.day_active || 'Day I',
    day1Queue: toQueue(entry.day1_tasks || []),
    day2Queue: toQueue(entry.day2_tasks || []),
  };
}

export interface PracticeLaunchIntent {
  key: string;
  batchId: string;
  kruId: string;
  namaKru: string;
  kodeOutlet: string;
  day: 'Day 1' | 'Day 2';
  station: 'Station 1' | 'Station 2';
  productName: string;
  productQueue: string[];
  skLabel: string;
}

