import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Search } from 'lucide-react';
import { Outlet } from '../../types';
import { OutletUnifiedStat } from '../analytics/ModernDashboardCharts';
import { inferAreaFromAddress, resolveOutletGeo } from '../../lib/outletCoordinates';

export type MapHealthStatus = 'sehat' | 'perlu_coaching' | 'kritis' | 'belum';

export interface MappedOutletNode {
  outlet: Outlet;
  code: string;
  name: string;
  area: string;
  address: string;
  pic: string;
  phone: string;
  lat: number | null;
  lng: number | null;
  status: MapHealthStatus;
  statusLabel: string;
  stat: OutletUnifiedStat | null;
  openTna: number;
  ojtCount: number;
  koActive: boolean;
}

interface OutletHealthMapCardProps {
  outlets: Outlet[];
  outletUnifiedStats: OutletUnifiedStat[];
  openTnaByOutlet: Record<string, number>;
  ojtCountByOutlet: Record<string, number>;
  selectedOutletCode: string;
  onInspectOutlet: (node: MappedOutletNode) => void;
}

const STATUS_COLORS: Record<MapHealthStatus, string> = {
  sehat: '#047857',
  perlu_coaching: '#b45309',
  kritis: '#dc2626',
  belum: '#6b7280',
};

const FILTER_OPTIONS: { id: 'all' | MapHealthStatus; label: string; dot: string }[] = [
  { id: 'all', label: 'Semua', dot: 'bg-[#7a2426]' },
  { id: 'sehat', label: 'Sehat', dot: 'bg-[#047857]' },
  { id: 'perlu_coaching', label: 'Perlu Coaching', dot: 'bg-[#b45309]' },
  { id: 'kritis', label: 'Prioritas Audit', dot: 'bg-[#dc2626]' },
];

export const OutletHealthMapCard: React.FC<OutletHealthMapCardProps> = ({
  outlets,
  outletUnifiedStats,
  openTnaByOutlet,
  ojtCountByOutlet,
  selectedOutletCode,
  onInspectOutlet,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | MapHealthStatus>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [focusedCode, setFocusedCode] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const statByCode = useMemo(() => {
    const m = new Map<string, OutletUnifiedStat>();
    outletUnifiedStats.forEach((s) => m.set(s.kode.toUpperCase(), s));
    return m;
  }, [outletUnifiedStats]);

  const nodes = useMemo<MappedOutletNode[]>(() => {
    return outlets.map((o) => {
      const geo = resolveOutletGeo(o);
      const code = (o.kode_outlet || geo?.code || '').trim();
      const upper = code.toUpperCase();
      const stat = statByCode.get(upper) || null;
      const openTna = openTnaByOutlet[upper] || 0;
      const ojtCount = ojtCountByOutlet[upper] || 0;
      const pic = (o.kepala_outlet || '').trim();
      const isPilotKO = upper === 'HC-PRB01';

      let status: MapHealthStatus = 'belum';
      let statusLabel = 'Belum Dinilai';

      if (stat && stat.totalSesi > 0) {
        if (stat.compositeAvg >= 85) {
          status = 'sehat';
          statusLabel = isPilotKO ? 'Sehat · KO Aktif' : 'Sehat';
        } else if (stat.compositeAvg >= 70) {
          status = 'perlu_coaching';
          statusLabel = 'Perlu Coaching';
        } else {
          status = 'kritis';
          statusLabel = 'Prioritas Audit';
        }
      } else if (!pic || openTna >= 3) {
        status = 'kritis';
        statusLabel = !pic ? 'Belum Ada PIC' : 'Prioritas Audit';
      }

      return {
        outlet: o,
        code,
        name: o.nama_outlet || geo?.name || code,
        area: geo?.area || inferAreaFromAddress(o.alamat),
        address: o.alamat || geo?.address || 'Alamat belum dilengkapi di master sistem',
        pic,
        phone: (o.kontak_wa || '').trim(),
        lat: geo?.lat ?? null,
        lng: geo?.lng ?? null,
        status,
        statusLabel,
        stat,
        openTna,
        ojtCount,
        koActive: isPilotKO,
      };
    });
  }, [outlets, statByCode, openTnaByOutlet, ojtCountByOutlet]);

  const areas = useMemo<string[]>(() => {
    return Array.from(new Set<string>(nodes.map((n) => n.area))).sort((a, b) => a.localeCompare(b, 'id'));
  }, [nodes]);

  const filteredNodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nodes.filter((n) => {
      if (selectedOutletCode !== 'ALL' && n.code.toUpperCase() !== selectedOutletCode.toUpperCase()) {
        return false;
      }
      if (statusFilter !== 'all' && n.status !== statusFilter) return false;
      if (areaFilter !== 'all' && n.area !== areaFilter) return false;
      if (q) {
        const hay = `${n.name} ${n.code} ${n.area} ${n.pic} ${n.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [nodes, selectedOutletCode, statusFilter, areaFilter, search]);

  // Helper to ensure a Leaflet map still has an active DOM pane before calling view/layout APIs
  const isMapAlive = (map: L.Map | null): map is L.Map => {
    if (!map) return false;
    const container = map.getContainer?.();
    const mapPane = (map as any)._mapPane;
    return Boolean(container && container.isConnected && mapPane);
  };

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;
    const map = L.map(container, {
      center: [-7.72, 110.36],
      zoom: 10,
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    });
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 16,
      }
    ).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = window.setTimeout(() => {
      if (mapRef.current === map && isMapAlive(map)) {
        map.invalidateSize({ animate: false });
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      mapRef.current = null;
      layerGroupRef.current = null;
      try {
        map.stop();
        map.off();
        map.remove();
      } catch {
        // Ignore teardown errors if DOM node was already detached
      }
    };
  }, []);

  // Re-draw markers whenever filteredNodes change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !isMapAlive(map)) return;

    group.clearLayers();
    const bounds: [number, number][] = [];

    filteredNodes.forEach((n) => {
      if (n.lat === null || n.lng === null) return;
      const isFocused = focusedCode === n.code;
      const marker = L.circleMarker([n.lat, n.lng], {
        radius: n.koActive ? 9 : isFocused ? 9 : 7,
        fillColor: STATUS_COLORS[n.status],
        color: n.koActive ? '#c29238' : isFocused ? '#7a2426' : '#ffffff',
        weight: n.koActive || isFocused ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.92,
      });

      const scoreText = n.stat && n.stat.totalSesi > 0 ? ` · Skor ${n.stat.compositeAvg}` : '';
      marker.bindTooltip(`${n.code} · ${n.name} (${n.area}) — ${n.statusLabel}${scoreText}`, {
        direction: 'top',
        offset: [0, -6],
        className: 'hara-map-tip',
      });

      marker.on('click', () => {
        setFocusedCode(n.code);
        onInspectOutlet(n);
      });

      marker.addTo(group);
      bounds.push([n.lat, n.lng]);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 13, { animate: false });
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 12, animate: false });
    }

    const timer = window.setTimeout(() => {
      if (mapRef.current === map && isMapAlive(map)) {
        map.invalidateSize({ animate: false });
      }
    }, 120);

    return () => {
      window.clearTimeout(timer);
    };
  }, [filteredNodes, focusedCode, onInspectOutlet]);

  const handleRowClick = (node: MappedOutletNode) => {
    setFocusedCode(node.code);
    const map = mapRef.current;
    if (map && isMapAlive(map) && node.lat !== null && node.lng !== null) {
      map.setView([node.lat, node.lng], Math.max(map.getZoom(), 12), { animate: false });
    }
    onInspectOutlet(node);
  };

  const handleReset = () => {
    setStatusFilter('all');
    setAreaFilter('all');
    setSearch('');
    setFocusedCode(null);
  };

  const mappableCount = filteredNodes.filter((n) => n.lat !== null && n.lng !== null).length;

  return (
    <section className="hara-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[#837971]">
            Jangkauan &amp; Kesehatan Jaringan
          </div>
          <h2 className="text-lg font-bold text-[#1f1a17] mt-0.5">
            Peta Kesehatan {outlets.length} Outlet (Kode HC-xxx)
          </h2>
          <p className="text-xs text-[#5c534c] mt-0.5">
            Pin berbingkai emas menandakan cabang pilot KO aktif (<code className="font-mono-num text-[#7a2426]">HC-PRB01</code> Prambanan). Klik pin atau daftar untuk detail &amp; kontak PIC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.id;
            const count =
              opt.id === 'all' ? nodes.length : nodes.filter((n) => n.status === opt.id).length;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#7a2426]/9 text-[#7a2426] font-semibold border-[#7a2426]/25'
                    : 'bg-[#faf6f1] text-[#5c534c] font-medium border-black/8 hover:border-[#7a2426]/25 hover:text-[#1f1a17]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${active ? 'bg-[#7a2426]' : opt.dot}`} />
                <span>
                  {opt.label} ({count})
                </span>
              </button>
            );
          })}

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            aria-label="Filter Area Outlet"
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white border border-black/10 text-[#1f1a17] focus:border-[#7a2426]/55 outline-none cursor-pointer"
          >
            <option value="all">Semua Area ({areas.length})</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white text-[#5c534c] border border-black/10 hover:bg-[#f4eee6] hover:text-[#1f1a17] cursor-pointer transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 relative">
          <div
            ref={mapContainerRef}
            className="w-full h-[390px] rounded-2xl border border-black/10 bg-[#f4efe8] z-[1] overflow-hidden"
          />
          {mappableCount < filteredNodes.length && (
            <div className="mt-1.5 text-[11px] text-black/50">
              {mappableCount} dari {filteredNodes.length} outlet terpetakan koordinat geografis.
            </div>
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col bg-[#faf6f1] rounded-2xl border border-black/8 overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-black/8 bg-white space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#7a2426]">Daftar Outlet (HC-xxx)</span>
              <span className="font-mono-num text-[11px] font-bold text-black/55">
                {filteredNodes.length} / {nodes.length}
              </span>
            </div>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, HC-xxx, atau PIC..."
                className="w-full rounded-xl bg-[#faf6f1] border border-black/10 pl-8 pr-3 py-1.5 text-xs focus:border-[#7a2426]/55 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-black/6 overflow-y-auto max-h-[305px] flex-1">
            {filteredNodes.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-black/45">
                Tidak ada outlet yang cocok dengan filter saat ini.
              </div>
            ) : (
              filteredNodes.map((n) => (
                <button
                  key={n.code || n.name}
                  type="button"
                  onClick={() => handleRowClick(n)}
                  className={`w-full text-left px-3.5 py-2.5 hover:bg-[#faf6f1] transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                    focusedCode === n.code ? 'bg-[#faf6f1]' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#1f1a17] truncate">
                      {n.name}{' '}
                      <span className="font-mono-num font-semibold text-[#7a2426]/75">{n.code}</span>
                    </div>
                    <div className="text-[11px] text-black/55 truncate">
                      {n.area} · {n.pic || 'PIC belum diisi'}
                      {n.stat && n.stat.totalSesi > 0 ? ` · Skor ${n.stat.compositeAvg}` : ''}
                    </div>
                  </div>
                  <span
                    className="shrink-0 mt-1.5 w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[n.status] }}
                    title={n.statusLabel}
                  />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
