import { 
    Map,
    setWorkerUrl,
 } from "maplibre-gl";

import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

export function restaurantMap(containerId = 'map') {
    const map = new Map({
        container: containerId,
            center: [107.45, -6.65],
            zoom: 8.3,
            style: {
                version: 8,
                sources: {
                    osm: {
                        type: 'raster',
                        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
                        tileSize: 256,
                        attribution: '© OpenStreetMap contributors'
                    }
                },
                layers: [
                    {
                        id: 'osm-layer',
                        type: 'raster',
                        source: 'osm'
                    }
                ]
            }
        });
}
    