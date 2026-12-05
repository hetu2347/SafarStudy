import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Navigation,
  Timer,
  Play,
  Square,
  Bell,
  Volume2,
  Vibrate,
  Search,
  TrainFront,
  Radio,
  Sparkles,
  Plus,
  LocateFixed,
  ArrowUpDown,
  AlertTriangle,
  Loader2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import type { ActiveJourney, AlertSettings, DestinationPreset } from '../types';
import {
  BUILTIN_PLACES,
  estimateTransitMinutes,
  formatDistance,
  formatGeolocationError,
  getCurrentPositionRobust,
  haversineMeters,
  isGeolocationSupported,
  reverseGeocode,
  searchPlaces,
} from '../services/geo';
import { playTransitChime, triggerVibration } from '../services/audio';

interface DestinationAlertsProps {
  presets: DestinationPreset[];
  alertSettings: AlertSettings;
  activeJourney: ActiveJourney | null;
  effectiveOnline: boolean;
  onUpdateAlertSettings: (next: AlertSettings) => void;
  onAddDestination: (dest: DestinationPreset) => void;
  onStartJourney: (
    pickup: DestinationPreset,
    destination: DestinationPreset,
    mode: 'gps' | 'timer' | 'demo',
    customTimerMinutes?: number
  ) => void;
  onStopJourney: () => void;
  onSwitchToTimerFallback: () => void;
  onRetryGps: () => void;
  onTriggerDemoArrivalNow: () => void;
}

export const DestinationAlerts: React.FC<DestinationAlertsProps> = ({
  presets,
  alertSettings,
  activeJourney,
  effectiveOnline,
  onUpdateAlertSettings,
  onAddDestination,
  onStartJourney,
  onStopJourney,
  onSwitchToTimerFallback,
  onRetryGps,
  onTriggerDemoArrivalNow,
}) => {
  // Pickup & Destination selections
  const [pickupPlace, setPickupPlace] = useState<DestinationPreset>(
    activeJourney?.pickup || presets[1] || presets[0] || BUILTIN_PLACES[0]
  );
  const [destPlace, setDestPlace] = useState<DestinationPreset>(
    activeJourney?.destination || presets[0] || BUILTIN_PLACES[1]
  );

  // Live GPS detection state for Pickup
  const [liveCoords, setLiveCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [locatingPickup, setLocatingPickup] = useState(false);
  const [pickupGpsError, setPickupGpsError] = useState<string | null>(null);

  // Pickup search
  const [pickupQuery, setPickupQuery] = useState('');
  const [pickupResults, setPickupResults] = useState<DestinationPreset[]>([]);
  const [searchingPickup, setSearchingPickup] = useState(false);

  // Destination search
  const [destQuery, setDestQuery] = useState('');
  const [destResults, setDestResults] = useState<DestinationPreset[]>([]);
  const [searchingDest, setSearchingDest] = useState(false);
  const [destSearchDone, setDestSearchDone] = useState(false);

  // Tracking mode & timer
  const [trackingMode, setTrackingMode] = useState<'gps' | 'timer' | 'demo'>(
    activeJourney?.mode || 'gps'
  );
  const [timerMinutes, setTimerMinutes] = useState<number>(alertSettings.fallbackTimerMinutes || 15);

  // Custom stop creator
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTarget, setCustomTarget] = useState<'pickup' | 'destination'>('destination');
  const [customName, setCustomName] = useState('');
  const [customLine, setCustomLine] = useState('');
  const [customLat, setCustomLat] = useState('19.0760');
  const [customLng, setCustomLng] = useState('72.8777');

  // Debounced live autocomplete for Pickup search
  useEffect(() => {
    const q = pickupQuery.trim();
    if (q.length < 2) {
      setPickupResults([]);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      setSearchingPickup(true);
      const res = await searchPlaces(q, presets, liveCoords);
      if (!cancelled) {
        setPickupResults(res);
        setSearchingPickup(false);
      }
    }, 320);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [pickupQuery, presets, liveCoords]);

  // Debounced live autocomplete for Destination search
  useEffect(() => {
    const q = destQuery.trim();
    if (q.length < 2) {
      setDestResults([]);
      setDestSearchDone(false);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      setSearchingDest(true);
      const res = await searchPlaces(q, presets, liveCoords || { lat: pickupPlace.lat, lng: pickupPlace.lng });
      if (!cancelled) {
        setDestResults(res);
        setSearchingDest(false);
        setDestSearchDone(true);
      }
    }, 320);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [destQuery, presets, liveCoords, pickupPlace.lat, pickupPlace.lng]);

  const handleDetectLivePickup = async () => {
    setLocatingPickup(true);
    setPickupGpsError(null);
    try {
      const pos = await getCurrentPositionRobust();
      setLiveCoords(pos);
      const label = await reverseGeocode(pos.lat, pos.lng);
      setPickupPlace({
        id: `live-gps-${Date.now()}`,
        name: label.name,
        line: `${label.line} • ±${pos.accuracy}m GPS`,
        city: label.city,
        lat: pos.lat,
        lng: pos.lng,
        radiusMeters: alertSettings.radiusMeters,
        estimatedMinutes: 0,
      });
    } catch (err) {
      setPickupGpsError(formatGeolocationError(err));
    } finally {
      setLocatingPickup(false);
    }
  };

  const handleManualDestSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destQuery.trim()) return;
    setSearchingDest(true);
    const res = await searchPlaces(destQuery, presets, liveCoords || { lat: pickupPlace.lat, lng: pickupPlace.lng });
    setDestResults(res);
    setSearchingDest(false);
    setDestSearchDone(true);
  };

  const handleSwapStops = () => {
    const prevPickup = pickupPlace;
    setPickupPlace(destPlace);
    setDestPlace(prevPickup);
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const newStop: DestinationPreset = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      line: customLine.trim() || 'Custom Stop',
      city: 'Saved Stop',
      lat: parseFloat(customLat) || 19.076,
      lng: parseFloat(customLng) || 72.8777,
      radiusMeters: alertSettings.radiusMeters,
      estimatedMinutes: timerMinutes,
    };
    onAddDestination(newStop);
    if (customTarget === 'pickup') {
      setPickupPlace(newStop);
    } else {
      setDestPlace(newStop);
    }
    setShowCustomForm(false);
    setCustomName('');
    setCustomLine('');
  };

  const routeDistanceMeters = haversineMeters(
    pickupPlace.lat,
    pickupPlace.lng,
    destPlace.lat,
    destPlace.lng
  );
  const estimatedEtaMins = estimateTransitMinutes(routeDistanceMeters);

  // Compute live radar progress percentage
  const activeProgressPct = (() => {
    if (!activeJourney) return 0;
    if (activeJourney.mode === 'demo') return activeJourney.demoProgress;
    if (activeJourney.mode === 'timer') {
      return Math.min(
        100,
        Math.max(
          4,
          100 - (activeJourney.timerRemainingSec / Math.max(1, activeJourney.totalTimerSec)) * 100
        )
      );
    }
    if (activeJourney.distanceMeters !== undefined && activeJourney.totalRouteMeters > 0) {
      const covered = activeJourney.totalRouteMeters - activeJourney.distanceMeters;
      return Math.min(100, Math.max(5, (covered / activeJourney.totalRouteMeters) * 100));
    }
    return 12;
  })();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Smart Destination Alerts</h1>
          <p className="text-sm text-slate-500">
            Set your Pickup to Destination route—track with live GPS, timer fallback, or demo simulation.
          </p>
        </div>

        <button
          onClick={() => {
            if (alertSettings.sound) playTransitChime('arrival');
            if (alertSettings.vibration) triggerVibration();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold self-start cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-amber-600" />
          <span>Test Alert Sound &amp; Vibe</span>
        </button>
      </div>

      {/* Live Journey Radar Card */}
      {activeJourney && (
        <section className="rounded-3xl bg-gradient-to-br from-[#0f2942] to-[#1a4369] text-white p-5 sm:p-6 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 shrink-0">
                <Radio className="w-5 h-5 text-emerald-300" />
                <span className="absolute inset-0 rounded-2xl border-2 border-emerald-400 animate-transit-pulse" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  {activeJourney.mode === 'gps'
                    ? 'Live GPS Pickup → Destination Radar'
                    : activeJourney.mode === 'timer'
                    ? 'Timer Fallback Active'
                    : 'Demo Journey Simulation'}
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold flex flex-wrap items-center gap-2">
                  <span>{activeJourney.pickup.name}</span>
                  <ArrowRight className="w-4 h-4 text-amber-400" />
                  <span>{activeJourney.destination.name}</span>
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeJourney.mode === 'demo' && !activeJourney.alertTriggered && (
                <button
                  onClick={onTriggerDemoArrivalNow}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0f2942] text-xs font-bold cursor-pointer"
                >
                  Simulate Arrival Now
                </button>
              )}
              <button
                onClick={onStopJourney}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 border border-rose-400/30 text-xs font-bold cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" /> Stop Tracking
              </button>
            </div>
          </div>

          {/* GPS Status / Error Notice */}
          {activeJourney.mode === 'gps' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white/10 rounded-2xl px-4 py-2.5">
              {activeJourney.gpsStatus === 'error' ? (
                <div className="flex flex-wrap items-center justify-between gap-3 w-full text-amber-200">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{activeJourney.gpsError || 'Unable to read GPS signal.'}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={onRetryGps}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Retry GPS
                    </button>
                    <button
                      onClick={onSwitchToTimerFallback}
                      className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#0f2942] font-bold cursor-pointer"
                    >
                      Switch to Timer Fallback
                    </button>
                  </div>
                </div>
              ) : activeJourney.gpsStatus === 'locked' && activeJourney.currentLat !== undefined ? (
                <div className="flex flex-wrap items-center justify-between gap-2 w-full text-emerald-200">
                  <span>
                    Live GPS Locked: {activeJourney.currentLat.toFixed(5)},{' '}
                    {activeJourney.currentLng?.toFixed(5)}
                    {activeJourney.gpsAccuracyMeters ? ` (±${activeJourney.gpsAccuracyMeters} m)` : ''}
                  </span>
                  <span className="text-slate-200">
                    Alert radius: {alertSettings.radiusMeters} m
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-amber-200">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Reading live browser location...</span>
                </div>
              )}
            </div>
          )}

          {/* Route Progress Visualization */}
          <div className="bg-white/10 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
              <span className="truncate max-w-[30%] font-semibold">{activeJourney.pickup.name}</span>
              <span className="font-bold text-amber-300 text-center">
                {activeJourney.mode === 'gps'
                  ? activeJourney.distanceMeters !== undefined
                    ? `${formatDistance(activeJourney.distanceMeters)} remaining (alert ≤ ${alertSettings.radiusMeters}m)`
                    : 'Waiting for GPS fix...'
                  : activeJourney.mode === 'timer'
                  ? `${Math.floor(activeJourney.timerRemainingSec / 60)}m ${String(
                      activeJourney.timerRemainingSec % 60
                    ).padStart(2, '0')}s left`
                  : `${Math.round(activeJourney.demoProgress)}% • ${
                      activeJourney.distanceMeters !== undefined
                        ? `${formatDistance(activeJourney.distanceMeters)} to stop`
                        : ''
                    }`}
              </span>
              <span className="truncate max-w-[30%] text-right font-semibold">
                {activeJourney.destination.name}
              </span>
            </div>

            <div className="relative h-3 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${activeProgressPct}%` }}
              />
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns: Pickup -> Destination Planner */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-600" />
              <span>1. Plan Route (Pickup → Destination)</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0f2942] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Stop
            </button>
          </div>

          {/* PICKUP CARD */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Pickup Point
                </span>
              </div>

              <button
                type="button"
                onClick={handleDetectLivePickup}
                disabled={locatingPickup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                {locatingPickup ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}
                <span>{locatingPickup ? 'Reading GPS...' : 'Use Live GPS Location'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 truncate">{pickupPlace.name}</div>
                <div className="text-xs text-slate-500 truncate">
                  {pickupPlace.line} ({pickupPlace.lat.toFixed(4)}, {pickupPlace.lng.toFixed(4)})
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onAddDestination(pickupPlace)}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 cursor-pointer"
                  title="Save this pickup location for offline use"
                >
                  Save Offline
                </button>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  Start
                </span>
              </div>
            </div>

            {pickupGpsError && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{pickupGpsError}</span>
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickupQuery}
                onChange={(e) => setPickupQuery(e.target.value)}
                placeholder="Search any place worldwide or paste lat, lng / Google Maps link..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              {searchingPickup && (
                <Loader2 className="w-4 h-4 text-slate-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              )}
            </div>

            {pickupResults.length > 0 && (
              <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-white border border-slate-200 shadow-sm">
                {pickupResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => {
                      onAddDestination(res);
                      setPickupPlace(res);
                      setPickupQuery('');
                      setPickupResults([]);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-emerald-50 text-xs flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{res.name}</div>
                      <div className="text-slate-500 truncate">
                        {res.line} • {res.city}
                      </div>
                    </div>
                    <span className="text-emerald-700 font-bold shrink-0">Set &amp; Save</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* SWAP & ROUTE SUMMARY BAR */}
          <div className="flex items-center justify-between gap-3 px-2">
            <div className="text-xs text-slate-600 font-medium">
              Route distance:{' '}
              <span className="font-bold text-slate-900">{formatDistance(routeDistanceMeters)}</span> • Est.{' '}
              <span className="font-bold text-slate-900">~{estimatedEtaMins} min</span>
            </div>

            <button
              type="button"
              onClick={handleSwapStops}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" /> Swap Pickup &amp; Destination
            </button>
          </div>

          {/* DESTINATION CARD */}
          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500 ring-4 ring-rose-100" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Destination Stop
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 bg-white rounded-xl border border-amber-200 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 truncate">{destPlace.name}</div>
                <div className="text-xs text-slate-500 truncate">
                  {destPlace.line} ({destPlace.lat.toFixed(4)}, {destPlace.lng.toFixed(4)})
                </div>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 shrink-0">
                Alert Stop
              </span>
            </div>

            <form onSubmit={handleManualDestSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={destQuery}
                  onChange={(e) => setDestQuery(e.target.value)}
                  placeholder="Search any city, area, stop worldwide, or paste lat, lng..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={searchingDest}
                className="px-4 py-2 rounded-xl bg-[#0f2942] text-white text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                {searchingDest ? 'Searching...' : 'Search'}
              </button>
            </form>

            {destResults.length > 0 && (
              <div className="max-h-52 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-white border border-sky-200 shadow-sm">
                <div className="text-[11px] font-bold text-sky-900 px-1">
                  Matching Places ({destResults.length}) — tap to select &amp; save:
                </div>
                {destResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => {
                      onAddDestination(res);
                      setDestPlace(res);
                      setDestQuery('');
                      setDestResults([]);
                      setDestSearchDone(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 text-xs flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{res.name}</div>
                      <div className="text-slate-500 truncate">
                        {res.line} • {res.city}
                      </div>
                    </div>
                    <span className="text-sky-700 font-bold shrink-0">Select</span>
                  </button>
                ))}
              </div>
            )}

            {destSearchDone && !searchingDest && destResults.length === 0 && (
              <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl p-3">
                No matching places found for &quot;{destQuery}&quot;.{' '}
                {!effectiveOnline
                  ? 'You are currently offline—only saved stops are searchable.'
                  : 'Try adding a city name (e.g. "Bandra, Mumbai") or use Add Custom Stop.'}
              </div>
            )}
          </div>

          {showCustomForm && (
            <form onSubmit={handleSaveCustom} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Add Custom Stop
                </span>
                <div className="flex gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setCustomTarget('pickup')}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      customTarget === 'pickup' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-700'
                    }`}
                  >
                    For Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomTarget('destination')}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      customTarget === 'destination' ? 'bg-[#0f2942] text-white' : 'bg-white border text-slate-700'
                    }`}
                  >
                    For Destination
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Stop Name (e.g., Thane Station)"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                />
                <input
                  type="text"
                  value={customLine}
                  onChange={(e) => setCustomLine(e.target.value)}
                  placeholder="Route / Line (e.g., Central Line)"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                />
                <input
                  type="text"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  placeholder="Latitude (e.g., 19.1860)"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                />
                <input
                  type="text"
                  value={customLng}
                  onChange={(e) => setCustomLng(e.target.value)}
                  placeholder="Longitude (e.g., 72.9759)"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold cursor-pointer"
              >
                Save &amp; Apply Stop
              </button>
            </form>
          )}

          {/* Quick Saved Locations */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Saved &amp; Recent Locations ({presets.length} — tap to set Destination)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
              {presets.map((dest) => {
                const active = destPlace.id === dest.id;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setDestPlace(dest)}
                    className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                      active
                        ? 'border-[#0f2942] bg-[#0f2942]/5 ring-2 ring-[#0f2942]/15'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <TrainFront className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-amber-600' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm text-slate-900 truncate">{dest.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {dest.line} • {dest.city}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Mode & Alert Channels */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="font-bold text-base text-slate-900">2. Tracking &amp; Alert Channels</h2>

            <div className="space-y-2">
              {[
                {
                  id: 'gps' as const,
                  title: 'Live GPS Tracking',
                  desc: isGeolocationSupported()
                    ? 'Reads browser GPS & alerts within radius'
                    : 'GPS unavailable in browser',
                  icon: Navigation,
                },
                {
                  id: 'timer' as const,
                  title: 'Timer Fallback Mode',
                  desc: 'Reliable underground / indoor countdown',
                  icon: Timer,
                },
                {
                  id: 'demo' as const,
                  title: 'Demo Simulation Mode',
                  desc: 'Simulates Pickup → Destination journey',
                  icon: Sparkles,
                },
              ].map((m) => {
                const Icon = m.icon;
                const active = trackingMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTrackingMode(m.id)}
                    className={`w-full p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                      active ? 'border-amber-400 bg-amber-50/70' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-amber-700' : 'text-slate-500'}`} />
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900">{m.title}</div>
                      <div className="text-[11px] text-slate-500">{m.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {trackingMode === 'gps' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Alert Radius: <span className="text-slate-900 font-bold">{alertSettings.radiusMeters} m</span>
                </label>
                <div className="flex gap-1.5">
                  {[500, 800, 1200, 2000].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onUpdateAlertSettings({ ...alertSettings, radiusMeters: r })}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        alertSettings.radiusMeters === r
                          ? 'bg-[#0f2942] text-white border-[#0f2942]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {r >= 1000 ? `${r / 1000}km` : `${r}m`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {trackingMode === 'timer' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Countdown Minutes</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={timerMinutes}
                  onChange={(e) => setTimerMinutes(Math.max(1, Number(e.target.value) || 10))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-2">
              {[
                { key: 'sound' as const, label: 'Sound Chime', icon: Volume2 },
                { key: 'vibration' as const, label: 'Vibration Pulse', icon: Vibrate },
                { key: 'notification' as const, label: 'System Notification', icon: Bell },
              ].map((ch) => {
                const Icon = ch.icon;
                const enabled = alertSettings[ch.key];
                return (
                  <label key={ch.key} className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-slate-500" />
                      {ch.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        onUpdateAlertSettings({ ...alertSettings, [ch.key]: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#0f2942]"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartJourney(pickupPlace, destPlace, trackingMode, timerMinutes)}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Journey Alert</span>
          </button>
        </div>
      </div>
    </div>
  );
};
