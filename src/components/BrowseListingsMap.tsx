import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import { HouseRentalListing } from '../types';
import {
  clusterHouseListings,
  formatCompactRent,
  getListingsBounds,
  latLngToWorldPx,
  ListingCluster,
  resolveListingCoords,
} from '../utils/mapClustering';
import {
  MapPin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  Bed,
  Bath,
  Maximize2,
  ExternalLink,
  Send,
  Eye,
  Sparkles,
  ChevronRight,
  Compass,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BrowseListingsMapProps {
  listings: HouseRentalListing[];
  onSelectListing: (listing: HouseRentalListing) => void;
  onOpenInquiry: (listing: HouseRentalListing) => void;
  activeArea: string;
  onAreaQuickSelect?: (area: string) => void;
}

const DEFAULT_ZOOM = 12;

interface GoogleClusterMapInnerProps {
  clusters: ListingCluster[];
  center: { lat: number; lng: number };
  zoom: number;
  onZoomChange: (newZoom: number) => void;
  selectedClusterId: string | null;
  selectedSingleListing: HouseRentalListing | null;
  onSelectCluster: (cluster: ListingCluster) => void;
  onSelectSingle: (listing: HouseRentalListing | null) => void;
  onOpenListingModal: (listing: HouseRentalListing) => void;
  onOpenInquiry: (listing: HouseRentalListing) => void;
  focusRequest: { lat: number; lng: number; zoom: number; nonce: number } | null;
  bi: (bn: string, en: string) => string;
  formatNumber: (value: number | string) => string;
  formatCurrency: (value: number) => string;
  translateArea: (area: string) => string;
}

const GoogleClusterMapInner: React.FC<GoogleClusterMapInnerProps> = ({
  clusters,
  center,
  zoom,
  onZoomChange,
  selectedClusterId,
  selectedSingleListing,
  onSelectCluster,
  onSelectSingle,
  onOpenListingModal,
  onOpenInquiry,
  focusRequest,
  bi,
  formatNumber,
  formatCurrency,
  translateArea,
}) => {
  const mapInstance = useMap();

  useEffect(() => {
    if (!mapInstance || !focusRequest) return;
    mapInstance.panTo({ lat: focusRequest.lat, lng: focusRequest.lng });
    mapInstance.setZoom(focusRequest.zoom);
  }, [mapInstance, focusRequest]);

  const handleClusterMarkerClick = (cluster: ListingCluster) => {
    if (cluster.listings.length > 1) {
      onSelectSingle(null);
      onSelectCluster(cluster);
      if (mapInstance) {
        mapInstance.panTo({ lat: cluster.lat, lng: cluster.lng });
        mapInstance.setZoom(Math.min(Math.round(zoom) + 2, 16));
      }
    } else {
      const single = cluster.listings[0];
      onSelectCluster(cluster);
      onSelectSingle(single);
      if (mapInstance) {
        mapInstance.panTo({ lat: cluster.lat, lng: cluster.lng });
      }
    }
  };

  const singleCoords = selectedSingleListing
    ? resolveListingCoords(selectedSingleListing)
    : null;

  return (
    <GoogleMap
      style={{ width: '100%', height: '100%' }}
      defaultCenter={center}
      defaultZoom={zoom}
      gestureHandling="cooperative"
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      onZoomChanged={(ev) => {
        if (typeof ev.detail?.zoom === 'number') {
          onZoomChange(ev.detail.zoom);
        }
      }}
      onClick={() => onSelectSingle(null)}
    >
      {clusters.map((cluster) => {
        const isMulti = cluster.listings.length > 1;
        const isSelected = cluster.id === selectedClusterId;

        if (isMulti) {
          return (
            <AdvancedMarker
              key={cluster.id}
              position={{ lat: cluster.lat, lng: cluster.lng }}
              onClick={() => handleClusterMarkerClick(cluster)}
              title={`${translateArea(cluster.areaLabel)}: ${formatNumber(cluster.listings.length)} ${bi('টি বাসা', 'homes')}`}
              zIndex={isSelected ? 40 : 20}
            >
              <button
                type="button"
                className={`group relative flex flex-col items-center cursor-pointer transition-transform duration-150 ${
                  isSelected ? 'scale-110' : 'hover:scale-105'
                }`}
              >
                <span
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full shadow-lg border-2 text-xs font-extrabold transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white border-emerald-400'
                      : 'bg-emerald-600 text-white border-white group-hover:bg-emerald-700'
                  }`}
                >
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white text-emerald-700 font-black text-[11px]">
                    {formatNumber(cluster.listings.length)}
                  </span>
                  <span className="whitespace-nowrap">{translateArea(cluster.areaLabel)}</span>
                </span>
                <span className="mt-0.5 px-2 py-0.5 rounded-md bg-white/95 text-emerald-800 text-[10px] font-bold shadow-sm border border-emerald-100 whitespace-nowrap">
                  {formatCompactRent(cluster.minRent)}+
                </span>
              </button>
            </AdvancedMarker>
          );
        }

        const item = cluster.listings[0];
        const isSingleSelected = selectedSingleListing?.id === item.id;

        return (
          <AdvancedMarker
            key={item.id}
            position={{ lat: cluster.lat, lng: cluster.lng }}
            onClick={() => handleClusterMarkerClick(cluster)}
            title={`${item.title} (${formatCompactRent(item.rentAmount)})`}
            zIndex={isSingleSelected ? 50 : 10}
          >
            <div className="flex flex-col items-center cursor-pointer group">
              <div
                className={`mb-0.5 px-2 py-0.5 rounded-full text-[11px] font-extrabold shadow-md border transition-transform ${
                  isSingleSelected
                    ? 'bg-slate-900 text-white border-emerald-400 scale-110'
                    : 'bg-white text-emerald-800 border-emerald-300 group-hover:bg-emerald-600 group-hover:text-white'
                }`}
              >
                {formatCompactRent(item.rentAmount)}
              </div>
              <Pin
                background={isSingleSelected ? '#0f172a' : '#059669'}
                borderColor={isSingleSelected ? '#34d399' : '#047857'}
                glyphColor="#ffffff"
                scale={isSingleSelected ? 1.15 : 0.95}
              />
            </div>
          </AdvancedMarker>
        );
      })}

      {selectedSingleListing && singleCoords && (
        <InfoWindow
          position={singleCoords}
          onCloseClick={() => onSelectSingle(null)}
        >
          <div className="max-w-[230px] p-1 font-sans">
            <img
              src={selectedSingleListing.images[0]}
              alt={selectedSingleListing.title}
              className="w-full h-24 object-cover rounded-lg mb-2"
            />
            <p className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
              {selectedSingleListing.title}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {translateArea(selectedSingleListing.area)} • {formatNumber(selectedSingleListing.bedrooms)} {bi('বেড', 'Bed')}
            </p>
            <p className="text-sm font-extrabold text-emerald-700 mt-1">
              {formatCurrency(selectedSingleListing.rentAmount)}/{bi('মাস', 'mo')}
            </p>
            <div className="flex items-center space-x-1.5 mt-2">
              <button
                type="button"
                onClick={() => onOpenListingModal(selectedSingleListing)}
                className="flex-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
              >
                {bi('বিস্তারিত', 'Details')}
              </button>
              <button
                type="button"
                onClick={() => onOpenInquiry(selectedSingleListing)}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold cursor-pointer"
              >
                {bi('আবেদন', 'Apply')}
              </button>
            </div>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
};

// Subtle Dhaka landmarks for spatial orientation in interactive offline cluster mode
const REFERENCE_LANDMARKS = [
  { name: 'উত্তরা', lat: 23.8759, lng: 90.3795 },
  { name: 'মিরপুর-১০', lat: 23.8071, lng: 90.3686 },
  { name: 'গুলশান', lat: 23.7925, lng: 90.4078 },
  { name: 'বনানী', lat: 23.7937, lng: 90.4005 },
  { name: 'মোহাম্মদপুর', lat: 23.7662, lng: 90.3589 },
  { name: 'ধানমন্ডি', lat: 23.7461, lng: 90.3742 },
  { name: 'মতিঝিল', lat: 23.733, lng: 90.4172 },
];

export const BrowseListingsMap: React.FC<BrowseListingsMapProps> = ({
  listings,
  onSelectListing,
  onOpenInquiry,
  activeArea,
  onAreaQuickSelect,
}) => {
  const { bi, formatNumber, formatCurrency, translateArea } = useLanguage();
  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || '';
  const bounds = useMemo(() => getListingsBounds(listings), [listings]);

  const [zoom, setZoom] = useState<number>(DEFAULT_ZOOM);
  const [viewCenter, setViewCenter] = useState<{ lat: number; lng: number }>({
    lat: bounds.centerLat,
    lng: bounds.centerLng,
  });
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [selectedSingleListing, setSelectedSingleListing] =
    useState<HouseRentalListing | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  // Canvas dimensions and drag state for interactive key-free cluster explorer
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 640, height: 480 });
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    startLat: number;
    startLng: number;
    moved: boolean;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    startLat: bounds.centerLat,
    startLng: bounds.centerLng,
    moved: false,
  });

  useEffect(() => {
    const updateSize = () => {
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setCanvasSize({ width: rect.width, height: rect.height });
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Re-center when filtered listing set changes significantly
  useEffect(() => {
    setViewCenter({ lat: bounds.centerLat, lng: bounds.centerLng });
    setSelectedClusterId(null);
    setSelectedSingleListing(null);
  }, [bounds.centerLat, bounds.centerLng, activeArea]);

  const clusters = useMemo(
    () => clusterHouseListings(listings, zoom, 64),
    [listings, zoom]
  );

  // Also compute city-level summary clusters (at zoom 12) for quick area chips/overview
  const areaOverviewClusters = useMemo(
    () => clusterHouseListings(listings, 12, 64),
    [listings]
  );

  const selectedCluster = useMemo(() => {
    if (!selectedClusterId) return null;
    return clusters.find((c) => c.id === selectedClusterId) || null;
  }, [clusters, selectedClusterId]);

  const activeDetailListings: HouseRentalListing[] = useMemo(() => {
    if (selectedSingleListing) return [selectedSingleListing];
    if (selectedCluster) return selectedCluster.listings;
    return [];
  }, [selectedCluster, selectedSingleListing]);

  const triggerFocus = (lat: number, lng: number, targetZoom: number) => {
    setViewCenter({ lat, lng });
    setZoom(targetZoom);
    setFocusRequest({ lat, lng, zoom: targetZoom, nonce: Date.now() });
  };

  const handleZoomIn = () => {
    const next = Math.min(zoom + 1, 16);
    triggerFocus(viewCenter.lat, viewCenter.lng, next);
  };

  const handleZoomOut = () => {
    const next = Math.max(zoom - 1, 10);
    triggerFocus(viewCenter.lat, viewCenter.lng, next);
  };

  const handleResetView = () => {
    setSelectedClusterId(null);
    setSelectedSingleListing(null);
    triggerFocus(bounds.centerLat, bounds.centerLng, DEFAULT_ZOOM);
  };

  // Interactive pointer pan handlers (offline cluster map)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startLat: viewCenter.lat,
      startLng: viewCenter.lng,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragStateRef.current.moved = true;
    }
    const worldScale = 256 * Math.pow(2, zoom);
    const dLng = -(dx / worldScale) * 360;
    const latCos = Math.cos((dragStateRef.current.startLat * Math.PI) / 180);
    const dLat = (dy / worldScale) * 360 * latCos;
    setViewCenter({
      lat: Math.max(20.5, Math.min(26.5, dragStateRef.current.startLat + dLat)),
      lng: Math.max(88.0, Math.min(92.7, dragStateRef.current.startLng + dLng)),
    });
  };

  const handlePointerUp = () => {
    dragStateRef.current.dragging = false;
  };

  // Project lat/lng onto local SVG/HTML canvas coordinates
  const projectToCanvas = (lat: number, lng: number) => {
    const centerPx = latLngToWorldPx(viewCenter.lat, viewCenter.lng, zoom);
    const targetPx = latLngToWorldPx(lat, lng, zoom);
    return {
      x: canvasSize.width / 2 + (targetPx.x - centerPx.x),
      y: canvasSize.height / 2 + (targetPx.y - centerPx.y),
    };
  };

  const multiClusterCount = clusters.filter((c) => c.listings.length > 1).length;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Map Top Toolbar */}
      <div className="px-4 sm:px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start sm:items-center space-x-3">
          <div className="p-2.5 rounded-2xl bg-emerald-600 text-white shadow-xs shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {bi('জনপ্রিয় এলাকার ক্লাস্টার ম্যাপ ভিউ', 'Popular Area Cluster Map View')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {formatNumber(clusters.length)} {bi('টি ক্লাস্টার', 'clusters')} • {formatNumber(listings.length)} {bi('টি বাসা', 'homes')}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {multiClusterCount > 0
                ? bi(
                    'একই এলাকায় একাধিক বাসা থাকায় পিনগুলো ক্লাস্টারে সাজানো হয়েছে — জুম বা ক্লিক করে ভেতরের বাসা দেখুন',
                    'Multiple properties in an area are grouped into clusters — zoom or click to inspect homes inside'
                  )
                : bi(
                    'বর্তমান জুম লেভেলে প্রতিটি বাসা আলাদা পিন হিসেবে প্রদর্শিত হচ্ছে',
                    'At this zoom level each home is displayed as an individual pin'
                  )}
            </p>
          </div>
        </div>

        {/* Zoom & Reset Controls */}
        <div className="flex items-center flex-wrap gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              id="btn-map-zoom-out"
              onClick={handleZoomOut}
              disabled={zoom <= 10}
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              title={bi('জুম আউট (ক্লাস্টার একত্র করুন)', 'Zoom out (group clusters)')}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-bold text-slate-700 tabular-nums">
              {bi('জুম', 'Zoom')} {formatNumber(Math.round(zoom))}x
            </span>
            <button
              type="button"
              id="btn-map-zoom-in"
              onClick={handleZoomIn}
              disabled={zoom >= 16}
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              title={bi('জুম ইন (আলাদা পিন দেখুন)', 'Zoom in (separate pins)')}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            id="btn-map-reset"
            onClick={handleResetView}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{bi('রিসেট ভিউ', 'Reset View')}</span>
          </button>
        </div>
      </div>

      {/* Popular Cluster Quick-Jump Strip */}
      {areaOverviewClusters.length > 0 && (
        <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-bold text-slate-500 shrink-0 flex items-center space-x-1">
            <Compass className="w-3.5 h-3.5 text-emerald-600" />
            <span>{bi('জনপ্রিয় জোন:', 'Popular Zones:')}</span>
          </span>
          {onAreaQuickSelect && activeArea !== 'সব এলাকা' && (
            <button
              type="button"
              onClick={() => onAreaQuickSelect('সব এলাকা')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold shrink-0 cursor-pointer"
            >
              {bi('সব এলাকা দেখুন', 'Show All Areas')}
            </button>
          )}
          {areaOverviewClusters.map((zone) => (
            <button
              key={zone.id}
              type="button"
              onClick={() => {
                setSelectedClusterId(zone.id);
                setSelectedSingleListing(
                  zone.listings.length === 1 ? zone.listings[0] : null
                );
                triggerFocus(
                  zone.lat,
                  zone.lng,
                  zone.listings.length > 1 ? 13 : 15
                );
              }}
              className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                selectedClusterId === zone.id
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}
            >
              <span>{translateArea(zone.areaLabel)}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                  selectedClusterId === zone.id
                    ? 'bg-white text-emerald-700'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {formatNumber(zone.listings.length)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Split Workspace: Map Canvas + Cluster Listing Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Map Canvas (explicit height enforced) */}
        <div className="lg:col-span-7 xl:col-span-8 relative h-[420px] sm:h-[480px] lg:h-[540px] bg-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200">
          {listings.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50">
              <MapPin className="w-12 h-12 text-slate-300 mb-3" />
              <h3 className="text-base font-bold text-slate-800">
                {bi('ম্যাপে দেখানোর মতো বাসা পাওয়া যায়নি', 'No homes found to show on the map')}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {bi('ফিল্টার পরিবর্তন বা রিসেট করে আবার চেষ্টা করুন।', 'Try changing or resetting your filters.')}
              </p>
            </div>
          ) : apiKey ? (
            <APIProvider apiKey={apiKey}>
              <GoogleClusterMapInner
                clusters={clusters}
                center={viewCenter}
                zoom={zoom}
                onZoomChange={setZoom}
                selectedClusterId={selectedClusterId}
                selectedSingleListing={selectedSingleListing}
                onSelectCluster={(cluster) => setSelectedClusterId(cluster.id)}
                onSelectSingle={setSelectedSingleListing}
                onOpenListingModal={onSelectListing}
                onOpenInquiry={onOpenInquiry}
                focusRequest={focusRequest}
                bi={bi}
                formatNumber={formatNumber}
                formatCurrency={formatCurrency}
                translateArea={translateArea}
              />
            </APIProvider>
          ) : (
            /* Interactive Offline / Key-Free Clustered Spatial Map */
            <div
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="relative w-full h-full overflow-hidden select-none cursor-grab active:cursor-grabbing bg-gradient-to-br from-emerald-50/70 via-slate-50 to-teal-50/60"
            >
              {/* Subtle Cartographic Grid & Water/Road Context */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id="map-cluster-grid"
                    width="48"
                    height="48"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 48 0 L 0 0 0 48"
                      fill="none"
                      stroke="#cbd5e1"
                      strokeOpacity="0.45"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#map-cluster-grid)" />

                {/* Subtle urban ring roads / green zones centered relative to projection */}
                {(() => {
                  const mirpur = projectToCanvas(23.8071, 90.3686);
                  const dhanmondi = projectToCanvas(23.7461, 90.3742);
                  const gulshan = projectToCanvas(23.7925, 90.4078);
                  const uttara = projectToCanvas(23.8681, 90.3986);
                  const motijheel = projectToCanvas(23.733, 90.4172);
                  return (
                    <g>
                      {/* Major arterial corridor lines */}
                      <path
                        d={`M ${uttara.x} ${uttara.y} Q ${(uttara.x + gulshan.x) / 2 - 20} ${(uttara.y + gulshan.y) / 2} ${gulshan.x} ${gulshan.y} L ${motijheel.x} ${motijheel.y}`}
                        fill="none"
                        stroke="#94a3b8"
                        strokeOpacity="0.35"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M ${uttara.x - 30} ${uttara.y + 10} L ${mirpur.x} ${mirpur.y} L ${dhanmondi.x} ${dhanmondi.y} L ${motijheel.x} ${motijheel.y}`}
                        fill="none"
                        stroke="#94a3b8"
                        strokeOpacity="0.35"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M ${mirpur.x} ${mirpur.y} Q ${(mirpur.x + gulshan.x) / 2} ${(mirpur.y + gulshan.y) / 2 - 12} ${gulshan.x} ${gulshan.y}`}
                        fill="none"
                        stroke="#cbd5e1"
                        strokeOpacity="0.7"
                        strokeWidth="3.5"
                        strokeDasharray="6 6"
                      />
                      {/* Hatirjheel & Dhanmondi Lake decorative water silhouettes */}
                      <path
                        d={`M ${dhanmondi.x - 14} ${dhanmondi.y - 18} Q ${dhanmondi.x + 8} ${dhanmondi.y} ${dhanmondi.x - 4} ${dhanmondi.y + 22}`}
                        fill="none"
                        stroke="#38bdf8"
                        strokeOpacity="0.38"
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M ${gulshan.x - 45} ${gulshan.y + 42} Q ${gulshan.x - 15} ${gulshan.y + 52} ${gulshan.x + 28} ${gulshan.y + 46}`}
                        fill="none"
                        stroke="#38bdf8"
                        strokeOpacity="0.38"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })()}
              </svg>

              {/* Subtle Area Reference Labels */}
              {REFERENCE_LANDMARKS.map((lm) => {
                const pos = projectToCanvas(lm.lat, lm.lng);
                if (
                  pos.x < -60 ||
                  pos.x > canvasSize.width + 60 ||
                  pos.y < -30 ||
                  pos.y > canvasSize.height + 30
                ) {
                  return null;
                }
                return (
                  <div
                    key={lm.name}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y + 24}px`,
                    }}
                    className="absolute -translate-x-1/2 pointer-events-none text-[10px] font-semibold tracking-wide text-slate-400/90 uppercase whitespace-nowrap"
                  >
                    {translateArea(lm.name)}
                  </div>
                );
              })}

              {/* Cluster & Listing Markers */}
              {clusters.map((cluster) => {
                const pos = projectToCanvas(cluster.lat, cluster.lng);
                const isMulti = cluster.listings.length > 1;
                const isSelected = cluster.id === selectedClusterId;

                if (isMulti) {
                  return (
                    <button
                      key={cluster.id}
                      type="button"
                      id={`cluster-marker-${cluster.areaLabel}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSingleListing(null);
                        setSelectedClusterId(cluster.id);
                      }}
                      style={{
                        left: `${pos.x}px`,
                        top: `${pos.y}px`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer transition-all duration-200 ${
                        isSelected ? 'scale-110 z-30' : 'hover:scale-105'
                      }`}
                    >
                      <div className="relative flex flex-col items-center">
                        {/* Soft cluster halo */}
                        <span
                          className={`absolute -inset-2 rounded-full blur-[2px] transition-opacity ${
                            isSelected
                              ? 'bg-emerald-400/45 opacity-100'
                              : 'bg-emerald-400/25 opacity-75 group-hover:opacity-100'
                          }`}
                        />
                        <div
                          className={`relative flex items-center space-x-1.5 px-3 py-1.5 rounded-full border-2 shadow-lg transition-colors ${
                            isSelected
                              ? 'bg-slate-900 text-white border-emerald-400'
                              : 'bg-emerald-600 text-white border-white group-hover:bg-emerald-700'
                          }`}
                        >
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white text-emerald-700 font-black text-xs shadow-2xs">
                            {formatNumber(cluster.listings.length)}
                          </span>
                          <div className="text-left leading-tight pr-0.5">
                            <div className="text-[11px] font-bold whitespace-nowrap">
                              {translateArea(cluster.areaLabel)}
                            </div>
                            <div className="text-[10px] text-emerald-100 font-semibold whitespace-nowrap">
                              {bi(`${formatCompactRent(cluster.minRent)}+ থেকে`, `From ${formatCompactRent(cluster.minRent)}+`)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                }

                const listing = cluster.listings[0];
                const isSingleSelected =
                  selectedSingleListing?.id === listing.id ||
                  selectedClusterId === cluster.id;

                return (
                  <button
                    key={listing.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedClusterId(cluster.id);
                      setSelectedSingleListing(listing);
                    }}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-full z-10 group cursor-pointer transition-all duration-150 ${
                      isSingleSelected ? 'scale-110 z-30' : 'hover:scale-105'
                    }`}
                  >
                    <div className="flex flex-col items-center">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-extrabold shadow-md border transition-colors whitespace-nowrap ${
                          isSingleSelected
                            ? 'bg-slate-900 text-white border-emerald-400'
                            : 'bg-white text-emerald-800 border-emerald-300 group-hover:bg-emerald-600 group-hover:text-white'
                        }`}
                      >
                        {formatCompactRent(listing.rentAmount)}
                      </span>
                      <div
                        className={`w-3 h-3 rotate-45 -mt-1.5 border-r border-b transition-colors ${
                          isSingleSelected
                            ? 'bg-slate-900 border-emerald-400'
                            : 'bg-white border-emerald-300 group-hover:bg-emerald-600'
                        }`}
                      />
                      <span
                        className={`mt-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-xs ${
                          isSingleSelected ? 'bg-slate-900' : 'bg-emerald-600'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {/* Floating Map Mode Legend */}
              <div className="absolute bottom-3 left-3 right-3 sm:right-auto bg-white/95 backdrop-blur-xs px-3.5 py-2 rounded-2xl shadow-md border border-slate-200/80 flex flex-wrap items-center gap-3 text-[11px] text-slate-700 pointer-events-none">
                <span className="flex items-center space-x-1.5 font-semibold">
                  <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[9px] font-black inline-flex items-center justify-center">
                    {formatNumber(3)}
                  </span>
                  <span>{bi('একাধিক বাসার ক্লাস্টার', 'Multi-home Cluster')}</span>
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center space-x-1.5 font-semibold">
                  <span className="px-1.5 py-0.5 rounded-full bg-white border border-emerald-300 text-emerald-800 text-[9px] font-extrabold">
                    {bi('৳২২k', '৳22k')}
                  </span>
                  <span>{bi('একক বাসা পিন', 'Single Home Pin')}</span>
                </span>
                <span className="hidden sm:inline text-slate-400">
                  {bi('(ড্র্যাগ করে সরান বা জুম করুন)', '(Drag to pan or zoom)')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Cluster / Listing Inspector Sidebar */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col h-[420px] lg:h-[540px] bg-slate-50/70">
          {activeDetailListings.length > 0 ? (
            <>
              <div className="px-4 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide">
                    {selectedSingleListing
                      ? bi('নির্বাচিত বাসা', 'Selected Home')
                      : `${translateArea(selectedCluster?.areaLabel || '')} ${bi('ক্লাস্টার', 'Cluster')}`}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {formatNumber(activeDetailListings.length)} {bi('টি উপলব্ধ বাসা', 'Available Homes')}
                  </h3>
                </div>
                <div className="flex items-center space-x-1.5 shrink-0">
                  {selectedCluster && selectedCluster.listings.length > 1 && zoom < 15 && (
                    <button
                      type="button"
                      onClick={() =>
                        triggerFocus(
                          selectedCluster.lat,
                          selectedCluster.lng,
                          Math.min(Math.round(zoom) + 2, 16)
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 cursor-pointer"
                    >
                      {bi('পিন আলাদা করুন', 'Separate Pins')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClusterId(null);
                      setSelectedSingleListing(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    {bi('সব দেখুন', 'View All')}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                {activeDetailListings.map((item) => {
                  const coords = resolveListingCoords(item);
                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${coords.lat},${coords.lng}`
                  )}`;
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs hover:border-emerald-300 transition-all space-y-2.5"
                    >
                      <div className="flex space-x-3">
                        <img
                          src={item.images[0]}
                          alt={item.title}
                          className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-100"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                              {translateArea(item.area)}
                            </span>
                            {item.isFeatured && (
                              <span className="inline-flex items-center space-x-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                <Sparkles className="w-2.5 h-2.5" />
                                <span>{bi('ফিচার্ড', 'Featured')}</span>
                              </span>
                            )}
                          </div>
                          <h4 className="text-xs font-bold text-slate-900 line-clamp-2 mt-1 leading-snug">
                            {item.title}
                          </h4>
                          <p className="text-sm font-extrabold text-emerald-700 mt-1">
                            {formatCurrency(item.rentAmount)}
                            <span className="text-[11px] font-normal text-slate-500">
                              /{bi('মাস', 'mo')}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-xl">
                        <span className="flex items-center space-x-1">
                          <Bed className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatNumber(item.bedrooms)} {bi('বেড', 'Bed')}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Bath className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatNumber(item.bathrooms)} {bi('বাথ', 'Bath')}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatNumber(item.sizeSqFt)} {bi('ব.ফু.', 'sqft')}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onSelectListing(item)}
                          className="flex-1 inline-flex items-center justify-center space-x-1 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{bi('বিস্তারিত', 'Details')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenInquiry(item)}
                          className="flex-1 inline-flex items-center justify-center space-x-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{bi('আবেদন', 'Apply')}</span>
                        </button>
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={bi('Google Maps-এ দেখুন', 'Open in Google Maps')}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="px-4 py-3.5 bg-white border-b border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">
                  {bi('এলাকাভিত্তিক ক্লাস্টার তালিকা', 'Area Cluster Directory')} ({formatNumber(clusters.length)})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {bi('ম্যাপের যেকোনো ক্লাস্টারে বা নিচের এলাকায় ক্লিক করে বাসা দেখুন', 'Click any cluster on the map or select an area below')}
                </p>
              </div>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                {clusters.map((cluster) => (
                  <button
                    key={cluster.id}
                    type="button"
                    onClick={() => {
                      setSelectedClusterId(cluster.id);
                      if (cluster.listings.length === 1) {
                        setSelectedSingleListing(cluster.listings[0]);
                      } else {
                        setSelectedSingleListing(null);
                      }
                      triggerFocus(
                        cluster.lat,
                        cluster.lng,
                        cluster.listings.length > 1 ? Math.max(zoom, 13) : 15
                      );
                    }}
                    className="w-full text-left bg-white hover:bg-emerald-50/50 rounded-2xl border border-slate-200 hover:border-emerald-300 p-3.5 transition-all flex items-center justify-between gap-3 shadow-2xs cursor-pointer group"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                        {formatNumber(cluster.listings.length)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {translateArea(cluster.areaLabel)}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {bi('ভাড়া:', 'Rent:')} {formatCurrency(cluster.minRent)}
                          {cluster.maxRent > cluster.minRent
                            ? ` – ${formatCurrency(cluster.maxRent)}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
