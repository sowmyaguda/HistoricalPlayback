import { Source, Layer } from "react-map-gl/mapbox";
import type { CrashFeatureCollection, CrashProperties } from "../../types";

interface CrashLayerProps {
  data: CrashFeatureCollection;
  visible?: boolean;
  selectedId?: string | null;
  onCrashClick?: (properties: CrashProperties, coordinates: number[]) => void;
}

export const CrashLayer = ({
  data,
  visible = true,
  selectedId = null,
}: CrashLayerProps) => {
  if (!visible || data.features.length === 0) return null;

  return (
    <Source id="crashes" type="geojson" data={data}>
      <Layer
        id="crash-circles"
        type="circle"
        paint={{
          "circle-radius": [
            "case",
            ["==", ["get", "id"], selectedId || ""],
            18,
            14,
          ],
          "circle-color": "#FF0000",
          "circle-opacity": 0.9,
          "circle-stroke-width": 3,
          "circle-stroke-color": "#FFFFFF",
        }}
      />
    </Source>
  );
};
