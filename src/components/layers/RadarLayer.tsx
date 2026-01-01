import { Source, Layer } from "react-map-gl/mapbox";
import { useMemo, useState, useEffect, useRef } from "react";

interface RadarLayerProps {
  currentTime: Date;
  visible?: boolean;
}

// Missouri bounds [west, south, east, north] for the image overlay
const MISSOURI_BOUNDS: [number, number, number, number] = [
  -95.8, 35.9, -89.1, 40.7,
];

// Image coordinates: [top-left, top-right, bottom-right, bottom-left]
const IMAGE_COORDINATES: [[number, number], [number, number], [number, number], [number, number]] = [
  [MISSOURI_BOUNDS[0], MISSOURI_BOUNDS[3]], // top-left (west, north)
  [MISSOURI_BOUNDS[2], MISSOURI_BOUNDS[3]], // top-right (east, north)
  [MISSOURI_BOUNDS[2], MISSOURI_BOUNDS[1]], // bottom-right (east, south)
  [MISSOURI_BOUNDS[0], MISSOURI_BOUNDS[1]], // bottom-left (west, south)
];

// Convert local time (CST) to UTC timestamp string for radar API
const formatRadarTimestamp = (localTime: Date): string => {
  const utcYear = localTime.getUTCFullYear();
  const utcMonth = String(localTime.getUTCMonth() + 1).padStart(2, "0");
  const utcDay = String(localTime.getUTCDate()).padStart(2, "0");
  const utcHour = String(localTime.getUTCHours()).padStart(2, "0");
  const utcMinute = String(localTime.getUTCMinutes()).padStart(2, "0");
  return `${utcYear}${utcMonth}${utcDay}${utcHour}${utcMinute}`;
};

// Build historical radar URL using WMS with transparent background (proxied)
const buildRadarUrl = (timestamp: string): string => {
  // Format timestamp for WMS: YYYY-MM-DDTHH:MM:SSZ
  const year = timestamp.slice(0, 4);
  const month = timestamp.slice(4, 6);
  const day = timestamp.slice(6, 8);
  const hour = timestamp.slice(8, 10);
  const minute = timestamp.slice(10, 12);
  const wmsTime = `${year}-${month}-${day}T${hour}:${minute}:00Z`;

  // Use proxy to bypass CORS
  const baseUrl = "/api/radar/cgi-bin/wms/nexrad/n0q-t.cgi?";
  const params = [
    "SERVICE=WMS",
    "VERSION=1.1.1",
    "REQUEST=GetMap",
    "FORMAT=image/png",
    "TRANSPARENT=true",
    "LAYERS=nexrad-n0q-wmst",
    "WIDTH=1200",
    "HEIGHT=900",
    "SRS=EPSG:4326",
    "BBOX=-95.8,35.9,-89.1,40.7",
    `TIME=${wmsTime}`,
  ];
  return baseUrl + params.join("&");
};

// Round time to nearest interval (e.g., 15 minutes like Python code)
const roundToInterval = (time: Date, intervalMinutes: number): Date => {
  const rounded = new Date(time);
  const minutes = rounded.getMinutes();
  rounded.setMinutes(Math.floor(minutes / intervalMinutes) * intervalMinutes, 0, 0);
  return rounded;
};

// Preload image and return promise
const preloadImage = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(url);
    img.onerror = reject;
    img.src = url;
  });
};

export const RadarLayer = ({ currentTime, visible = true }: RadarLayerProps) => {
  const RADAR_INTERVAL = 15;

  // Track the currently displayed (loaded) radar URL
  const [displayedUrl, setDisplayedUrl] = useState<string | null>(null);
  const loadingUrlRef = useRef<string | null>(null);

  // Calculate the target radar URL based on current time
  const targetUrl = useMemo(() => {
    const roundedTime = roundToInterval(currentTime, RADAR_INTERVAL);
    const timestamp = formatRadarTimestamp(roundedTime);
    return buildRadarUrl(timestamp);
  }, [Math.floor(currentTime.getTime() / (RADAR_INTERVAL * 60 * 1000))]);

  // Preload new radar image when target changes
  useEffect(() => {
    if (targetUrl === displayedUrl || targetUrl === loadingUrlRef.current) {
      return; // Already displayed or loading
    }

    loadingUrlRef.current = targetUrl;

    preloadImage(targetUrl)
      .then((url) => {
        // Only update if this is still the URL we want
        if (loadingUrlRef.current === url) {
          setDisplayedUrl(url);
        }
      })
      .catch((err) => {
        console.error("[Radar] Failed to load:", err);
      });
  }, [targetUrl, displayedUrl]);

  // Initialize with first URL
  useEffect(() => {
    if (!displayedUrl && targetUrl) {
      preloadImage(targetUrl)
        .then(setDisplayedUrl)
        .catch(console.error);
    }
  }, []);

  if (!visible || !displayedUrl) return null;

  return (
    <Source
      id="radar-source"
      type="image"
      url={displayedUrl}
      coordinates={IMAGE_COORDINATES}
    >
      <Layer
        id="radar-layer"
        type="raster"
        paint={{
          "raster-opacity": 0.7,
          "raster-fade-duration": 0,
        }}
      />
    </Source>
  );
};
