import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { Map as LeafletMap, LayerGroup as LeafletLayerGroup } from "leaflet";
import {
  Camera,
  ChevronUp,
  ChevronDown,
  Compass,
  Eye,
  Filter,
  Grid2x2,
  History,
  Layers,
  MapPin,
  Pencil,
  PlayCircle,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  Star,
  ThumbsUp,
  UserRound,
  Video,
  X,
} from "lucide-react";

import { SharedSidebar } from "@/components/routes-master/shared-sidebar";
import {
  ACTUAL_PATH_COORDS,
  DEFINED_PATH_COORDS,
  ENGINE_OBD_PARAMS,
  LIVE_TRIPS_DATA,
  LiveTripItem,
  TRACKING_CHECKPOINTS,
  TRACKING_STUDENTS,
  VIDEO_SCHOOL_GROUPS,
  VideoBusItem,
} from "@/components/tracking/mock-tracking-data";

export const Route = createFileRoute("/tracking")({
  head: () => ({
    meta: [
      { title: "Live Tracking | Uffizio SmartBus" },
      { name: "description", content: "Live SmartBus fleet and trip tracking screen." },
    ],
  }),
  component: LiveTrackingPage,
});

function SchoolBusSvg() {
  return (
    <div className="flex justify-center my-1.5">
      <svg viewBox="0 0 200 105" width="150" height="78" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="trkBusYellow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffd52e" />
            <stop offset="100%" stopColor="#e8a400" />
          </linearGradient>
          <linearGradient id="trkBusSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f5b800" />
            <stop offset="100%" stopColor="#d49200" />
          </linearGradient>
          <linearGradient id="trkBusGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2c3a47" />
            <stop offset="100%" stopColor="#536675" />
          </linearGradient>
        </defs>
        <ellipse cx="104" cy="94" rx="82" ry="7" fill="rgba(0,0,0,0.18)" />
        <path d="M84 18 L184 30 L185 74 L84 82 Z" fill="url(#trkBusSide)" stroke="#b37800" strokeWidth="1" />
        <path d="M40 17 Q60 12 86 15 L184 28 L178 31 L84 20 L38 22 Z" fill="#ffe266" />
        <path d="M36 22 L84 18 L84 82 L26 80 L22 54 L36 47 Z" fill="url(#trkBusYellow)" stroke="#b87e00" strokeWidth="1" />
        <polygon points="40,25 78,22 78,44 37,46" fill="url(#trkBusGlass)" />
        <line x1="58" y1="23" x2="57" y2="45" stroke="#1e272e" strokeWidth="2" />
        <polygon points="88,24 179,34 179,51 88,48" fill="#232c33" />
        <g stroke="#e0a500" strokeWidth="2.2">
          <line x1="103" y1="25" x2="103" y2="49" />
          <line x1="118" y1="27" x2="118" y2="49" />
          <line x1="133" y1="29" x2="133" y2="50" />
          <line x1="148" y1="30" x2="148" y2="50" />
          <line x1="163" y1="32" x2="163" y2="51" />
        </g>
        <path d="M84 54 L184 56" stroke="#1d1d1d" strokeWidth="2.5" />
        <path d="M84 61 L184 62" stroke="#1d1d1d" strokeWidth="2" />
        <rect x="25" y="55" width="32" height="17" rx="2" fill="#222" />
        <g stroke="#555" strokeWidth="1.2">
          <line x1="27" y1="59" x2="55" y2="59" />
          <line x1="27" y1="63" x2="55" y2="63" />
          <line x1="27" y1="67" x2="55" y2="67" />
        </g>
        <circle cx="29" cy="70" r="3" fill="#fff7cc" stroke="#444" strokeWidth="1" />
        <circle cx="54" cy="70" r="3" fill="#fff7cc" stroke="#444" strokeWidth="1" />
        <path d="M18 76 L64 78 L64 85 L18 83 Z" fill="#1b1b1b" />
        <polygon points="85,48 93,48 93,56 85,56" fill="#d32f2f" stroke="#fff" strokeWidth="0.8" />
        <circle cx="71" cy="83" r="12" fill="#1a1a1a" />
        <circle cx="71" cy="83" r="6" fill="#888" />
        <circle cx="71" cy="83" r="2.5" fill="#333" />
        <circle cx="156" cy="77" r="10.5" fill="#1a1a1a" />
        <circle cx="156" cy="77" r="5" fill="#888" />
        <circle cx="156" cy="77" r="2" fill="#333" />
      </svg>
    </div>
  );
}

function MiniBusIcon() {
  return (
    <svg viewBox="0 0 24 16" width="16" height="11" className="shrink-0">
      <rect x="2" y="2" width="20" height="10" rx="2" fill="#f5b800" stroke="#9a6b00" strokeWidth="1" />
      <rect x="4" y="4" width="4" height="3.5" fill="#2c3a47" />
      <rect x="9.5" y="4" width="4" height="3.5" fill="#2c3a47" />
      <rect x="15" y="4" width="5" height="3.5" fill="#2c3a47" />
      <circle cx="6.5" cy="13" r="2" fill="#222" />
      <circle cx="17.5" cy="13" r="2" fill="#222" />
    </svg>
  );
}

function LiveTrackingPage() {
  const [leftTab, setLeftTab] = useState<"trips" | "video">("trips");
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [activeVideoStream, setActiveVideoStream] = useState<{
    bus: VideoBusItem;
    channel: "CH1" | "CH2";
  } | null>(null);
  const [videoViewMode, setVideoViewMode] = useState<"single" | "grid">("single");
  const [videoFilter, setVideoFilter] = useState<string>("all");
  const [videoSearch, setVideoSearch] = useState<string>("");

  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState<boolean>(false);
  const [tripsPanelWidth, setTripsPanelWidth] = useState<number>(560);
  const [videoPanelWidth, setVideoPanelWidth] = useState<number>(340);
  const [isResizingPanel, setIsResizingPanel] = useState<boolean>(false);
  const [hoveredTripTooltip, setHoveredTripTooltip] = useState<{
    name: string;
    sub: string;
    x: number;
    y: number;
  } | null>(null);
  const [drawerTab, setDrawerTab] = useState<"overview" | "engine">("overview");
  const [cpDrawerOpen, setCpDrawerOpen] = useState<boolean>(false);
  const [cpTab, setCpTab] = useState<"trips" | "student">("trips");
  const [tripsListExpanded, setTripsListExpanded] = useState<boolean>(true);
  const [scaleLabel, setScaleLabel] = useState<string>("2 km");

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const routeLayerRef = useRef<LeafletLayerGroup | null>(null);
  const overviewLayerRef = useRef<LeafletLayerGroup | null>(null);
  const busMarkersRef = useRef<Map<string, any>>(new Map());
  const busProgressRef = useRef<Map<string, { segIdx: number; t: number }>>(new Map());
  const [livePositions, setLivePositions] = useState<
    Record<string, { coords: [number, number]; speed: number }>
  >({});

  const selectedTrip = useMemo(
    () => LIVE_TRIPS_DATA.find((t) => t.id === selectedTripId) || null,
    [selectedTripId]
  );

  const tripKpiCounts = useMemo(
    () => ({
      running: LIVE_TRIPS_DATA.filter((t) => t.status === "running").length,
      completed: LIVE_TRIPS_DATA.filter((t) => t.status === "completed").length,
      upcoming: LIVE_TRIPS_DATA.filter((t) => t.status === "upcoming").length,
      fail: LIVE_TRIPS_DATA.filter((t) => t.status === "fail").length,
      total: LIVE_TRIPS_DATA.length,
    }),
    []
  );

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = LIVE_TRIPS_DATA.filter((trip) => {
      const matchesFilter = activeFilter === "all" || trip.status === activeFilter;
      const matchesSearch =
        !q ||
        trip.name.toLowerCase().includes(q) ||
        trip.vehicle.toLowerCase().includes(q) ||
        trip.sub.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
    return sortAsc ? list : [...list].reverse();
  }, [activeFilter, searchQuery, sortAsc]);

  useEffect(() => {
    let mounted = true;
    async function initMap() {
      if (!mapContainerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!mounted || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [21.225, 72.845],
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        maxZoom: 19,
      }).addTo(map);

      routeLayerRef.current = L.layerGroup().addTo(map);
      overviewLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    }

    initMap();
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function syncLayers() {
      if (!mapRef.current || !routeLayerRef.current || !overviewLayerRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !mapRef.current) return;

      const routeGroup = routeLayerRef.current;
      const overviewGroup = overviewLayerRef.current;
      routeGroup.clearLayers();
      overviewGroup.clearLayers();
      busMarkersRef.current.clear();

      const buildBusIcon = (trip: LiveTripItem, speed: number, headingDeg = 26) => {
        const isRunning = trip.status === "running";
        const isCompleted = trip.status === "completed";
        const isFail = trip.status === "fail";
        const speedText = isRunning
          ? `${trip.vehicle} - ${speed} km/h`
          : isCompleted
          ? `${trip.vehicle} - Completed`
          : isFail
          ? `${trip.vehicle} - Inactive`
          : `${trip.vehicle} - Idle`;
        const stateCls = isRunning
          ? ""
          : isCompleted
          ? " is-completed"
          : isFail
          ? " is-offline"
          : " is-idle";

        return L.divIcon({
          className: "",
          html: `<div class="trk-vehicle-wrap" title="Click to open ${trip.vehicle} (${trip.status})">
            <div class="trk-bus-topdown${stateCls}" style="transform: rotate(${headingDeg}deg)"></div>
            <div class="trk-speed-pill${stateCls}">${speedText}</div>
          </div>`,
          iconSize: [165, 32],
          iconAnchor: [7, 16],
        });
      };

      const makeVehicleMarker = (trip: LiveTripItem) => {
        const live = livePositions[trip.id];
        const coords = live ? live.coords : trip.coords;
        const speed = live ? live.speed : trip.speed;
        const icon = buildBusIcon(trip, speed, 26);
        const marker = L.marker(coords, { icon, zIndexOffset: trip.status === "running" ? 600 : 450 });
        marker.on("click", () => {
          setActiveVideoStream(null);
          setSelectedTripId(trip.id);
        });
        busMarkersRef.current.set(trip.id, marker);
        return marker;
      };

      if (!selectedTrip) {
        // Show all unique vehicles on overview map; running buses move live along their routes!
        const seen = new Set<string>();
        LIVE_TRIPS_DATA.forEach((trip) => {
          if (!seen.has(trip.vehicle)) {
            seen.add(trip.vehicle);
            // Draw faint route preview for running buses
            if (trip.status === "running" && trip.routePath) {
              L.polyline(trip.routePath, {
                color: "#00a6eb",
                weight: 3,
                opacity: 0.45,
                dashArray: "6, 6",
              }).addTo(overviewGroup);
            }
            makeVehicleMarker(trip).addTo(overviewGroup);
          }
        });
        mapRef.current.setView([21.198, 72.815], 12, { animate: true });
        setScaleLabel("2 km");
        return;
      }

      if (selectedTrip.id === "amroli-morning-pickup" || selectedTrip.id === "amroli-evening-drop") {
        L.polyline(DEFINED_PATH_COORDS, {
          color: "#6e6e6e",
          weight: 6,
          opacity: 0.92,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(routeGroup);

        L.polyline(DEFINED_PATH_COORDS, {
          color: "#ffffff",
          weight: 2,
          opacity: 0.9,
          dashArray: "8, 8",
        }).addTo(routeGroup);

        if (selectedTrip.id === "amroli-morning-pickup") {
          L.polyline(ACTUAL_PATH_COORDS, {
            color: "#00a6eb",
            weight: 5,
            opacity: 0.95,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(routeGroup);
        }

        TRACKING_CHECKPOINTS.forEach((cp) => {
          if (cp.index === "Start") {
            const icon = L.divIcon({
              className: "trk-flag-marker",
              html: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="6" y1="4" x2="6" y2="25" stroke="#222" stroke-width="2.2" stroke-linecap="round"/><rect x="7" y="5" width="16" height="11" rx="1" fill="#2e7d1e" stroke="#1b4d12" stroke-width="1"/><circle cx="6" cy="25" r="2.2" fill="#1a73e8"/></svg>`,
              iconSize: [26, 26],
              iconAnchor: [6, 24],
            });
            L.marker(cp.coords, { icon }).addTo(routeGroup);
          } else if (cp.index === "End") {
            const icon = L.divIcon({
              className: "trk-flag-marker",
              html: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="6" y1="4" x2="6" y2="25" stroke="#222" stroke-width="2.2" stroke-linecap="round"/><rect x="7" y="5" width="16" height="11" fill="#fff" stroke="#333" stroke-width="1"/><rect x="7" y="5" width="4" height="3.6" fill="#2b3a67"/><rect x="15" y="5" width="4" height="3.6" fill="#2b3a67"/><rect x="11" y="8.6" width="4" height="3.6" fill="#2b3a67"/><rect x="19" y="8.6" width="4" height="3.6" fill="#2b3a67"/><rect x="7" y="12.2" width="4" height="3.8" fill="#2b3a67"/><rect x="15" y="12.2" width="4" height="3.8" fill="#2b3a67"/></svg>`,
              iconSize: [26, 26],
              iconAnchor: [6, 24],
            });
            L.marker(cp.coords, { icon }).addTo(routeGroup);
          } else {
            const icon = L.divIcon({
              className: "",
              html: `<div class="trk-cp-marker${cp.status === "Visited" ? " is-visited" : ""}${cp.returnPoint ? " has-badge" : ""}">${cp.index}</div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            });
            L.marker(cp.coords, { icon })
              .addTo(routeGroup)
              .bindTooltip(`${cp.name} (${cp.status})`);
          }
        });

        makeVehicleMarker(selectedTrip).addTo(routeGroup);
        mapRef.current.setView([21.236, 72.852], 13, { animate: true });
        setScaleLabel("1 km");
      } else {
        if (selectedTrip.routePath && selectedTrip.routePath.length > 1) {
          L.polyline(selectedTrip.routePath, {
            color: "#6e6e6e",
            weight: 5,
            opacity: 0.9,
          }).addTo(routeGroup);
          L.polyline(selectedTrip.routePath, {
            color: "#ffffff",
            weight: 2,
            dashArray: "7, 7",
          }).addTo(routeGroup);
        }
        makeVehicleMarker(selectedTrip).addTo(routeGroup);
        mapRef.current.setView(selectedTrip.coords, 14, { animate: true });
        setScaleLabel("500 m");
      }
    }

    const timer = setTimeout(syncLayers, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedTrip]);

  // Smooth Real-Time Bus Movement Loop (ONLY status === "running" buses move along their routePath!)
  useEffect(() => {
    let LMod: any = null;
    import("leaflet").then((mod) => {
      LMod = mod;
    });

    const interval = setInterval(() => {
      if (!LMod || busMarkersRef.current.size === 0) return;

      const nextPosUpdate: Record<string, { coords: [number, number]; speed: number }> = {};

      LIVE_TRIPS_DATA.forEach((trip) => {
        if (trip.status !== "running" || !trip.routePath || trip.routePath.length < 2) return;
        const marker = busMarkersRef.current.get(trip.id);
        if (!marker) return;

        const path = trip.routePath;
        const state = busProgressRef.current.get(trip.id) || { segIdx: 0, t: 0 };
        // Realistic slow GPS movement (~6x slower than before)
        state.t += 0.008;
        if (state.t >= 1) {
          state.t = 0;
          state.segIdx = (state.segIdx + 1) % (path.length - 1);
        }
        busProgressRef.current.set(trip.id, state);

        const p1 = path[state.segIdx];
        const p2 = path[state.segIdx + 1];
        const lat = p1[0] + (p2[0] - p1[0]) * state.t;
        const lng = p1[1] + (p2[1] - p1[1]) * state.t;

        // Calculate real compass bearing so bus faces direction of travel
        const bearing =
          (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
        const liveSpeed = Math.max(
          24,
          Math.round(trip.speed + Math.sin(state.segIdx * 2 + state.t * Math.PI) * 5)
        );

        marker.setLatLng([lat, lng]);
        marker.setIcon(
          LMod.divIcon({
            className: "",
            html: `<div class="trk-vehicle-wrap" title="Click to open ${trip.vehicle} (Running)">
              <div class="trk-bus-topdown" style="transform: rotate(${Math.round(bearing)}deg)"></div>
              <div class="trk-speed-pill">${trip.vehicle} - ${liveSpeed} km/h</div>
            </div>`,
            iconSize: [165, 32],
            iconAnchor: [7, 16],
          })
        );

        nextPosUpdate[trip.id] = { coords: [lat, lng], speed: liveSpeed };
      });

      if (Object.keys(nextPosUpdate).length > 0) {
        setLivePositions((prev) => ({ ...prev, ...nextPosUpdate }));
      }
    }, 260);

    return () => clearInterval(interval);
  }, []);

  // Horizontal Drag-to-Resize for Left Floating Panel (min = current width, max = 940px)
  const activePanelWidth = leftTab === "video" ? videoPanelWidth : tripsPanelWidth;

  const handleStartPanelResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const minW = leftTab === "video" ? 340 : 560;
    const maxW = Math.min(940, window.innerWidth - 320);
    const startW = activePanelWidth;
    setIsResizingPanel(true);

    const onMouseMove = (ev: MouseEvent) => {
      const nextW = Math.max(minW, Math.min(maxW, startW + (ev.clientX - startX)));
      if (leftTab === "video") {
        setVideoPanelWidth(nextW);
      } else {
        setTripsPanelWidth(nextW);
      }
    };

    const onMouseUp = () => {
      setIsResizingPanel(false);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleCloseDrawer = () => {
    setSelectedTripId(null);
    setCpDrawerOpen(false);
  };

  const handleOpenVideoChannel = (bus: VideoBusItem, channel: "CH1" | "CH2") => {
    // Red video icon = no video device -> strictly no action!
    if (!bus.hasVideoDevice) return;
    setSelectedTripId(null);
    setCpDrawerOpen(false);
    setActiveVideoStream({ bus, channel });
    setVideoViewMode("single");
    mapRef.current?.setView(bus.coords, 14, { animate: true });
  };

  const filteredVideoGroups = useMemo(() => {
    const q = videoSearch.trim().toLowerCase();
    return VIDEO_SCHOOL_GROUPS.map((group) => ({
      ...group,
      buses: group.buses.filter((bus) => {
        const matchesStatus = videoFilter === "all" || bus.vehicleStatus === videoFilter;
        const matchesQuery =
          !q ||
          bus.name.toLowerCase().includes(q) ||
          group.school.toLowerCase().includes(q) ||
          group.branch.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      }),
    })).filter((g) => g.buses.length > 0);
  }, [videoFilter, videoSearch]);

  const videoCounts = useMemo(() => {
    const all = VIDEO_SCHOOL_GROUPS.flatMap((g) => g.buses);
    return {
      running: all.filter((b) => b.vehicleStatus === "running").length,
      idle: all.filter((b) => b.vehicleStatus === "idle").length,
      stopped: all.filter((b) => b.vehicleStatus === "stopped").length,
      inactive: all.filter((b) => b.vehicleStatus === "inactive").length,
      total: all.length,
    };
  }, []);

  const statClasses = [
    "trk-stat-visited",
    "trk-stat-partial",
    "trk-stat-upcoming",
    "trk-stat-missed",
    "trk-stat-na",
    "trk-stat-students",
  ];

  return (
    <div className="trk-page-shell">
      <SharedSidebar activeModule="Tracking" />

      <main
        className={`trk-main-frame${!selectedTrip ? " drawer-collapsed" : ""}${
          cpDrawerOpen ? " cp-drawer-open" : ""
        }${activeVideoStream ? " video-panel-open" : ""}`}
      >
        {/* Leaflet Map Canvas */}
        <div ref={mapContainerRef} className="trk-map-canvas" />

        {/* Top-Center Playback Pill */}
        {selectedTrip && (
          <button type="button" className="trk-playback-pill" title="Open Playback">
            <span className="trk-play-tri" />
            <span>Playback</span>
          </button>
        )}

        {/* Floating Left Panel (Trips + Video Module Tabs, Draggable Horizontal Resize) */}
        <section
          className={`trk-side-panel${leftPanelCollapsed ? " is-collapsed" : ""}${
            leftTab === "video" ? " is-video-mode" : ""
          }${isResizingPanel ? " is-resizing" : ""}`}
          style={{
            transform: leftPanelCollapsed ? `translateX(-${activePanelWidth}px)` : undefined,
          }}
        >
          <div
            className="trk-side-panel-card"
            style={{ width: `${activePanelWidth}px` }}
          >
            <div className="trk-panel-tabs">
              <button
                type="button"
                onClick={() => {
                  setLeftTab("trips");
                  setActiveVideoStream(null);
                }}
                className={`trk-tab-btn${leftTab === "trips" ? " is-active" : " trk-tab-icon"}`}
                title="Trips"
              >
                <svg
                  viewBox="0 0 20 20"
                  width="15"
                  height="15"
                  fill="none"
                  stroke={leftTab === "trips" ? "#234292" : "#ffffff"}
                  strokeWidth="1.6"
                >
                  <circle cx="5" cy="5.5" r="2.2" />
                  <circle cx="15" cy="14.5" r="2.2" />
                  <path d="M7.2 5.5h3.5a2.5 2.5 0 0 1 0 5H9.3a2.5 2.5 0 0 0 0 5h3.5" strokeLinecap="round" />
                </svg>
                {leftTab === "trips" && <span>Trips</span>}
              </button>
              <button type="button" className="trk-tab-btn trk-tab-icon" title="Vehicles">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                  <path d="M4 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a1.5 1.5 0 0 1-1 1.4V16a1 1 0 0 1-2 0v-1H7v1a1 1 0 0 1-2 0v-1.6A1.5 1.5 0 0 1 4 13V5zm2 1v4h8V6H6zm1 6.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm6 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" />
                </svg>
              </button>
              <button type="button" className="trk-tab-btn trk-tab-icon" title="Drivers">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                  <circle cx="10" cy="6.5" r="3" />
                  <path d="M4.5 16c0-2.8 2.5-4.5 5.5-4.5s5.5 1.7 5.5 4.5" />
                </svg>
              </button>
              <button type="button" className="trk-tab-btn trk-tab-icon" title="Students">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                  <circle cx="7" cy="7" r="2.3" />
                  <circle cx="13.5" cy="7.5" r="2" />
                  <path d="M3 15.5c0-2.2 1.8-3.6 4-3.6s4 1.4 4 3.6M11 15.5c0-1.6 1.2-2.8 3-2.8 1.5 0 3 1 3 2.8" />
                </svg>
              </button>
              <button type="button" className="trk-tab-btn trk-tab-icon" title="Checkpoints">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                  <rect x="3" y="3" width="6" height="6" rx="1" />
                  <rect x="11" y="3" width="6" height="6" rx="1" />
                  <rect x="3" y="11" width="6" height="6" rx="1" />
                  <rect x="11" y="11" width="6" height="6" rx="1" />
                </svg>
              </button>
              <button type="button" className="trk-tab-btn trk-tab-icon" title="Routes">
                <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                  <path d="M6 3h8a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm1.5 3.5h5M7.5 10h5M7.5 13.5h3.5" stroke="#234292" strokeWidth="1.2" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeftTab("video");
                  setSelectedTripId(null);
                  setCpDrawerOpen(false);
                }}
                className={`trk-tab-btn${leftTab === "video" ? " is-active" : " trk-tab-icon"}`}
                title="Video"
              >
                <Video
                  className="w-4 h-4"
                  style={{ color: leftTab === "video" ? "#2e972e" : "#ffffff" }}
                />
                {leftTab === "video" && <span>Video</span>}
              </button>
            </div>

            {leftTab === "trips" ? (
              <>

            {/* KPI Summary Strip (Live Counts from Fleet Data) */}
            <div className="trk-kpi-strip">
              {[
                { key: "running", count: tripKpiCounts.running, label: "Running", cls: "kpi-running" },
                { key: "completed", count: tripKpiCounts.completed, label: "Completed", cls: "kpi-completed" },
                { key: "upcoming", count: tripKpiCounts.upcoming, label: "Upcoming", cls: "kpi-upcoming" },
                { key: "fail", count: tripKpiCounts.fail, label: "Fail", cls: "kpi-fail" },
                { key: "all", count: tripKpiCounts.total, label: "Total", cls: "kpi-total" },
              ].map((k) => (
                <button
                  key={k.key}
                  type="button"
                  onClick={() => setActiveFilter(k.key)}
                  className={`trk-kpi-box ${k.cls}${activeFilter === k.key ? " is-active" : ""}`}
                >
                  <span className="trk-kpi-count">{k.count}</span>
                  <span className="trk-kpi-label">{k.label}</span>
                </button>
              ))}
            </div>

            {/* Search & Vector Toolbar (Search + Refresh + Filter + Sort A-Z) */}
            <div className="trk-search-bar">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  className="trk-search-input w-full pr-7"
                />
                <Search className="w-3.5 h-3.5 text-[#333] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <button
                type="button"
                className="trk-tool-btn"
                title="Refresh Trips"
                onClick={() => setSearchQuery("")}
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#333]" />
              </button>
              <button
                type="button"
                className="trk-tool-btn"
                title="Filter Trips"
                onClick={() => setActiveFilter("all")}
              >
                <Filter className="w-3.5 h-3.5 text-[#333]" />
              </button>
              <button
                type="button"
                className="trk-tool-btn"
                title="Sort A-Z"
                onClick={() => setSortAsc((prev) => !prev)}
              >
                <svg viewBox="0 0 20 20" width="15" height="15" fill="#333">
                  <path d="M5.5 4v11.5M5.5 15.5L3.3 13.3M5.5 15.5l2.2-2.2" stroke="#333" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                  <text x="10" y="9.5" fontSize="7.5" fontWeight="700">A</text>
                  <text x="10.2" y="16.5" fontSize="7.5" fontWeight="700">Z</text>
                </svg>
              </button>
            </div>

            {/* Table Header with Crisp Vector Icons */}
            <div className="trk-table-head">
              <div className="text-center">Trip</div>
              <div className="text-center">Vehicle</div>
              <div className="flex justify-center" title="Trip Type">
                <svg viewBox="0 0 16 16" width="13" height="13" fill="#444">
                  <circle cx="8.5" cy="3" r="1.5" />
                  <path d="M7.2 5.2l-1.5 3.3 1.8 1.2-.5 3.8h1.4l.7-4.3-1.2-1 .8-1.7 1.4 1.3h2.1V6.6h-1.6L9.1 5.2H7.2z" />
                </svg>
              </div>
              <div className="text-center" title="Visited"><span className="trk-hdr-badge bg-green">✓</span></div>
              <div className="text-center" title="Partial"><span className="trk-hdr-badge bg-orange">✓</span></div>
              <div className="text-center" title="Upcoming"><span className="trk-hdr-badge bg-amber">➜</span></div>
              <div className="text-center" title="Missed"><span className="trk-hdr-badge bg-red">✕</span></div>
              <div className="text-center" title="N/A"><span className="trk-hdr-badge bg-blue">◷</span></div>
              <div className="flex justify-center" title="Students">
                <svg viewBox="0 0 16 16" width="13" height="13" fill="#1a66cc">
                  <circle cx="8" cy="4.5" r="2.5" />
                  <path d="M3.5 13.5c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2" />
                </svg>
              </div>
              <div />
            </div>

            {/* Dynamic School -> Branch Group Headers + Trip Rows */}
            <div className="trk-rows-list">
              {filteredTrips.map((trip, rowIdx) => {
                const prevTrip = rowIdx > 0 ? filteredTrips[rowIdx - 1] : null;
                const showSchool = !prevTrip || prevTrip.school !== trip.school;
                const showBranch = showSchool || !prevTrip || prevTrip.branch !== trip.branch;
                return (
                  <Fragment key={trip.id}>
                    {showSchool && <div className="trk-group-row is-l1">{trip.school}</div>}
                    {showBranch && <div className="trk-group-row is-l2">{trip.branch}</div>}
                    <div
                      onClick={() => setSelectedTripId(trip.id)}
                      onMouseEnter={(e) =>
                        setHoveredTripTooltip({
                          name: trip.name,
                          sub: trip.sub,
                          x: e.clientX + 12,
                          y: e.clientY + 14,
                        })
                      }
                      onMouseMove={(e) =>
                        setHoveredTripTooltip((prev) =>
                          prev ? { ...prev, x: e.clientX + 12, y: e.clientY + 14 } : null
                        )
                      }
                      onMouseLeave={() => setHoveredTripTooltip(null)}
                      className={`trk-trip-row${selectedTripId === trip.id ? " is-selected" : ""}`}
                    >
                      <div className="trk-cell-trip">
                        <input
                          type="checkbox"
                          checked={selectedTripId === trip.id}
                          onChange={() => setSelectedTripId(trip.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <span className={`trk-status-dot is-${trip.status}`}>
                          {trip.status === "running" ? "●" : trip.status === "fail" ? "✕" : "➜"}
                        </span>
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <div className="trk-trip-name">
                            <span className="trk-trip-name-text">{trip.name}</span>
                            {trip.onTime && <span className="trk-ontime-pill">Start On Time</span>}
                          </div>
                          <div className="trk-trip-sub">{trip.sub}</div>
                        </div>
                      </div>

                      <div className="trk-cell-veh">
                        <span className={`trk-veh-dot ${trip.vehOnline ? "is-online" : "is-offline"}`} />
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <div className="trk-veh-name">{trip.vehicle}</div>
                          <div className="trk-veh-ts">{trip.timestamp}</div>
                        </div>
                      </div>

                      <div className="text-center">
                        <span className={`trk-type-circle is-${trip.type.toLowerCase()}`}>{trip.type}</span>
                      </div>

                      {trip.stats.map((val, idx) => (
                        <div key={idx} className={`trk-cell-stat ${val === 0 ? "is-zero" : statClasses[idx]}`}>
                          {val}
                        </div>
                      ))}

                      <div className="text-center text-muted-foreground text-[10px]">•••</div>
                    </div>
                  </Fragment>
                );
              })}
            </div>
              </>
            ) : (
              /* VIDEO MODULE LEFT PANEL: School -> Bus -> CH1 / CH2 */
              <>
                <div className="trk-kpi-strip">
                  {[
                    { key: "running", count: videoCounts.running, label: "Running", cls: "kpi-running" },
                    { key: "idle", count: videoCounts.idle, label: "Idle", cls: "kpi-upcoming" },
                    { key: "stopped", count: videoCounts.stopped, label: "Stopped", cls: "kpi-fail" },
                    { key: "inactive", count: videoCounts.inactive, label: "Inactive", cls: "kpi-completed" },
                    { key: "all", count: videoCounts.total, label: "Total", cls: "kpi-total" },
                  ].map((k) => (
                    <button
                      key={k.key}
                      type="button"
                      onClick={() => setVideoFilter(k.key)}
                      className={`trk-kpi-box ${k.cls}${videoFilter === k.key ? " is-active" : ""}`}
                    >
                      <span className="trk-kpi-count">{k.count}</span>
                      <span className="trk-kpi-label">{k.label}</span>
                    </button>
                  ))}
                </div>

                <div className="trk-search-bar">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={videoSearch}
                      onChange={(e) => setVideoSearch(e.target.value)}
                      placeholder="Search"
                      className="trk-search-input w-full pr-7"
                    />
                    <Search className="w-3.5 h-3.5 text-[#333] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <button
                    type="button"
                    className="trk-tool-btn"
                    title="Reset Search"
                    onClick={() => {
                      setVideoSearch("");
                      setVideoFilter("all");
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#333]" />
                  </button>
                  <button type="button" className="trk-tool-btn" title="Filter Video">
                    <Filter className="w-3.5 h-3.5 text-[#333]" />
                  </button>
                </div>

                <div className="trk-video-list">
                  {filteredVideoGroups.map((group) => (
                    <div key={group.school}>
                      <div className="trk-group-row is-l1 justify-between">
                        <span>{group.school}</span>
                        <span className="text-[10px] font-bold">[{group.buses.length}]</span>
                      </div>
                      <div className="trk-group-row is-l2 justify-between">
                        <span>{group.branch}</span>
                        <span className="text-[10px]">[{group.buses.length}]</span>
                      </div>

                      {group.buses.map((bus) => {
                        const dotCls =
                          bus.vehicleStatus === "running"
                            ? "bg-[#2e972e]"
                            : bus.vehicleStatus === "idle"
                            ? "bg-[#dbb239]"
                            : bus.vehicleStatus === "inactive"
                            ? "bg-[#3535ff]"
                            : "bg-[#e52626]";

                        return (
                          <div key={bus.id} className="trk-vbus-block">
                            <div className="trk-vbus-header">
                              <input type="checkbox" aria-label={bus.name} />
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotCls}`} />
                              <div className="min-w-0 flex-1">
                                <div className="text-[11px] font-bold text-[#234292] truncate">
                                  {bus.name}
                                </div>
                                <div className="text-[9.5px] text-[#666]">{bus.timestamp}</div>
                              </div>
                              <span
                                className={`trk-vdev-badge ${
                                  bus.hasVideoDevice ? "is-online" : "is-offline"
                                }`}
                                title={
                                  bus.hasVideoDevice
                                    ? "Video device online"
                                    : "No video device connected"
                                }
                              >
                                <Video className="w-3 h-3" />
                              </span>
                            </div>

                            {/* Indented CH1 / CH2 Rows */}
                            <div className="trk-vch-list">
                              {bus.channels.map((ch) => {
                                const isPlaying =
                                  activeVideoStream?.bus.id === bus.id &&
                                  activeVideoStream?.channel === ch;
                                return (
                                  <div
                                    key={ch}
                                    className={`trk-vch-row${isPlaying ? " is-playing" : ""}`}
                                  >
                                    <span className="trk-vch-label">{ch}</span>
                                    <div className="trk-vch-actions">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenVideoChannel(bus, ch)}
                                        className={`trk-vicon-btn ${
                                          bus.hasVideoDevice ? "is-green" : "is-red"
                                        }`}
                                        title={
                                          bus.hasVideoDevice
                                            ? `Open Live Video (${bus.name} - ${ch})`
                                            : "No video device connected (no action)"
                                        }
                                      >
                                        <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                                          <rect x="2" y="5" width="11" height="10" rx="1.8" />
                                          <path d="M13.5 8.5L18 5.8v8.4l-4.5-2.7V8.5z" />
                                        </svg>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenVideoChannel(bus, ch)}
                                        className={`trk-vicon-btn ${
                                          bus.hasVideoDevice ? "is-green" : "is-red"
                                        }`}
                                        title={
                                          bus.hasVideoDevice
                                            ? `Play Stream (${ch})`
                                            : "No video device connected"
                                        }
                                      >
                                        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                                          <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-1.8 4.8l5.2 3.2-5.2 3.2V6.8z" />
                                        </svg>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenVideoChannel(bus, ch)}
                                        className={`trk-vicon-btn ${
                                          bus.hasVideoDevice ? "is-green" : "is-red"
                                        }`}
                                        title={
                                          bus.hasVideoDevice
                                            ? `Video Playback (${ch})`
                                            : "No video device connected"
                                        }
                                      >
                                        <History className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        className="trk-vicon-btn is-neutral"
                                        title="Snapshot"
                                      >
                                        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                                          <path d="M7.2 4l-1.2 1.8H3.5A1.5 1.5 0 0 0 2 7.3v8.2A1.5 1.5 0 0 0 3.5 17h13a1.5 1.5 0 0 0 1.5-1.5V7.3a1.5 1.5 0 0 0-1.5-1.5H14L12.8 4H7.2zM10 8a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 10 8z" />
                                        </svg>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </>
            )}
            {/* Right-Edge Drag Resize Handle */}
            <div
              className="trk-panel-resize-edge"
              onMouseDown={handleStartPanelResize}
              title="Drag horizontally to expand panel width"
              aria-label="Resize panel horizontally"
            />
          </div>

          <button
            type="button"
            className="trk-collapse-handle"
            onClick={() => setLeftPanelCollapsed((p) => !p)}
            title="Toggle Trips Panel"
          >
            {leftPanelCollapsed ? "▶" : "◀"}
          </button>
        </section>

        {/* SmartBus Pale-Yellow Hover Tooltip for Full Trip Name */}
        {hoveredTripTooltip && (
          <div
            className="trk-hover-tooltip"
            style={{ left: `${hoveredTripTooltip.x}px`, top: `${hoveredTripTooltip.y}px` }}
          >
            <div className="font-semibold text-[#222]">{hoveredTripTooltip.name}</div>
            <div className="text-[#444]">{hoveredTripTooltip.sub}</div>
          </div>
        )}

        {/* Full Floating Map Controls Stack (Matches Original: », Search, 4-icon tools, +/-) */}
        <div className="trk-map-controls">
          {selectedTrip && (
            <button
              type="button"
              className="trk-ctrl-blue"
              onClick={handleCloseDrawer}
              title="Close Bus Info Panel"
            >
              »
            </button>
          )}

          <button type="button" className="trk-ctrl-btn trk-ctrl-single" title="Search Location">
            <svg viewBox="0 0 20 20" width="15" height="15" fill="#333333">
              <path d="M8.5 3a5.5 5.5 0 1 0 3.47 9.77l3.63 3.63 1.4-1.4-3.63-3.63A5.5 5.5 0 0 0 8.5 3zm0 2a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z" />
            </svg>
          </button>

          <div className="trk-ctrl-group">
            <button type="button" className="trk-ctrl-btn" title="Points of Interest">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="#444444">
                <path d="M10 2.2l2.3 4.8 5.2.7-3.8 3.7.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.7 5.2-.7L10 2.2z" />
              </svg>
            </button>
            <button type="button" className="trk-ctrl-btn" title="Draw / Measure">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="#444444">
                <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm3.6 4.4l-2 5.2-5.2 2 2-5.2 5.2-2z" />
                <circle cx="10" cy="10" r="1.2" fill="#ffffff" />
              </svg>
            </button>
            <button type="button" className="trk-ctrl-btn" title="Map Layers">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="#444444">
                <path d="M10 2.5L2.5 6.8 10 11l7.5-4.2L10 2.5zM2.5 10l7.5 4.2L17.5 10l-1.5-.8L10 12.6 4 9.2 2.5 10zm0 3.2L10 17.4l7.5-4.2-1.5-.8L10 15.8 4 12.4l-1.5.8z" />
              </svg>
            </button>
            <button type="button" className="trk-ctrl-btn" title="Nearby / Geofence">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="#234292">
                <path d="M10 2a5.5 5.5 0 0 0-5.5 5.5C4.5 11.7 10 18 10 18s5.5-6.3 5.5-10.5A5.5 5.5 0 0 0 10 2zm0 7.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
              </svg>
            </button>
          </div>

          <div className="trk-ctrl-group">
            <button type="button" className="trk-ctrl-btn" onClick={() => mapRef.current?.zoomIn()} title="Zoom In">+</button>
            <button type="button" className="trk-ctrl-btn" onClick={() => mapRef.current?.zoomOut()} title="Zoom Out">−</button>
          </div>
        </div>

        {/* Bottom-Right Legends & Scale */}
        <div className="trk-bottom-overlays">
          {selectedTrip && (
            <>
              <div className="trk-legend-pill">
                <span><i className="trk-sw sw-actual" /> Live (100.00%)</span>
                <span><i className="trk-sw sw-history" /> History (0.00%)</span>
              </div>
              <div className="trk-legend-pill">
                <span><i className="trk-sw sw-actual" /> Actual Path</span>
                <span><i className="trk-sw sw-history" /> History Path</span>
                <span><i className="trk-sw sw-defined" /> Defined Path</span>
                <span><i className="trk-sw sw-deviation" /> Route Deviation Path</span>
              </div>
            </>
          )}
          <div className="trk-scale-bar">
            <span>{scaleLabel}</span>
            <div className="trk-scale-bracket" />
          </div>
        </div>

        {/* Full-Width Bottom Checkpoint List Drawer */}
        {selectedTrip && cpDrawerOpen && (
          <section className="trk-cp-drawer">
            <div className="trk-cp-top">
              <div className="trk-cp-tabs">
                <button
                  type="button"
                  className={`trk-cp-tab${cpTab === "trips" ? " is-active" : ""}`}
                  onClick={() => setCpTab("trips")}
                >
                  Trips
                </button>
                <button
                  type="button"
                  className={`trk-cp-tab${cpTab === "student" ? " is-active" : ""}`}
                  onClick={() => setCpTab("student")}
                >
                  Student
                </button>
              </div>
              <div className="trk-cp-status-inline">
                <span className="trk-pill-soft-green">Running</span>
                <span className="text-[11px] text-muted-foreground">43 min ago</span>
                <span className="trk-pill-green">Start On Time</span>
              </div>
              <button
                type="button"
                className="trk-cp-close"
                onClick={() => setCpDrawerOpen(false)}
                title="Close Checkpoint Drawer"
              >
                ✕
              </button>
            </div>

            <div className="trk-cp-summary">
              <div className="flex items-center gap-5 text-[10.5px]">
                <div><strong>Estimated:</strong> {selectedTrip.estStart} → {selectedTrip.estEnd}</div>
                <div><strong>Actual:</strong> {selectedTrip.actualStart} → 11:33 AM</div>
              </div>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Visited 3</span>
                <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800">Partially Visited 1</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">Upcoming 6</span>
                <span className="px-2 py-0.5 rounded bg-yellow-400 text-slate-900">Distance {selectedTrip.distance}</span>
              </div>
            </div>

            <div className="trk-cp-table-wrap">
              {cpTab === "trips" ? (
                <table className="trk-cp-table">
                  <thead>
                    <tr>
                      <th>Index</th>
                      <th>Status</th>
                      <th>Checkpoint</th>
                      <th>Address</th>
                      <th>Arrival Time</th>
                      <th>Depart Time</th>
                      <th>Actual Halt</th>
                      <th>Student</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TRACKING_CHECKPOINTS.map((cp) => (
                      <tr
                        key={cp.index}
                        onClick={() => mapRef.current?.setView(cp.coords, 15, { animate: true })}
                      >
                        <td><strong>{cp.index}</strong></td>
                        <td>{cp.status}</td>
                        <td>{cp.name}</td>
                        <td>{cp.address}</td>
                        <td>{cp.arrival}</td>
                        <td>{cp.depart}</td>
                        <td>{cp.halt}</td>
                        <td><strong>{cp.students}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="trk-cp-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student Name</th>
                      <th>Checkpoint</th>
                      <th>Pickup Address</th>
                      <th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TRACKING_STUDENTS.map((st, idx) => (
                      <tr key={st.name}>
                        <td>{idx + 1}</td>
                        <td><strong>{st.name}</strong></td>
                        <td>{st.cp}</td>
                        <td>{st.addr}</td>
                        <td>
                          <span className={st.status === "Boarded" ? "trk-pill-green" : "trk-pill-amber"}>
                            {st.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* Floating Right-Side "Map + Video" Panel (Opens ONLY on Green Video Icon Click) */}
        {activeVideoStream && (
          <section className="trk-video-panel" aria-label="Map and Video Live Feed">
            <div className="trk-video-panel-header">
              <div className="flex items-end gap-1">
                <button
                  type="button"
                  onClick={() => setVideoViewMode("single")}
                  className={`trk-vtab${videoViewMode === "single" ? " is-active" : ""}`}
                >
                  <MapPin className="w-3.5 h-3.5 text-[#2e972e]" />
                  <span>Map + Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVideoViewMode("grid")}
                  className={`trk-vtab${videoViewMode === "grid" ? " is-active" : ""}`}
                  title="Multi-Camera Grid View"
                >
                  <Grid2x2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                className="trk-vclose"
                onClick={() => setActiveVideoStream(null)}
                title="Close Video Panel"
                aria-label="Close Video Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {videoViewMode === "single" ? (
              <div className="trk-video-stage">
                {/* Top Telemetry HUD Overlay */}
                <div className="trk-video-hud-top">
                  <div className="flex justify-between font-bold text-[11px]">
                    <span>
                      {activeVideoStream.bus.name.split(" - ")[0]} | {activeVideoStream.channel}
                    </span>
                    <span>
                      {activeVideoStream.bus.fps} | {activeVideoStream.bus.dataUsage} |{" "}
                      {activeVideoStream.bus.bitrate}
                    </span>
                  </div>
                  <div className="text-[10px] opacity-90 truncate mt-0.5">
                    {activeVideoStream.bus.address}
                  </div>
                  <div className="flex justify-between text-[10px] mt-0.5">
                    <span className="inline-flex items-center gap-1 text-[#76bf2c] font-semibold">
                      <span className="w-2 h-2 rounded-full bg-[#76bf2c] animate-pulse" />
                      Active
                    </span>
                    <span>{activeVideoStream.bus.resolution}</span>
                  </div>
                </div>

                {/* 4-Second Looping Bus Cabin Driver Dashcam Video */}
                <video
                  key={`${activeVideoStream.bus.id}-${activeVideoStream.channel}`}
                  src="/videos/cabin-driver-loop.mp4"
                  className="w-full h-full object-cover block"
                  autoPlay
                  loop
                  muted
                  playsInline
                />

                {/* Bottom Timestamp & GPS Overlay */}
                <div className="trk-video-hud-bottom">
                  <span>
                    {activeVideoStream.channel} &nbsp; {activeVideoStream.bus.timestamp}
                  </span>
                  <span>
                    {activeVideoStream.bus.coords[0].toFixed(4)}°N,{" "}
                    {activeVideoStream.bus.coords[1].toFixed(4)}°E
                  </span>
                </div>
              </div>
            ) : (
              <div className="trk-video-grid-stage">
                {["CH1 Front Cabin", "CH2 Passenger Seats", "CH3 Road View", "CH4 Entry Door"].map(
                  (cam) => (
                    <div key={cam} className="trk-vgrid-cell relative overflow-hidden">
                      <video
                        src="/videos/cabin-driver-loop.mp4"
                        className="absolute inset-0 w-full h-full object-cover opacity-80"
                        autoPlay
                        loop
                        muted
                        playsInline
                      />
                      <span className="trk-vgrid-label relative z-10 bg-black/55 px-1.5 py-0.5 rounded self-start">
                        {cam}
                      </span>
                      <span className="relative z-10 text-[10px] text-[#76bf2c] font-semibold bg-black/55 px-1.5 py-0.5 rounded self-start">
                        ● Live 25 fps
                      </span>
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        )}

        {/* Smooth Sliding Right-Side Bus & Trip Detail Drawer (Matches Original Screenshot) */}
        <aside className="trk-right-drawer" aria-label="Trip and Vehicle Details">
          {/* Exact Vector Header Bar: Location Pin tab + Cloud/OBD tab + Right Settings Gear */}
          <div className="trk-drawer-header">
            <div className="flex items-end gap-1">
              <button
                type="button"
                className={`trk-dtab${drawerTab === "overview" ? " is-active" : ""}`}
                onClick={() => setDrawerTab("overview")}
                title="Trip & Vehicle Overview"
              >
                <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                  <path d="M10 2.5a5 5 0 0 0-5 5c0 3.7 5 9.5 5 9.5s5-5.8 5-9.5a5 5 0 0 0-5-5zm0 6.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" />
                </svg>
              </button>
              <button
                type="button"
                className={`trk-dtab${drawerTab === "engine" ? " is-active" : ""}`}
                onClick={() => setDrawerTab("engine")}
                title="Engine Parameters (OBD/EV)"
              >
                <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                  <path d="M5.5 14h9a3 3 0 0 0 .4-5.97A4.5 4.5 0 0 0 6.2 7.2 3.2 3.2 0 0 0 5.5 14z" />
                </svg>
              </button>
            </div>
            <button
              type="button"
              className="trk-drawer-gear"
              title="Widget Settings"
              aria-label="Widget Settings"
            >
              <Settings className="w-3.5 h-3.5 text-white" />
            </button>
          </div>

          {selectedTrip && drawerTab === "overview" && (
            <div className="trk-drawer-scroll">
              {/* 1. Vehicle Card (With Yellow School Bus Photo + Tinted Status Strip + 5-Icon Bar) */}
              <div className="trk-detail-card">
                <div className="font-semibold text-[12px] text-[#222] mb-1">
                  {selectedTrip.vehicle}
                </div>

                {/* Yellow 3/4 School Bus Illustration */}
                <SchoolBusSvg />

                {/* Tinted Status Strip */}
                <div className="trk-status-strip">
                  <span className={selectedTrip.vehOnline ? "trk-pill-green" : "trk-pill-blue"}>
                    {selectedTrip.vehOnline ? "Running" : "InActive"}
                  </span>
                  <span className="text-[11px] font-semibold text-[#333] tabular-nums">
                    {selectedTrip.vehTime}
                  </span>
                </div>

                <div className="trk-kv">
                  <span>Current Trip</span>
                  <strong>{selectedTrip.currTrip}</strong>
                </div>

                <div className="trk-odo-row">
                  {selectedTrip.odometer.split("").map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </div>

                <div className="trk-kv">
                  <span>Driver</span>
                  <strong className="inline-flex items-center gap-1">
                    {selectedTrip.driver}
                    <Pencil className="w-2.5 h-2.5 text-[#555] cursor-pointer" />
                  </strong>
                </div>
                <div className="trk-kv">
                  <span>Mobile</span>
                  <strong>{selectedTrip.mobile}</strong>
                </div>
                <div className="trk-kv">
                  <span>Seat Capacity</span>
                  <strong>--</strong>
                </div>

                {/* 5-Icon Solid Filled Quick Action Bar */}
                <div className="trk-vehicle-action-bar">
                  <button type="button" title="Follow Vehicle">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M10 4.5C5.5 4.5 2 10 2 10s3.5 5.5 8 5.5 8-5.5 8-5.5-3.5-5.5-8-5.5zm0 8.5a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
                    </svg>
                  </button>
                  <button type="button" title="Share Live Location">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M14.5 2.5a2.5 2.5 0 1 0 2.1 3.8l-6.1 3.4a2.5 2.5 0 0 0 0 0.6l6.1 3.4a2.5 2.5 0 1 0-.9 1.6l-6.1-3.4a2.5 2.5 0 1 1 0-3.8l6.1-3.4a2.5 2.5 0 0 0 1.2-2.2z" />
                    </svg>
                  </button>
                  <button type="button" title="Navigate">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M17.8 2.2L2.5 8.8l5.8 2.4 2.4 5.8 7.1-14.8z" />
                    </svg>
                  </button>
                  <button type="button" title="Driver Info">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <circle cx="10" cy="6.2" r="3.2" />
                      <path d="M4 16.5c0-3 2.6-4.8 6-4.8s6 1.8 6 4.8H4z" />
                    </svg>
                  </button>
                  <button type="button" title="Rating / Feedback">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M2.5 9.5h3v7.5h-3V9.5zm4.5 0l3.2-6a1.5 1.5 0 0 1 2.7 1v3.5h3.2a1.4 1.4 0 0 1 1.3 1.8l-1.4 5.5A1.8 1.8 0 0 1 14.3 17H7V9.5z" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* 2. Complete Trip Info Card */}
              <div className="trk-detail-card">
                <div className="trk-card-head">
                  <span>Trip Info</span>
                  <span
                    className={
                      selectedTrip.status === "running"
                        ? "trk-pill-green"
                        : selectedTrip.status === "fail"
                        ? "trk-pill-red"
                        : "trk-pill-amber"
                    }
                  >
                    {selectedTrip.status.toUpperCase()}
                  </span>
                </div>
                <div className="trk-kv"><span>Trip Information</span><strong>{selectedTrip.name}</strong></div>
                {selectedTrip.onTime && (
                  <div className="trk-kv">
                    <span>Trip Start Status</span>
                    <span className="trk-pill-green">Start On Time</span>
                  </div>
                )}
                <div className="trk-kv"><span>Trip Type</span><strong>{selectedTrip.tripTypeLabel}</strong></div>
                <div className="trk-kv"><span>Driver</span><strong className="cursor-pointer">{selectedTrip.driver.slice(0, 10)}... ›</strong></div>
                <div className="trk-kv"><span>Attendant</span><strong className="cursor-pointer">Ravi Verma ›</strong></div>
                <div className="trk-kv"><span>Est Start</span><strong>{selectedTrip.estStart}</strong></div>
                <div className="trk-kv"><span>Est End</span><strong>{selectedTrip.estEnd}</strong></div>
                <div className="trk-kv"><span>Actual Start</span><strong>{selectedTrip.actualStart}</strong></div>
                <div className="trk-kv"><span>Actual End</span><strong>--</strong></div>
                <div className="trk-kv"><span>Trip Duration</span><strong>{selectedTrip.duration}</strong></div>
                <div className="trk-kv"><span>Total Distance</span><strong>{selectedTrip.distance}</strong></div>
                <div className="trk-kv"><span>Validity</span><strong>--</strong></div>
                <div className="trk-kv">
                  <span>Seat Utilisation</span>
                  <div className="flex flex-col items-end gap-0.5">
                    <strong className="text-[#1a66cc]">{selectedTrip.studentsTotal}</strong>
                    <span className="trk-under-limit-pill">Under limit</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="trk-card-footer-btn"
                  onClick={() => setCpDrawerOpen((p) => !p)}
                >
                  {cpDrawerOpen ? "▼ Hide Checkpoint List" : "▶ Show Checkpoint List"}
                </button>
              </div>

              {/* 3. Number Of Trips Card (With EST/ACT Timelines + Mini Bus Icon) */}
              {(() => {
                const vehicleTrips = LIVE_TRIPS_DATA.filter((t) => t.vehicle === selectedTrip.vehicle);
                return (
                  <div className="trk-detail-card">
                    <div
                      className="trk-card-head cursor-pointer"
                      onClick={() => setTripsListExpanded((p) => !p)}
                    >
                      <span>Number Of Trips &nbsp;<strong>{vehicleTrips.length}</strong></span>
                      {tripsListExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-[#444]" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-[#444]" />
                      )}
                    </div>

                    {tripsListExpanded && (
                      <div className="space-y-2">
                        {vehicleTrips.map((vt) => (
                          <div
                            key={vt.id}
                            className="trk-mini-trip"
                            onClick={() => setSelectedTripId(vt.id)}
                          >
                            <div className="flex justify-between items-center gap-1">
                              <strong className="text-[11px] text-[#222] truncate">{vt.name}</strong>
                              <span
                                className={
                                  vt.status === "running"
                                    ? "trk-pill-green shrink-0"
                                    : vt.status === "fail"
                                    ? "trk-pill-red shrink-0"
                                    : "trk-pill-amber shrink-0"
                                }
                              >
                                {vt.status.charAt(0).toUpperCase() + vt.status.slice(1)}
                              </span>
                            </div>
                            <div className="text-[9.5px] font-bold text-[#158a24] my-0.5">{vt.tripTypeLabel}</div>
                            <div className="trk-mini-tl">
                              <span><b className="text-[#1f5fd6]">EST</b> {vt.estStart.split(" ").slice(1).join(" ")}</span>
                              <span className="trk-tl-dots" />
                              <MiniBusIcon />
                              <span className="trk-tl-dots" />
                              <span>{vt.estEnd.split(" ").slice(1).join(" ")}</span>
                            </div>
                            <div className="trk-mini-tl">
                              <span><b className="text-[#1f5fd6]">ACT</b> {vt.actualStart === "--" ? "--" : vt.actualStart.split(" ").slice(1).join(" ")}</span>
                              <span className="trk-tl-dots" />
                              {vt.status === "running" && (
                                <>
                                  <MiniBusIcon />
                                  <span className="trk-tl-dots" />
                                </>
                              )}
                              <span>{vt.status === "running" ? vt.timestamp.split(" ").slice(1, 3).join(" ") : "--"}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 4. Student Attendance */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Student Attendance</span></div>
                <div className="trk-kv"><span>Total</span><strong>{selectedTrip.studentsTotal}</strong></div>
                <div className="trk-kv"><span className="text-emerald-700">Present</span><strong className="text-emerald-700">0</strong></div>
                <div className="trk-kv"><span className="text-red-600">Absent</span><strong className="text-red-600">0</strong></div>
              </div>

              {/* 5. Attendant Information */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Attendant Information</span></div>
                <div className="trk-kv"><span>Attendant</span><strong>Ravi Verma</strong></div>
                <div className="trk-kv"><span>RFID Number</span><strong>--</strong></div>
                <div className="trk-kv"><span>Mobile</span><strong>85675675</strong></div>
              </div>

              {/* 6. Location */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Location</span></div>
                <p className="text-[10px] text-slate-600 leading-snug mb-1">{selectedTrip.location}</p>
                <div className="text-[10px] font-semibold text-[#234292]">
                  {(livePositions[selectedTrip.id]?.coords[0] ?? selectedTrip.coords[0]).toFixed(5)},{" "}
                  {(livePositions[selectedTrip.id]?.coords[1] ?? selectedTrip.coords[1]).toFixed(5)}
                </div>
              </div>

              {/* 7. Today Activity */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Today Activity (313 km)</span></div>
                <div className="trk-kv"><span>Running</span><strong className="text-emerald-700">11:29 hrs</strong></div>
                <div className="trk-kv"><span>Idle</span><strong className="text-amber-600">00:01 hrs</strong></div>
                <div className="trk-kv"><span>Stop</span><strong className="text-red-600">00:00 hrs</strong></div>
                <div className="trk-kv"><span>Inactive</span><strong className="text-blue-600">00:00 hrs</strong></div>
                <div className="trk-kv"><span>Work Hour</span><strong>11:29 hrs</strong></div>
              </div>

              {/* 8. Fuel */}
              <div className="trk-detail-card text-center">
                <div className="trk-card-head"><span>Fuel</span></div>
                <div className="text-[14px] font-bold my-1">NA</div>
                <div className="text-[9.5px] text-slate-500">Due to 0 hrs idling</div>
              </div>

              {/* 9. Avg / Max Speed */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded p-2 text-center text-white bg-gradient-to-br from-[#2d73d2] to-[#1d4fa8]">
                  <div className="text-[9px] opacity-90">Avg Speed</div>
                  <div className="text-[11px] font-bold">{selectedTrip.avgSpeed}</div>
                </div>
                <div className="rounded p-2 text-center text-white bg-gradient-to-br from-[#f25f5c] to-[#d63031]">
                  <div className="text-[9px] opacity-90">Max Speed</div>
                  <div className="text-[11px] font-bold">{selectedTrip.maxSpeed}</div>
                </div>
              </div>

              {/* 10. Alert */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Alert</span><strong className="text-red-600">38 ›</strong></div>
                <div className="text-[9.5px] text-slate-700 space-y-1">
                  <div>Over Speed <span className="text-slate-400">• 18 min ago</span></div>
                  <div>Route deviated <span className="text-slate-400">• 39 min ago</span></div>
                </div>
              </div>

              {/* 11. Temperature */}
              <div className="rounded p-2.5 text-white text-[10px] font-semibold bg-gradient-to-br from-[#3c424d] to-[#262b33]">
                No Temperature Sensor Found
              </div>

              {/* 12–16. GPS, Network, ADAS, DMS */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>GPS &amp; Network</span></div>
                <div className="trk-kv"><span>Int Battery</span><strong>29.30</strong></div>
                <div className="trk-kv"><span>Satellite</span><strong>15</strong></div>
                <div className="trk-kv"><span>Ext Power</span><strong>1.00 V</strong></div>
                <div className="trk-kv"><span>GSM / Cell Id</span><strong>NA / 0</strong></div>
                <div className="trk-kv"><span>ADAS / DMS</span><strong>0 / 0</strong></div>
              </div>
            </div>
          )}

          {selectedTrip && drawerTab === "engine" && (
            <div className="trk-drawer-scroll">
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Engine Parameters (58)</span></div>
                {ENGINE_OBD_PARAMS.map(([k, v]) => (
                  <div key={k} className="trk-kv">
                    <span className="truncate max-w-[100px]" title={k}>{k}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
