import { useState, useCallback } from "react";
import Map, { Layer, Source } from "react-map-gl/mapbox";
import type { MapMouseEvent } from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import { RadarLayer, CrashLayer, JamsLayer, IncidentLayer } from "./layers";
import type {
  CrashFeatureCollection,
  JamFeatureCollection,
  IncidentFeatureCollection,
  SelectedFeature,
} from "../types";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

// Missouri center coordinates
const INITIAL_VIEW = {
  longitude: -91.8318,
  latitude: 37.9643,
  zoom: 6.5,
};

type MapStyleType = "dark" | "light" | "satellite";

const MAP_STYLES: Record<MapStyleType, string> = {
  dark: "mapbox://styles/mapbox/dark-v11",
  light: "mapbox://styles/mapbox/light-v11",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
};

interface MapViewProps {
  currentTime: Date;
  crashes: CrashFeatureCollection;
  jams: JamFeatureCollection;
  incidents: IncidentFeatureCollection;
  showRadar?: boolean;
  showCrashes?: boolean;
  showJams?: boolean;
  showIncidents?: boolean;
  mapStyle?: MapStyleType;
  onFeatureSelect?: (feature: SelectedFeature | null) => void;
}

export const MapView = ({
  currentTime,
  crashes,
  jams,
  incidents,
  showRadar = true,
  showCrashes = true,
  showJams = true,
  showIncidents = true,
  mapStyle = "dark",
  onFeatureSelect,
}: MapViewProps) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string>("grab");

  const handleClick = useCallback(
    (e: MapMouseEvent) => {
      const features = e.features;
      if (!features || features.length === 0) {
        setSelectedId(null);
        onFeatureSelect?.(null);
        return;
      }

      const feature = features[0];
      const props = feature.properties;
      const coords = feature.geometry.type === "Point"
        ? (feature.geometry as GeoJSON.Point).coordinates
        : (feature.geometry as GeoJSON.LineString).coordinates[0];

      setSelectedId(props?.id || null);

      if (feature.layer?.id?.includes("crash")) {
        onFeatureSelect?.({
          type: "crash",
          properties: props as any,
          coordinates: coords as number[],
        });
      } else if (feature.layer?.id?.includes("jam")) {
        onFeatureSelect?.({
          type: "jam",
          properties: props as any,
          coordinates: coords as number[],
        });
      } else if (feature.layer?.id?.includes("incident")) {
        onFeatureSelect?.({
          type: "incident",
          properties: props as any,
          coordinates: coords as number[],
        });
      }
    },
    [onFeatureSelect]
  );

  const handleMouseEnter = useCallback(() => {
    setCursor("pointer");
  }, []);

  const handleMouseLeave = useCallback(() => {
    setCursor("grab");
  }, []);

  return (
    <Map
      initialViewState={INITIAL_VIEW}
      style={{ width: "100%", height: "100%" }}
      mapStyle={MAP_STYLES[mapStyle]}
      mapboxAccessToken={MAPBOX_TOKEN}
      interactiveLayerIds={["crash-circles", "jam-lines", "incident-circles"]}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      cursor={cursor}
    >
      {/* Light overlay for satellite mode to brighten the imagery */}
      {mapStyle === "satellite" && (
        <Source
          id="satellite-overlay"
          type="geojson"
          data={{
            type: "Feature",
            geometry: {
              type: "Polygon",
              coordinates: [[[-180, -90], [180, -90], [180, 90], [-180, 90], [-180, -90]]],
            },
            properties: {},
          }}
        >
          <Layer
            id="satellite-brighten"
            type="fill"
            paint={{
              "fill-color": "#ffffff",
              "fill-opacity": 0.3,
            }}
          />
        </Source>
      )}

      {/* Radar layer - bottom */}
      <RadarLayer currentTime={currentTime} visible={showRadar} />

      {/* Jams layer */}
      <JamsLayer data={jams} visible={showJams} selectedId={selectedId} />

      {/* Incidents layer */}
      <IncidentLayer data={incidents} visible={showIncidents} selectedId={selectedId} />

      {/* Crashes layer - top */}
      <CrashLayer data={crashes} visible={showCrashes} selectedId={selectedId} />
    </Map>
  );
};
