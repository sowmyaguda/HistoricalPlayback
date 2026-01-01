import { Source, Layer } from "react-map-gl/mapbox";
import type { IncidentFeatureCollection, IncidentProperties } from "../../types";

interface IncidentLayerProps {
  data: IncidentFeatureCollection;
  visible?: boolean;
  selectedId?: string | null;
  onIncidentClick?: (properties: IncidentProperties, coordinates: number[]) => void;
}

export const IncidentLayer = ({
  data,
  visible = true,
  selectedId = null,
}: IncidentLayerProps) => {
  if (!visible || data.features.length === 0) return null;

  return (
    <Source id="incidents" type="geojson" data={data}>
      <Layer
        id="incident-circles"
        type="circle"
        paint={{
          "circle-radius": [
            "case",
            ["==", ["get", "id"], selectedId || ""],
            16,
            12,
          ],
          "circle-color": "#FFD700",
          "circle-opacity": 0.9,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#000000",
        }}
      />
    </Source>
  );
};
