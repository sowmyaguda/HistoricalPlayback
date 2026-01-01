import { Source, Layer } from "react-map-gl/mapbox";
import type { JamFeatureCollection, JamProperties } from "../../types";

interface JamsLayerProps {
  data: JamFeatureCollection;
  visible?: boolean;
  selectedId?: string | null;
  onJamClick?: (properties: JamProperties, coordinates: number[][]) => void;
}

export const JamsLayer = ({
  data,
  visible = true,
  selectedId = null,
}: JamsLayerProps) => {
  if (!visible || data.features.length === 0) return null;

  return (
    <Source id="jams" type="geojson" data={data}>
      {/* Main jam lines - thin red lines */}
      <Layer
        id="jam-lines"
        type="line"
        layout={{
          "line-cap": "round",
          "line-join": "round",
        }}
        paint={{
          "line-color": "#FF0000",
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            4, 2,
            8, 4,
            12, 6,
            16, 8,
          ],
          "line-opacity": 0.9,
        }}
      />
      {/* Selected highlight */}
      <Layer
        id="jam-selected"
        type="line"
        filter={["==", ["get", "id"], selectedId || ""]}
        paint={{
          "line-color": "#FFFFFF",
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            4, 6,
            8, 12,
            12, 18,
          ],
          "line-opacity": 1,
          "line-dasharray": [2, 2],
        }}
      />
    </Source>
  );
};
