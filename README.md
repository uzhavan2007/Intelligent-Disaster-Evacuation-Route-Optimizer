# 🌪️ Disaster Evacuation Optimizer PRO v3.0 (ACE Swarm Edition)

A high-performance, real-time graph optimization and crowd simulation engine designed for disaster response and urban evacuation. This platform leverages **Swarm Intelligence** and **Predictive DAA Algorithms** to find emergent paths in volatile environments.

![Project Status](https://img.shields.io/badge/Status-Operational-brightgreen)
![Tech Stack](https://img.shields.io/badge/Stack-Python%20|%20JS%20|%20WASM%20|%20C%20|%20Java-blue)
![Edition](https://img.shields.io/badge/Edition-Super%20Idea%20Integrated-ff00ff)

## 🚀 Key Features

### 🐜 Swarm Intelligence: ACE Engine
Implements **Ant Colony Optimization (ACO)** where virtual ants leave "Pheromone Trails" on the safest routes. As the simulation runs, the best paths emerge as bright cyan trails on the map, adapting to real-time risk changes.

### 🚁 Tactical Commander Mode
An interactive command-and-control dashboard.
- **Air Rescue (Helicopters)**: Deploy to clear road blockages and rescue stranded citizens.
- **Medical Hubs**: Boost survival rates and capacity in a surrounding radius.
- **Real-time Distortion**: Watch the graph weights adapt instantly to your tactical deployments.

### 🧠 Advanced DAA Engine
- **Dynamic Dijkstra**: Real-time weight adaptation using `Distance + Traffic + (Risk * Impact)`.
- **A* Search**: Faster pathfinding using Euclidean heuristics.
- **Max Flow (Edmonds-Karp)**: Calculates the maximum bottleneck capacity of the entire evacuation network.
- **Disaster Pulse**: BFS-based wave propagation simulation of fire, floods, or storms.

### 🚄 Hybrid Compute Architecture
- **WebAssembly (WASM)**: Heavy C code compiled to WASM for high-speed algorithmic comparison.
- **Java Bridge**: Cross-platform compatibility for simulation metrics.
- **Neon Glassmorphism UI**: High-end visual telemetry with real-time Chart.js integration.

## 🛠️ Tech Stack
- **Backend**: Python 3.13, Flask
- **Frontend**: Vanilla JavaScript (ES6+), Leaflet.js (Map Engine), Chart.js (Telemetry)
- **Performance**: C (Simulation Core), WASM (WASM/JS Bridge), Java
- **Algorithms**: ACO, A*, Dynamic Dijkstra, Edmonds-Karp, Kruskal's MST, Bellman-Ford

## 🏁 Quick Start

### 1. Prerequisites
- Python 3.x
- Flask (`pip install flask`)

### 2. Running the System
```bash
python app.py
```
Then navigate to `http://127.0.0.1:5000` in your browser.

### 3. Usage
1. **Select Region**: Choose between Chennai, Sendai, or Bengaluru.
2. **Trigger Catastrophe**: Set intensity and spread speed.
3. **Choose Algorithm**: Select **ACE Swarm** for probabilistic paths or **Dynamic Dijkstra** for risk-optimized routes.
4. **Command**: In the "Tactical Commander" panel, click an asset and then click the map to deploy rescue ops.

## 📜 Academic Integrity
This project is developed as part of the **DAA (Design and Analysis of Algorithms)** course, showcasing the practical application of greedy, dynamic, meta-heuristic, and network flow algorithms in real-life survival scenarios.

---
*Created with ❤️ by Antigravity AI for the Disaster Evacuation Optimization Challenge.*
