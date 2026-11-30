import {
    Map,
    // Popup,
    NavigationControl,
    LngLatBounds,
    setWorkerUrl,
} from 'maplibre-gl';

import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

const GEOJSON_DAS_URL = '../../data/batas_das_citarum.geojson';
const GEOJSON_BANJIR_URL = '../../data/banjir_citarum_2026_timeseries.geojson';

const BULAN_CONFIG = [
    { period: '2026-01', label: 'Jan', fullLabel: 'Januari 2026', available: true },
    { period: '2026-02', label: 'Feb', fullLabel: 'Februari 2026', available: true },
    { period: '2026-03', label: 'Mar', fullLabel: 'Maret 2026', available: true },
    { period: '2026-04', label: 'Apr', fullLabel: 'April 2026', available: true },
    { period: '2026-05', label: 'Mei', fullLabel: 'Mei 2026', available: true },
    { period: '2026-06', label: 'Jun', fullLabel: 'Juni 2026', available: true },
    { period: '2026-07', label: 'Jul', fullLabel: 'Juli 2026', available: true },
    { period: '2026-08', label: 'Agu', fullLabel: 'Agustus 2026', available: true },
    { period: '2026-09', label: 'Sep', fullLabel: 'September 2026', available: true },
    { period: '2026-10', label: 'Okt', fullLabel: 'Oktober 2026', available: true },
    { period: '2026-11', label: 'Nov', fullLabel: 'November 2026', available: true },
    { period: '2026-12-tbu', label: 'Des (TBU)', fullLabel: 'Desember 2026 (To Be Updated)', available: false },
];

export function citarumMap(containerId = 'map') {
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

    map.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-right');

    let dataBanjirRaw = null;
    let floodChart = null;
    let seriesAreasHa = BULAN_CONFIG.map(() => null);

    const filterEl = document.getElementById('filter-periode');
    const toggleBanjirEl = document.getElementById('toggle-banjir');
    const toggleDasEl = document.getElementById('toggle-das');
    const statLuasEl = document.getElementById('stat-luas');
    const chartPanel = document.getElementById('chart-panel');
    const toggleChartBtn = document.getElementById('toggle-chart-btn');
    const chartCanvas = document.getElementById('floodTrendChart');

    function extendBoundsFromCoords(coords, bounds) {
        if (!Array.isArray(coords)) return;
        if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
            bounds.extend([coords[0], coords[1]]);
            return;
        }
        coords.forEach((item) => extendBoundsFromCoords(item, bounds));
    }

    function fitBoundsToDas(geojson) {
        const bounds = new LngLatBounds();
        const features = geojson.type === 'FeatureCollection'
            ? geojson.features || []
            : [geojson];

        features.forEach((feat) => {
            if (feat && feat.geometry && feat.geometry.coordinates) {
                extendBoundsFromCoords(feat.geometry.coordinates, bounds);
            }
        });

        if (!bounds.isEmpty()) {
            const isMobile = window.innerWidth <= 900;
            map.fitBounds(bounds, {
                padding: isMobile
                    ? { top: 220, bottom: 180, left: 24, right: 24 }
                    : { top: 32, bottom: 175, left: 345, right: 275 },
                duration: 0
            });
        }
    }

    function hitungLuasPeriode(periode) {
        if (!dataBanjirRaw) return 0;
        const fiturTersaring = (dataBanjirRaw.features || []).filter((feat) => {
            return feat.properties && feat.properties.periode === periode;
        });
        return fiturTersaring.reduce((acc, feat) => {
            const luas = Number(feat.properties && feat.properties.luas_ha) || 0;
            return acc + luas;
        }, 0);
    }

    function getPointColors(selectedPeriod) {
        return BULAN_CONFIG.map((cfg) => {
            if (!cfg.available) return '#94a3b8';
            return cfg.period === selectedPeriod ? '#ff6b00' : '#0055ff';
        });
    }

    function getPointRadii(selectedPeriod) {
        return BULAN_CONFIG.map((cfg) => {
            if (!cfg.available) return 3;
            return cfg.period === selectedPeriod ? 6.5 : 3.5;
        });
    }

    function initOrUpdateChart(selectedPeriod) {
        if (!chartCanvas || !window.Chart) return;

        seriesAreasHa = BULAN_CONFIG.map((cfg) => {
            if (!cfg.available) return null;
            return Number(hitungLuasPeriode(cfg.period).toFixed(2));
        });

        if (!floodChart) {
            floodChart = new window.Chart(chartCanvas, {
                type: 'line',
                data: {
                    labels: BULAN_CONFIG.map((cfg) => cfg.label),
                    datasets: [
                        {
                            label: 'Estimasi Luas (ha)',
                            data: seriesAreasHa,
                            borderColor: '#0055ff',
                            backgroundColor: 'rgba(0, 102, 255, 0.14)',
                            borderWidth: 2.2,
                            fill: true,
                            tension: 0.3,
                            spanGaps: false,
                            pointBackgroundColor: getPointColors(selectedPeriod),
                            pointBorderColor: '#ffffff',
                            pointBorderWidth: 1.5,
                            pointRadius: getPointRadii(selectedPeriod),
                            pointHoverRadius: 7,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: 'index',
                        intersect: false,
                    },
                    onClick: (_event, elements) => {
                        if (!elements.length || !filterEl) return;
                        const idx = elements[0].index;
                        const cfg = BULAN_CONFIG[idx];
                        if (!cfg || !cfg.available) return;

                        filterEl.value = cfg.period;
                        applyPeriodeFilter(cfg.period);
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                title: (items) => {
                                    const cfg = BULAN_CONFIG[items[0].dataIndex];
                                    return cfg ? cfg.fullLabel : '';
                                },
                                label: (item) => {
                                    if (item.raw === null || item.raw === undefined) {
                                        return ' Data belum tersedia (To Be Updated)';
                                    }
                                    return ` Estimasi Luas: ${Number(item.raw).toLocaleString('id-ID', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })} ha`;
                                },
                            },
                        },
                    },
                    scales: {
                        x: {
                            grid: { display: false },
                            ticks: {
                                color: '#1e293b',
                                font: { size: 11, weight: '600' },
                            },
                        },
                        y: {
                            beginAtZero: true,
                            grid: { color: 'rgba(15, 23, 42, 0.08)' },
                            ticks: {
                                color: '#334155',
                                font: { size: 10.5 },
                                callback: (val) => `${Number(val).toLocaleString('id-ID')} ha`,
                            },
                        },
                    },
                },
            });
        } else {
            floodChart.data.datasets[0].data = seriesAreasHa;
            floodChart.data.datasets[0].pointBackgroundColor = getPointColors(selectedPeriod);
            floodChart.data.datasets[0].pointRadius = getPointRadii(selectedPeriod);
            floodChart.update();
        }
    }

    function updateSummary(periodeDipilih) {
        if (!dataBanjirRaw) return;

        const cfg = BULAN_CONFIG.find((item) => item.period === periodeDipilih);
        if (cfg && !cfg.available) {
            if (statLuasEl) {
                statLuasEl.textContent = 'To Be Updated';
            }
            return;
        }

        const totalHa = hitungLuasPeriode(periodeDipilih);
        if (statLuasEl) {
            statLuasEl.textContent = `${totalHa.toFixed(2)} ha`;
        }
    }

    function applyPeriodeFilter(periodeDipilih) {
        if (map.getLayer('banjir-fill')) {
            const cfg = BULAN_CONFIG.find((item) => item.period === periodeDipilih);
            const filterExpr = cfg && !cfg.available
                ? ['==', ['get', 'periode'], '__NONE__']
                : ['==', ['get', 'periode'], periodeDipilih];

            map.setFilter('banjir-fill', filterExpr);
            map.setFilter('banjir-outline', filterExpr);
        }

        updateSummary(periodeDipilih);

        if (floodChart) {
            floodChart.data.datasets[0].pointBackgroundColor = getPointColors(periodeDipilih);
            floodChart.data.datasets[0].pointRadius = getPointRadii(periodeDipilih);
            floodChart.update();
        }
    }

    function syncLayerVisibility() {
        const banjirVis = toggleBanjirEl && toggleBanjirEl.checked ? 'visible' : 'none';
        const dasVis = toggleDasEl && toggleDasEl.checked ? 'visible' : 'none';

        ['banjir-fill', 'banjir-outline'].forEach((id) => {
            if (map.getLayer(id)) {
                map.setLayoutProperty(id, 'visibility', banjirVis);
            }
        });

        ['das-citarum-fill', 'das-citarum-line'].forEach((id) => {
            if (map.getLayer(id)) {
                map.setLayoutProperty(id, 'visibility', dasVis);
            }
        });
    }

    if (toggleChartBtn && chartPanel) {
        toggleChartBtn.addEventListener('click', () => {
            const collapsed = chartPanel.classList.toggle('is-collapsed');
            toggleChartBtn.textContent = collapsed ? 'Tampilkan Grafik Tren' : 'Sembunyikan Grafik';
            toggleChartBtn.setAttribute('aria-expanded', String(!collapsed));
        });
    }

    map.on('load', async () => {
        try {
            const resDas = await fetch(GEOJSON_DAS_URL);
            if (!resDas.ok) {
                throw new Error(`Gagal memuat ${GEOJSON_DAS_URL} (status ${resDas.status})`);
            }
            const dasGeojson = await resDas.json();

            map.addSource('das-citarum', {
                type: 'geojson',
                data: dasGeojson
            });

            map.addLayer({
                id: 'das-citarum-fill',
                type: 'fill',
                source: 'das-citarum',
                paint: {
                    'fill-color': '#222222',
                    'fill-opacity': 0.04
                }
            });

            map.addLayer({
                id: 'das-citarum-line',
                type: 'line',
                source: 'das-citarum',
                paint: {
                    'line-color': '#222222',
                    'line-width': 2
                }
            });

            fitBoundsToDas(dasGeojson);
        } catch (err) {
            console.error(err);
        }

        try {
            const resBanjir = await fetch(GEOJSON_BANJIR_URL);
            if (!resBanjir.ok) {
                throw new Error(`Gagal memuat ${GEOJSON_BANJIR_URL} (status ${resBanjir.status})`);
            }
            dataBanjirRaw = await resBanjir.json();

            map.addSource('banjir-citarum', {
                type: 'geojson',
                data: dataBanjirRaw
            });

            map.addLayer({
                id: 'banjir-fill',
                type: 'fill',
                source: 'banjir-citarum',
                paint: {
                    'fill-color': '#0066ff',
                    'fill-opacity': 0.55
                }
            });

            map.addLayer({
                id: 'banjir-outline',
                type: 'line',
                source: 'banjir-citarum',
                paint: {
                    'line-color': '#003db8',
                    'line-width': 1
                }
            });

            map.on('click', 'banjir-fill', (e) => {
                const feature = e.features && e.features[0];
                if (!feature) return;

                const props = feature.properties || {};
                const luasFmt = Number(props.luas_ha || 0).toFixed(2);

                // new Popup()
                //     .setLngLat(e.lngLat)
                //     .setHTML(
                //         `<strong>Periode:</strong> ${props.periode || '-'}<br>` +
                //         `<strong>Estimasi Luas:</strong> ${luasFmt} ha`
                //     )
                //     .addTo(map);
            });

            map.on('mouseenter', 'banjir-fill', () => {
                map.getCanvas().style.cursor = 'pointer';
            });

            map.on('mouseleave', 'banjir-fill', () => {
                map.getCanvas().style.cursor = '';
            });

            const initialPeriode = filterEl ? filterEl.value : '2026-11';
            initOrUpdateChart(initialPeriode);
            applyPeriodeFilter(initialPeriode);
            syncLayerVisibility();
        } catch (err) {
            console.error(err);
            if (statLuasEl) statLuasEl.textContent = 'Gagal load';
        }
    });

    if (filterEl) {
        filterEl.addEventListener('change', (e) => {
            applyPeriodeFilter(e.target.value);
        });
    }

    if (toggleBanjirEl) {
        toggleBanjirEl.addEventListener('change', syncLayerVisibility);
    }

    if (toggleDasEl) {
        toggleDasEl.addEventListener('change', syncLayerVisibility);
    }

    return map;
}

citarumMap('map');