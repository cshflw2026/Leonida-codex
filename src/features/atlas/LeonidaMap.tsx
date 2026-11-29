import {forwardRef, useEffect, useImperativeHandle, useMemo, useRef} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Supercluster from 'supercluster';
import {CATEGORY_META, REGIONS, SECRETS} from '../../data/codexData';
import type {MapJumpTarget} from '../../store/useCodexStore';
import type {CustomPin, SecretStateRecord} from '../../types/codex';
import type {Secret} from '../../types/secret';
import {triggerHaptic} from '../../utils/haptics';

const MAP_SIZE = 16384;
const COORD_REF_ZOOM = 6;
const MAX_NATIVE_TILE_ZOOM = 5;
const MAX_MAP_ZOOM = 7;
const SCALE_AT_REF = 2 ** COORD_REF_ZOOM; // 64
const CRS_UNIT_MAX = MAP_SIZE / SCALE_AT_REF; // 256

const TRANSPARENT_TILE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function toLatLng(x: number, y: number): L.LatLngExpression {
  return [-y / SCALE_AT_REF, x / SCALE_AT_REF];
}

function toGeoLon(x: number): number {
  return (x / MAP_SIZE) * 360 - 180;
}

function toGeoLat(y: number): number {
  return 85 - (y / MAP_SIZE) * 170;
}

function fromGeoLon(lon: number): number {
  return ((lon + 180) / 360) * MAP_SIZE;
}

function fromGeoLat(lat: number): number {
  return ((85 - lat) / 170) * MAP_SIZE;
}

interface SecretPointProps {
  secretId: string;
  category: Secret['category'];
  nightOnly: boolean;
  unsolved: boolean;
  x: number;
  y: number;
}

export interface LeonidaMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
}

interface LeonidaMapProps {
  secrets: Secret[];
  progressMap: Map<string, SecretStateRecord>;
  customPins: CustomPin[];
  plannerRouteIds: string[];
  selectedSecretId: string | null;
  showRegionLabels: boolean;
  mapJumpTarget: MapJumpTarget | null;
  onSelectSecret: (id: string) => void;
  onSelectCustomPin: (id: string) => void;
  onRequestNewPin: (coords: {x: number; y: number}) => void;
}

const ALL_SECRETS_BY_ID = new Map<string, Secret>(SECRETS.map((s) => [s.id, s]));

export const LeonidaMap = forwardRef<LeonidaMapHandle, LeonidaMapProps>(function LeonidaMap(
  {
    secrets,
    progressMap,
    customPins,
    plannerRouteIds,
    selectedSecretId,
    showRegionLabels,
    mapJumpTarget,
    onSelectSecret,
    onSelectCustomPin,
    onRequestNewPin,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const labelsLayerRef = useRef<L.LayerGroup | null>(null);
  const customLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const onRequestNewPinRef = useRef(onRequestNewPin);
  useEffect(() => {
    onRequestNewPinRef.current = onRequestNewPin;
  }, [onRequestNewPin]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      triggerHaptic(8);
      mapRef.current?.zoomIn();
    },
    zoomOut: () => {
      triggerHaptic(8);
      mapRef.current?.zoomOut();
    },
    resetView: () => {
      triggerHaptic(10);
      mapRef.current?.flyTo([-128, 128], 2, {duration: 0.45});
    },
  }));

  const secretsById = useMemo(
    () => new Map(secrets.map((s) => [s.id, s])),
    [secrets],
  );

  const clusterIndex = useMemo(() => {
    const index = new Supercluster<SecretPointProps>({
      radius: 56,
      maxZoom: 5,
      minZoom: 0,
    });
    const points = secrets
      .filter((s) => s.coords !== null)
      .map((s) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [toGeoLon(s.coords!.x), toGeoLat(s.coords!.y)],
        },
        properties: {
          secretId: s.id,
          category: s.category,
          nightOnly: Boolean(s.timeWindow?.nightOnly),
          unsolved: s.status === 'unsolved',
          x: s.coords!.x,
          y: s.coords!.y,
        },
      }));
    index.load(points);
    return index;
  }, [secrets]);

  // Initialize Leaflet map once (no default white top-right zoom controls)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const bounds = L.latLngBounds([-CRS_UNIT_MAX, 0], [0, CRS_UNIT_MAX]);
    const map = L.map(el, {
      crs: L.CRS.Simple,
      minZoom: 0,
      maxZoom: MAX_MAP_ZOOM,
      zoomControl: false,
      attributionControl: false,
      maxBounds: bounds.pad(0.15),
      maxBoundsViscosity: 0.75,
      preferCanvas: true,
    });

    const base = import.meta.env.BASE_URL || '/';
    L.tileLayer(`${base}map/tiles/{z}/{x}/{y}.webp`, {
      minZoom: 0,
      maxZoom: MAX_MAP_ZOOM,
      maxNativeZoom: MAX_NATIVE_TILE_ZOOM,
      tileSize: 256,
      noWrap: true,
      bounds,
      errorTileUrl: TRANSPARENT_TILE,
    }).addTo(map);

    map.setView([-128, 128], 2);

    const routeLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);
    const customLayer = L.layerGroup().addTo(map);
    const labelsLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    routeLayerRef.current = routeLayer;
    markersLayerRef.current = markersLayer;
    customLayerRef.current = customLayer;
    labelsLayerRef.current = labelsLayer;

    // Right-click (desktop) or long-press (touch) to drop a custom pin
    const emitCoords = (latlng: L.LatLng) => {
      const px = Math.round(Math.max(0, Math.min(MAP_SIZE, latlng.lng * SCALE_AT_REF)));
      const py = Math.round(Math.max(0, Math.min(MAP_SIZE, -latlng.lat * SCALE_AT_REF)));
      triggerHaptic(20);
      onRequestNewPinRef.current({x: px, y: py});
    };

    map.on('contextmenu', (ev: L.LeafletMouseEvent) => {
      ev.originalEvent.preventDefault();
      emitCoords(ev.latlng);
    });

    let pressTimer: number | null = null;
    let startTouch: {x: number; y: number} | null = null;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      startTouch = {x: touch.clientX, y: touch.clientY};
      pressTimer = window.setTimeout(() => {
        if (!startTouch) return;
        const rect = el.getBoundingClientRect();
        const pt = L.point(touch.clientX - rect.left, touch.clientY - rect.top);
        const latlng = map.containerPointToLatLng(pt);
        emitCoords(latlng);
        pressTimer = null;
      }, 550);
    };

    const cancelTouch = (e: TouchEvent) => {
      if (pressTimer !== null) {
        if (e.type === 'touchmove' && startTouch && e.touches[0]) {
          const dx = Math.abs(e.touches[0].clientX - startTouch.x);
          const dy = Math.abs(e.touches[0].clientY - startTouch.y);
          if (dx < 10 && dy < 10) return;
        }
        window.clearTimeout(pressTimer);
        pressTimer = null;
      }
      if (e.type !== 'touchmove') startTouch = null;
    };

    el.addEventListener('touchstart', onTouchStart, {passive: true});
    el.addEventListener('touchmove', cancelTouch, {passive: true});
    el.addEventListener('touchend', cancelTouch, {passive: true});
    el.addEventListener('touchcancel', cancelTouch, {passive: true});

    return () => {
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', cancelTouch);
      el.removeEventListener('touchend', cancelTouch);
      el.removeEventListener('touchcancel', cancelTouch);
      map.remove();
      mapRef.current = null;
      routeLayerRef.current = null;
      markersLayerRef.current = null;
      customLayerRef.current = null;
      labelsLayerRef.current = null;
    };
  }, []);

  // Pan to selected secret
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedSecretId) return;
    const secret = secretsById.get(selectedSecretId) ?? ALL_SECRETS_BY_ID.get(selectedSecretId);
    if (!secret?.coords) return;
    const targetZoom = Math.max(map.getZoom(), 4);
    map.flyTo(toLatLng(secret.coords.x, secret.coords.y), targetZoom, {duration: 0.5});
  }, [selectedSecretId, secretsById]);

  // Quick region jump or reset view
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapJumpTarget) return;
    map.flyTo(toLatLng(mapJumpTarget.x, mapJumpTarget.y), mapJumpTarget.zoom, {
      duration: 0.5,
    });
  }, [mapJumpTarget]);

  // Render planner route polyline + numbered badges
  useEffect(() => {
    const routeLayer = routeLayerRef.current;
    if (!routeLayer) return;
    routeLayer.clearLayers();

    const routeSecrets = plannerRouteIds
      .map((id) => ALL_SECRETS_BY_ID.get(id))
      .filter((s): s is Secret => Boolean(s?.coords));

    if (routeSecrets.length === 0) return;

    const latLngs = routeSecrets.map((s) => toLatLng(s.coords!.x, s.coords!.y));
    if (latLngs.length >= 2) {
      L.polyline(latLngs, {
        color: '#FF2E88',
        weight: 4,
        opacity: 0.85,
        dashArray: '8 8',
      }).addTo(routeLayer);
    }

    routeSecrets.forEach((s, idx) => {
      const badge = L.divIcon({
        className: 'leonida-route-badge',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        html: `<div style="width:24px;height:24px;border-radius:9999px;background:linear-gradient(135deg,#FF2E88,#FF8A3D);border:2px solid #FFFFFF;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.65);">${
          idx + 1
        }</div>`,
      });
      const m = L.marker(toLatLng(s.coords!.x, s.coords!.y), {
        icon: badge,
        zIndexOffset: 700,
      });
      m.on('click', () => onSelectSecret(s.id));
      m.addTo(routeLayer);
    });
  }, [plannerRouteIds, onSelectSecret]);

  // Render custom user pins
  useEffect(() => {
    const customLayer = customLayerRef.current;
    if (!customLayer) return;
    customLayer.clearLayers();

    for (const pin of customPins) {
      const icon = L.divIcon({
        className: 'leonida-custom-pin-icon',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:24px;height:24px;border-radius:6px;transform:rotate(45deg);background:${pin.color};border:2.5px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;"><span style="transform:rotate(-45deg);color:#0B0614;font-weight:900;font-size:11px;">⚑</span></div>`,
      });
      const marker = L.marker(toLatLng(pin.x, pin.y), {icon, zIndexOffset: 600});
      marker.on('click', () => onSelectCustomPin(pin.id));
      marker.addTo(customLayer);
    }
  }, [customPins, onSelectCustomPin]);

  // Render clusters, pins, and region labels on viewport changes
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    const labelsLayer = labelsLayerRef.current;
    if (!map || !markersLayer || !labelsLayer) return;

    const renderViewport = () => {
      const zoom = Math.max(0, Math.min(MAX_MAP_ZOOM, Math.round(map.getZoom())));
      const b = map.getBounds();

      const minPxX = Math.max(0, b.getWest() * SCALE_AT_REF);
      const maxPxX = Math.min(MAP_SIZE, b.getEast() * SCALE_AT_REF);
      const minPxY = Math.max(0, -b.getNorth() * SCALE_AT_REF);
      const maxPxY = Math.min(MAP_SIZE, -b.getSouth() * SCALE_AT_REF);

      const west = Math.max(-180, toGeoLon(minPxX));
      const east = Math.min(180, toGeoLon(maxPxX));
      const north = Math.min(85, toGeoLat(minPxY));
      const south = Math.max(-85, toGeoLat(maxPxY));

      markersLayer.clearLayers();
      const clusters = clusterIndex.getClusters([west, south, east, north], zoom);

      for (const feature of clusters) {
        const props = feature.properties as
          | {cluster: true; cluster_id: number; point_count: number}
          | (SecretPointProps & {cluster?: false});

        if ('cluster' in props && props.cluster) {
          const [lon, lat] = feature.geometry.coordinates;
          const px = fromGeoLon(lon);
          const py = fromGeoLat(lat);
          const count = props.point_count;
          const size = count >= 100 ? 44 : count >= 20 ? 38 : 32;

          const icon = L.divIcon({
            className: 'leonida-cluster-icon',
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
            html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:rgba(20,11,36,0.92);border:2.5px solid #FF2E88;box-shadow:0 4px 14px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;color:#F7F3FF;font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:${count >= 100 ? 14 : 13}px;font-variant-numeric:tabular-nums;">${count}</div>`,
          });

          const marker = L.marker(toLatLng(px, py), {icon});
          marker.on('click', () => {
            const nextZoom = Math.min(
              MAX_MAP_ZOOM,
              clusterIndex.getClusterExpansionZoom(props.cluster_id),
            );
            map.flyTo(toLatLng(px, py), nextZoom, {duration: 0.45});
          });
          marker.addTo(markersLayer);
        } else {
          const leaf = props as SecretPointProps;
          const meta = CATEGORY_META[leaf.category];
          const isFound = progressMap.get(leaf.secretId)?.found ?? false;
          const isSelected = leaf.secretId === selectedSecretId;

          const borderColor = isSelected
            ? '#FFFFFF'
            : leaf.nightOnly && !isFound
              ? '#FFD166'
              : '#0B0614';

          const pulseClass =
            leaf.unsolved && !isFound ? 'leonida-pin-pulse' : '';

          const pinHtml = `<div class="${pulseClass}" style="width:28px;height:28px;border-radius:9999px 9999px 9999px 4px;transform:rotate(-45deg) scale(${
            isSelected ? 1.25 : 1
          });background:${isFound ? '#19D3C5' : meta.color};border:2.5px solid ${borderColor};box-shadow:0 3px 10px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;opacity:${
            isFound ? 0.65 : 1
          };"><span style="transform:rotate(45deg);color:#0B0614;font-weight:800;font-size:12px;line-height:1;">${
            isFound ? '✓' : meta.glyph
          }</span></div>`;

          const icon = L.divIcon({
            className: 'leonida-pin-icon',
            iconSize: [28, 28],
            iconAnchor: [14, 26],
            html: pinHtml,
          });

          const marker = L.marker(toLatLng(leaf.x, leaf.y), {
            icon,
            zIndexOffset: isSelected ? 500 : leaf.unsolved ? 200 : 0,
          });
          marker.on('click', () => {
            triggerHaptic(8);
            onSelectSecret(leaf.secretId);
          });
          marker.addTo(markersLayer);
        }
      }

      labelsLayer.clearLayers();
      if (showRegionLabels) {
        const labelZoom = Math.min(COORD_REF_ZOOM, zoom);
        for (const reg of REGIONS) {
          if (labelZoom < reg.minZoom || labelZoom > reg.maxZoom) continue;
          const fontSize =
            reg.importance === 'major' ? 14 : reg.importance === 'regional' ? 11 : 10;
          const opacity = reg.importance === 'major' ? 0.94 : 0.78;
          const labelIcon = L.divIcon({
            className: 'leonida-region-label',
            iconSize: [160, 22],
            iconAnchor: [80, 11],
            html: `<div style="text-align:center;font-family:'Barlow Condensed',sans-serif;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;font-size:${fontSize}px;color:rgba(247,243,255,${opacity});text-shadow:0 1px 4px rgba(11,6,20,0.95),0 0 8px rgba(11,6,20,0.85);white-space:nowrap;">${reg.title}</div>`,
          });
          L.marker(toLatLng(reg.x, reg.y), {icon: labelIcon, interactive: false}).addTo(
            labelsLayer,
          );
        }
      }
    };

    renderViewport();
    map.on('moveend zoomend', renderViewport);
    return () => {
      map.off('moveend zoomend', renderViewport);
    };
  }, [clusterIndex, progressMap, selectedSecretId, showRegionLabels, onSelectSecret]);

  return <div ref={containerRef} className="h-full w-full" />;
});
