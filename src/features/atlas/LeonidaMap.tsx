import L from 'leaflet';
import {Crosshair, Maximize2, Minimize2, Minus, Plus} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import Supercluster from 'supercluster';
import type {Secret} from '@/src/types';
import {createCategoryPinHtml, createClusterHtml} from './mapIcons';

export const MAP_SIZE = 16384;
const MAX_NATIVE_ZOOM = 6;
const SCALE_FACTOR = 2 ** MAX_NATIVE_ZOOM; // 64

// Seamless ocean fallback tile (zero network calls)
const OCEAN_COLOR = '#569bb4';
const OCEAN_TILE_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${OCEAN_COLOR}"/></svg>`,
  );

export interface MapRegionLabel {
  key: string;
  title: string;
  x: number;
  y: number;
  minZoom: number;
  maxZoom: number;
  importance: string;
}

interface PinProperties {
  secretId: string;
  secret: Secret;
}

function pixelToLatLng(px: number, py: number): L.LatLngExpression {
  return [-py / SCALE_FACTOR, px / SCALE_FACTOR];
}

function pixelToSc(px: number, py: number): [number, number] {
  const scLng = (px / MAP_SIZE) * 10 - 5;
  const scLat = 5 - (py / MAP_SIZE) * 10;
  return [scLng, scLat];
}

function latLngToSc(lat: number, lng: number): [number, number] {
  const px = Math.max(0, Math.min(MAP_SIZE, lng * SCALE_FACTOR));
  const py = Math.max(0, Math.min(MAP_SIZE, -lat * SCALE_FACTOR));
  return pixelToSc(px, py);
}

function scToPixel(scLng: number, scLat: number): [number, number] {
  const px = ((scLng + 5) / 10) * MAP_SIZE;
  const py = ((5 - scLat) / 10) * MAP_SIZE;
  return [px, py];
}

interface LeonidaMapProps {
  secrets: Secret[];
  regions: MapRegionLabel[];
  foundMap: Record<string, boolean>;
  selectedSecretId: string | null;
  onSelectSecret: (secret: Secret) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function LeonidaMap({
  secrets,
  regions,
  foundMap,
  selectedSecretId,
  onSelectSecret,
  isFullscreen,
  onToggleFullscreen,
}: LeonidaMapProps) {
  const {t} = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterLayerRef = useRef<L.LayerGroup | null>(null);
  const labelLayerRef = useRef<L.LayerGroup | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const onSelectRef = useRef(onSelectSecret);
  useEffect(() => {
    onSelectRef.current = onSelectSecret;
  }, [onSelectSecret]);

  // Build supercluster spatial index whenever filtered secrets change
  const clusterIndex = useMemo(() => {
    const idx = new Supercluster<PinProperties>({
      radius: 52,
      minZoom: 4,
      maxZoom: 11,
    });
    const points: Array<GeoJSON.Feature<GeoJSON.Point, PinProperties>> = [];
    for (const s of secrets) {
      if (!s.coords) continue;
      const [scLng, scLat] = pixelToSc(s.coords.x, s.coords.y);
      points.push({
        type: 'Feature',
        properties: {secretId: s.id, secret: s},
        geometry: {type: 'Point', coordinates: [scLng, scLat]},
      });
    }
    idx.load(points);
    return idx;
  }, [secrets]);

  // Initialize Leaflet CRS.Simple map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const bounds = L.latLngBounds([-256, 0], [0, 256]);
    const map = L.map(el, {
      crs: L.CRS.Simple,
      minZoom: 0,
      maxZoom: 7,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      attributionControl: false,
      zoomControl: false,
      maxBounds: bounds.pad(0.18),
      maxBoundsViscosity: 0.85,
      preferCanvas: true,
    });

    L.tileLayer(`${import.meta.env.BASE_URL}map/tiles/{z}/{x}/{y}.webp`, {
      tileSize: 256,
      minZoom: 0,
      maxNativeZoom: MAX_NATIVE_ZOOM,
      maxZoom: 7,
      noWrap: true,
      bounds,
      errorTileUrl: OCEAN_TILE_DATA_URL,
    }).addTo(map);

    map.createPane('regionLabels');
    const labelPane = map.getPane('regionLabels');
    if (labelPane) {
      labelPane.style.zIndex = '350';
      labelPane.style.pointerEvents = 'none';
    }

    const labelLayer = L.layerGroup().addTo(map);
    const clusterLayer = L.layerGroup().addTo(map);

    map.setView([-128, 128], 1);

    mapRef.current = map;
    labelLayerRef.current = labelLayer;
    clusterLayerRef.current = clusterLayer;
    setMapReady(true);

    return () => {
      map.remove();
      mapRef.current = null;
      labelLayerRef.current = null;
      clusterLayerRef.current = null;
    };
  }, []);

  // Recalculate Leaflet size when fullscreen toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = window.setTimeout(() => map.invalidateSize(), 60);
    return () => window.clearTimeout(timer);
  }, [isFullscreen]);

  // Center on selected secret when activeSecretId changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedSecretId) return;
    const target = secrets.find((s) => s.id === selectedSecretId);
    if (!target?.coords) return;
    const targetZoom = Math.max(map.getZoom(), 5);
    map.setView(pixelToLatLng(target.coords.x, target.coords.y), targetZoom, {
      animate: true,
    });
  }, [selectedSecretId, secrets]);

  // Render clusters, pins, and regional labels on viewport change
  useEffect(() => {
    const map = mapRef.current;
    const clusterLayer = clusterLayerRef.current;
    const labelLayer = labelLayerRef.current;
    if (!map || !clusterLayer || !labelLayer || !mapReady) return;

    const renderViewport = () => {
      const zoom = map.getZoom();
      const b = map.getBounds().pad(0.2);
      const sw = b.getSouthWest();
      const ne = b.getNorthEast();
      const [wSc, sSc] = latLngToSc(sw.lat, sw.lng);
      const [eSc, nSc] = latLngToSc(ne.lat, ne.lng);

      const scZoom = Math.max(4, Math.min(12, Math.round(zoom) + 5));
      const clusters = clusterIndex.getClusters(
        [Math.min(wSc, eSc), Math.min(sSc, nSc), Math.max(wSc, eSc), Math.max(sSc, nSc)],
        scZoom,
      );

      clusterLayer.clearLayers();
      for (const feat of clusters) {
        const [scLng, scLat] = feat.geometry.coordinates;
        const [px, py] = scToPixel(scLng, scLat);
        const latLng = pixelToLatLng(px, py);
        const props = feat.properties as {
          cluster?: boolean;
          cluster_id?: number;
          point_count?: number;
          secretId?: string;
          secret?: Secret;
        };

        if (props.cluster && props.cluster_id !== undefined) {
          const count = props.point_count ?? 0;
          const marker = L.marker(latLng, {
            icon: L.divIcon({
              className: 'codex-cluster-icon',
              html: createClusterHtml(count),
              iconSize: [44, 44],
              iconAnchor: [22, 22],
            }),
          });
          marker.on('click', () => {
            const nextZoom = Math.min(
              7,
              Math.max(zoom + 1, clusterIndex.getClusterExpansionZoom(props.cluster_id!) - 5),
            );
            map.setView(latLng, nextZoom, {animate: true});
          });
          marker.addTo(clusterLayer);
        } else if (props.secret) {
          const s = props.secret;
          const found = Boolean(foundMap[s.id]);
          const selected = selectedSecretId === s.id;
          const marker = L.marker(latLng, {
            icon: L.divIcon({
              className: 'codex-pin-icon',
              html: createCategoryPinHtml(s.category, found, selected),
              iconSize: [30, 36],
              iconAnchor: [15, 34],
            }),
            zIndexOffset: selected ? 1000 : found ? -100 : 100,
          });
          marker.on('click', () => {
            onSelectRef.current(s);
          });
          marker.addTo(clusterLayer);
        }
      }

      // Regional labels
      labelLayer.clearLayers();
      for (const reg of regions) {
        if (zoom < reg.minZoom || zoom > reg.maxZoom) continue;
        const isMajor = reg.importance === 'major' || reg.importance === 'regional';
        const fontSize = reg.importance === 'major' ? '13px' : isMajor ? '11px' : '10px';
        const label = L.marker(pixelToLatLng(reg.x, reg.y), {
          pane: 'regionLabels',
          interactive: false,
          icon: L.divIcon({
            className: 'codex-region-label',
            html: `<div style="transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:${fontSize};letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.88);text-shadow:0 1px 4px rgba(0,0,0,0.9),0 0 8px rgba(0,0,0,0.7);">${reg.title}</div>`,
            iconSize: [0, 0],
          }),
        });
        label.addTo(labelLayer);
      }
    };

    renderViewport();
    map.on('moveend zoomend', renderViewport);
    return () => {
      map.off('moveend zoomend', renderViewport);
    };
  }, [clusterIndex, foundMap, selectedSecretId, regions, mapReady]);

  return (
    <div
      className="relative w-full h-full overflow-hidden rounded-2xl border border-white/10"
      style={{backgroundColor: OCEAN_COLOR}}
    >
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label={t('atlas.mapAria')}
      />

      {/* GTABase-inspired Right Zoom & View Controls */}
      <div className="absolute right-3 top-16 sm:top-4 z-[400] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label={t('atlas.zoomIn')}
          className="touch-target flex items-center justify-center rounded-xl bg-[#0B0614]/88 backdrop-blur-md border border-white/15 text-[#F7F3FF] shadow-lg hover:bg-[#1C1033]"
        >
          <Plus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label={t('atlas.zoomOut')}
          className="touch-target flex items-center justify-center rounded-xl bg-[#0B0614]/88 backdrop-blur-md border border-white/15 text-[#F7F3FF] shadow-lg hover:bg-[#1C1033]"
        >
          <Minus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? t('atlas.exitFullscreen') : t('atlas.fullscreen')}
          className="touch-target flex items-center justify-center rounded-xl bg-[#0B0614]/88 backdrop-blur-md border border-white/15 text-[#F7F3FF] shadow-lg hover:bg-[#1C1033]"
        >
          {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.setView([-128, 128], 1, {animate: true})}
          aria-label={t('atlas.resetView')}
          className="touch-target flex items-center justify-center rounded-xl bg-[#0B0614]/88 backdrop-blur-md border border-white/15 text-[#F7F3FF] shadow-lg hover:bg-[#1C1033]"
        >
          <Crosshair className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
