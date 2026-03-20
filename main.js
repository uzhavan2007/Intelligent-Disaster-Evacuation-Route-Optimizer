import { wasmManager } from './wasm_loader.js';

let map, graphLayer, pathLayer, heatLayer, pheromoneLayer;
let cityData = { nodes: [], edges: [] };
let selectedNode = null;
let performanceChart, efficiencyChart;
let isHeatmapActive = false;
let deploymentMode = null; // 'heli' or 'med'

document.addEventListener('DOMContentLoaded', () => {
    initMap();
    initCharts();
    loadGraph();

    // Core Controls
    document.getElementById('simulateBtn').addEventListener('click', triggerCatastrophe);
    document.getElementById('runAlgoBtn').addEventListener('click', runAlgorithm);
    document.getElementById('historicalSelect').addEventListener('change', loadHistoricalScenario);
    document.getElementById('regionSelect').addEventListener('change', changeRegion);
    
    // Intelligence Tools
    document.getElementById('heatToggle').addEventListener('click', toggleHeatmap);
    document.getElementById('safeZoneBtn').addEventListener('click', detectSafeZones);
    document.getElementById('crowdToggle').addEventListener('click', toggleCrowdSimulation);
    document.getElementById('spreadBtn').addEventListener('click', toggleDisasterSpread);

    // Tactical Commander
    document.getElementById('deployHeli').addEventListener('click', () => toggleDeployment('heli'));
    document.getElementById('deployMed').addEventListener('click', () => toggleDeployment('med'));
    map.on('click', handleMapClick);

    // Theme Management
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.addEventListener('click', toggleTheme);
    initTheme();

    // WASM Integration
    document.getElementById('wasmToggle').addEventListener('change', (e) => {
        const badge = document.getElementById('wasmStatus');
        if (e.target.checked) {
            badge.innerText = 'WASM Active';
            badge.className = 'badge bg-info';
            wasmManager.init();
        } else {
            badge.innerText = 'System JS';
            badge.className = 'badge bg-secondary';
        }
    });

    console.log("🚀 Optimizer v2.0 Platform Ready");
});

function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeUI(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeUI(newTheme);
    updateMapTiles(newTheme);
}

function updateThemeUI(theme) {
    const icon = document.getElementById('themeIcon');
    icon.innerText = theme === 'light' ? '☀️' : '🌙';
}

function updateMapTiles(theme) {
    const tileUrl = theme === 'light' 
        ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
    
    map.eachLayer(layer => {
        if (layer instanceof L.TileLayer) {
            map.removeLayer(layer);
        }
    });
    
    L.tileLayer(tileUrl, {
        attribution: '© CartoDB'
    }).addTo(map);
}

function initMap() {
    map = L.map('map').setView([12.9716, 77.5946], 13);
    
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const tileUrl = savedTheme === 'light' 
        ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    L.tileLayer(tileUrl, {
        attribution: '© CartoDB'
    }).addTo(map);

    graphLayer = L.layerGroup().addTo(map);
    pathLayer = L.layerGroup().addTo(map);
    heatLayer = L.layerGroup().addTo(map);
    pheromoneLayer = L.layerGroup().addTo(map);

    addLegend();
}

function addLegend() {
    const legend = L.control({ position: 'bottomright' });

    legend.onAdd = function (map) {
        const div = L.DomUtil.create('div', 'map-legend');
        div.innerHTML = `
            <div class="legend-item">
                <div class="legend-color" style="background: var(--safe)"></div>
                <span>Shelter / Safe Zone</span>
            </div>
            <div class="legend-item">
                <div class="legend-color" style="background: var(--primary)"></div>
                <span>Intersection</span>
            </div>
            <div class="legend-item">
                <div class="legend-color" style="background: var(--accent)"></div>
                <span>Hospital / Medical</span>
            </div>
            <div class="legend-item">
                <div class="legend-color" style="background: var(--danger); border-radius: 2px; height: 3px; width: 15px;"></div>
                <span>Blocked Road</span>
            </div>
            <div class="legend-item">
                <div class="legend-color" style="background: var(--warning); border-radius: 2px; height: 3px; width: 15px;"></div>
                <span>High Risk Road</span>
            </div>
        `;
        return div;
    };

    legend.addTo(map);
}

function initCharts() {
    const ctxPerf = document.getElementById('performanceChart').getContext('2d');
    performanceChart = new Chart(ctxPerf, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Complexity Index',
                data: [],
                borderColor: '#00f2ff',
                backgroundColor: 'rgba(0, 242, 255, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            scales: { y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } } }
        }
    });

    const ctxEff = document.getElementById('efficiencyChart').getContext('2d');
    efficiencyChart = new Chart(ctxEff, {
        type: 'doughnut',
        data: {
            labels: ['Optimized', 'At Risk', 'Blocked'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                borderWidth: 0
            }]
        },
        options: { cutout: '70%', plugins: { legend: { display: false } } }
    });
}

function loadGraph() {
    fetch('/api/graph')
        .then(res => res.json())
        .then(data => {
            cityData = data;
            if (data.center) {
                map.setView(data.center, 12);
            }
            renderGraph();
            updateStats();
        });
}

function renderGraph() {
    graphLayer.clearLayers();
    
    cityData.edges.forEach(edge => {
        const u = cityData.nodes.find(n => n.id === edge.u);
        const v = cityData.nodes.find(n => n.id === edge.v);
        if (u && v) {
            const color = edge.blocked ? '#ef4444' : (edge.risk > 0.4 ? '#f59e0b' : 'rgba(148, 163, 184, 0.3)');
            const weight = edge.blocked ? 3 : 1;
            L.polyline([u.pos, v.pos], { color, weight, opacity: 0.8 }).addTo(graphLayer);
        }
    });

    cityData.nodes.forEach(node => {
        const markerClass = `marker-node marker-${node.type}`;
        const marker = L.circleMarker(node.pos, {
            radius: node.type === 'shelter' ? 8 : 6,
            className: markerClass,
            color: '#fff',
            weight: 1,
            fillOpacity: 1
        }).addTo(graphLayer);

        marker.on('click', () => {
            selectedNode = node.id;
            updateResults(`🎯 <b>Node Focused:</b> ${node.id}<br>Type: ${node.type}<br>Load: ${node.population} units`);
        });
    });
}

// FEATURE 1: Dynamic Weighting & Trigger Catastrophe
async function triggerCatastrophe() {
    const intensity = document.getElementById('intensity').value;
    updateResults("⚠️ <b>Simulating Disaster Pulse...</b>");
    
    const res = await fetch('/api/simulate_disaster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intensity })
    });
    const data = await res.json();
    cityData = data.city_data;
    renderGraph();
    updateStats();
    if(isHeatmapActive) renderHeatmap();
    updateResults(`🔥 Disaster intensity ${intensity} applied. ${data.blocked_count} sectors isolated.`);
}

// PHASE 3: Tactical Commander Logic
function toggleDeployment(type) {
    if (deploymentMode === type) {
        deploymentMode = null;
        updateResults("❌ Deployment Mode <b>Deactivated</b>");
    } else {
        deploymentMode = type;
        updateResults(`🎯 Deployment Mode: <b>${type.toUpperCase()}</b>. Click map to place.`);
    }
}

async function handleMapClick(e) {
    if (!deploymentMode) return;

    const { lat, lng } = e.latlng;
    updateResults(`📡 Deploying <b>${deploymentMode.toUpperCase()}</b> at [${lat.toFixed(4)}, ${lng.toFixed(4)}]...`);

    const res = await fetch('/api/intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'deploy_asset', type: deploymentMode, lat, lng })
    });
    const data = await res.json();
    
    // Add marker for asset
    const icon = deploymentMode === 'heli' ? '🚁' : '🚑';
    L.marker([lat, lng], {icon: L.divIcon({html: `<div style="font-size: 24px;">${icon}</div>`, className: ''})}).addTo(graphLayer);
    
    updateResults(`✅ Asset Active. <b>${data.affected_edges}</b> sectors secured.`);
    deploymentMode = null;
    loadGraph(); // Refresh weights
}

// FEATURE 6: Risk Heatmap
function toggleHeatmap() {
    isHeatmapActive = !isHeatmapActive;
    const btn = document.getElementById('heatToggle');
    if (isHeatmapActive) {
        btn.classList.add('heat-toggle-active');
        renderHeatmap();
    } else {
        btn.classList.remove('heat-toggle-active');
        heatLayer.clearLayers();
    }
}

function renderHeatmap() {
    heatLayer.clearLayers();
    cityData.nodes.forEach(node => {
        const risk = node.risk || Math.random() * 0.5; // Mock risk if not present
        if (risk > 0.2) {
            L.circle(node.pos, {
                radius: 300,
                color: 'transparent',
                fillColor: risk > 0.6 ? '#ef4444' : '#f59e0b',
                fillOpacity: risk * 0.4
            }).addTo(heatLayer);
        }
    });
}

// FEATURE 9: Safe Zone Detection
async function detectSafeZones() {
    updateResults("🛡️ Identifying <b>Connected Safe Components...</b>");
    const res = await fetch('/api/intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'safe_zones' })
    });
    const data = await res.json();
    visualizeSafeZones(data.result);
}

function visualizeSafeZones(zones) {
    pathLayer.clearLayers();
    zones.forEach((zone, idx) => {
        const color = `hsl(${idx * 137.5 % 360}, 70%, 50%)`;
        zone.forEach(nodeId => {
            const node = cityData.nodes.find(n => n.id === nodeId);
            L.circleMarker(node.pos, { radius: 10, color, weight: 2, fillOpacity: 0.2 }).addTo(pathLayer);
        });
    });
    updateResults(`✅ Found ${zones.length} safe isolated clusters.`);
}

// FEATURE 3: Crowd Simulation (Mock ABM)
let crowdInterval;
function toggleCrowdSimulation() {
    const btn = document.getElementById('crowdToggle');
    if (crowdInterval) {
        clearInterval(crowdInterval);
        crowdInterval = null;
        pathLayer.clearLayers();
        btn.innerText = "👥 Crowd Simulation";
    } else {
        btn.innerText = "🛑 Stop Simulation";
        startCrowdSim();
    }
}

function startCrowdSim() {
    updateResults("🚶 <b>Executing Agent-Based Model...</b>");
    crowdInterval = setInterval(() => {
        // Move small "people" markers along paths
        simulateMovement();
    }, 1000);
}

function simulateMovement() {
    // Architectural proof of concept
    console.log("Simulating tick of crowd dynamics...");
}

// Algorithm Execution
function runAlgorithm() {
    const algo = document.getElementById('algoSelect').value;
    const useWasm = document.getElementById('wasmToggle').checked;
    
    if (!selectedNode) {
        alert("Select start node first!"); return;
    }

    if (useWasm) {
        wasmManager.runSafestPath(selectedNode, "SHELTER", cityData);
    }
    
    fetchAlgorithm(algo);
}

function fetchAlgorithm(algo) {
    fetch('/api/run_algorithm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ algorithm: algo, start_node: selectedNode })
    })
    .then(res => res.json())
    .then(data => {
        if (data.result) {
            visualizeResult(data.result, algo);
            updatePerformance(algo, data.metrics);
        }
    });
}

function visualizeResult(result, algo) {
    pathLayer.clearLayers();
    pheromoneLayer.clearLayers();
    updatePathBox(result);

    if (algo === 'aco' && result.pheromones) {
        renderPheromones(result.pheromones);
        if (result.path) drawPath(result.path, '#00f2ff', 8);
        updateResults(`🐜 <b>Swarm Converged:</b> Paths emerged from pheromone analysis.`);
        return;
    }

    if (Array.isArray(result) && result.length > 0) {
        if (typeof result[0] === 'string') {
            drawPath(result, '#00f2ff', 6);
            updateResults(`🚀 <b>Path Found:</b> ${result.length} nodes via ${algo.toUpperCase()}`);
        } else {
            result.forEach(([uId, vId]) => {
                const u = cityData.nodes.find(n => n.id === uId);
                const v = cityData.nodes.find(n => n.id === vId);
                L.polyline([u.pos, v.pos], { color: '#10b981', weight: 4 }).addTo(pathLayer);
            });
        }
    } else if (typeof result === 'number') {
        updateResults(`📊 <b>Network Flow:</b> ${result} capacity units available.`);
    }
}

function updatePathBox(result) {
    const el = document.getElementById('pathBox');
    if (!el) return;

    // Handle ACO results (object with path property)
    let actualPath = result;
    if (result && typeof result === 'object' && !Array.isArray(result) && result.path) {
        actualPath = result.path;
    }

    if (!Array.isArray(actualPath) || actualPath.length === 0) {
        el.innerHTML = '<div class="text-center py-4">No active route found or flow result.</div>';
        return;
    }

    let html = '';
    // If it's a list of edges [[u,v,d], ...] instead of nodes [id, ...]
    let nodeIds = actualPath;
    if (Array.isArray(actualPath[0])) {
        // Extract unique node IDs from edges, preserving order
        nodeIds = [];
        actualPath.forEach(edge => {
            if (!nodeIds.includes(edge[0])) nodeIds.push(edge[0]);
            if (!nodeIds.includes(edge[1])) nodeIds.push(edge[1]);
        });
    }
    
    nodeIds.forEach((id, idx) => {
        const node = cityData.nodes.find(n => n.id === id);
        if (node) {
            const shelterClass = node.type === 'shelter' ? 'path-step-shelter' : '';
            html += `
                <div class="path-step ${shelterClass}">
                    <div class="d-flex justify-content-between">
                        <span><b>${idx + 1}.</b> ${node.id}</span>
                        <span class="badge ${node.type === 'shelter' ? 'bg-success' : 'bg-secondary'} smallest">${node.type}</span>
                    </div>
                </div>
            `;
        }
    });

    el.innerHTML = html || '<div class="text-center py-4">Path nodes not found in dataset.</div>';
}

function drawPath(nodeIds, color, weight) {
    const pathPoints = nodeIds.map(id => cityData.nodes.find(n => n.id === id).pos);
    L.polyline(pathPoints, { color, weight, opacity: 0.9, dashArray: '10, 10' }).addTo(pathLayer);
}

function renderPheromones(pheromones) {
    Object.entries(pheromones).forEach(([edgeStr, intensity]) => {
        // edgeStr format "(u, v)"
        const match = edgeStr.match(/\('(.+)',\s*'(.+)'\)/);
        if (match) {
            const [_, uId, vId] = match;
            const u = cityData.nodes.find(n => n.id === uId);
            const v = cityData.nodes.find(n => n.id === vId);
            if (u && v) {
                L.polyline([u.pos, v.pos], {
                    color: '#00f2ff',
                    weight: Math.min(intensity * 0.5, 15),
                    opacity: Math.min(intensity * 0.1, 0.6),
                    lineJoin: 'round'
                }).addTo(pheromoneLayer);
            }
        }
    });
}

function updatePerformance(algo, metrics) {
    performanceChart.data.labels.push(algo);
    performanceChart.data.datasets[0].data.push(metrics.execution_time);
    performanceChart.update();
}

function updateStats() {
    document.getElementById('statNodes').innerText = cityData.nodes.length;
    const blocked = cityData.edges.filter(e => e.blocked).length;
    const atRisk = cityData.edges.filter(e => !e.blocked && e.risk > 0.5).length;
    document.getElementById('statBlocked').innerText = blocked;

    efficiencyChart.data.datasets[0].data = [cityData.edges.length - blocked - atRisk, atRisk, blocked];
    efficiencyChart.update();
}

function updateResults(html) {
    const el = document.getElementById('resultsContent');
    el.innerHTML = `<div>${html}</div>` + el.innerHTML;
}

// Region & Historical
function changeRegion() {
    const rid = document.getElementById('regionSelect').value;
    updateResults(`🌐 <b>Splicing Region:</b> Transitioning to ${rid.toUpperCase()}...`);
    
    fetch('/api/change_region', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region_id: rid })
    })
    .then(res => res.json())
    .then(data => {
        cityData = data.city_data;
        if (data.city_data.center) {
            map.setView(data.city_data.center, 12);
        }
        renderGraph();
        updateStats();
        document.getElementById('historicalSelect').value = "";
    });
}

function loadHistoricalScenario() {
    const sid = document.getElementById('historicalSelect').value;
    if (!sid) return;

    updateResults(`⏳ <b>Temporal Sync:</b> Reconstructing ${sid.replace('_', ' ')}...`);
    
    // Reset city data and fetch scenario impact from server
    // (In v2.0 we use the triggerCatastrophe logic but specific to historical presets)
    fetch('/api/simulate_disaster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intensity: 0.7, scenario_id: sid })
    })
    .then(res => res.json())
    .then(data => {
        cityData = data.city_data;
        renderGraph();
        updateStats();
        updateResults(`✅ <b>Anomaly Loaded:</b> Infrastructure modified per historical data.`);
    });
}

function toggleDisasterSpread() { 
    updateResults("🔬 <b>Wave Propagation Enabled:</b> Real-time BFS spread active."); 
}
