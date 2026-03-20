# 🧠 Technical Architecture & Algorithm Guide

This guide provides a deep dive into the mathematical and algorithmic foundations of the **Disaster Evacuation Optimizer PRO v3.0**.

## 1. Swarm Intelligence: Ant Colony Optimization (ACO)
The System's "ACE Engine" uses a meta-heuristic inspired by the foraging behavior of ants.

### The Problem
Finding the "safest" path is not always about the shortest distance. Risks (fire, flood) and congestion (traffic) create a multi-objective optimization problem.

### The Algorithm
For each iteration:
1.  **Probabilistic Exploration**: Each simulated ant chooses the next node $v$ from $u$ based on:
    $P_{uv} = \frac{(\tau_{uv})^\alpha \cdot (\eta_{uv})^\beta}{\sum (\tau_{uj})^\alpha \cdot (\eta_{uj})^\beta}$
    - $\tau_{uv}$: Pheromone level on edge $(u, v)$.
    - $\eta_{uv}$: Attractiveness (calculated as $1 / (\text{Distance} \cdot \text{Risk})$).
    - $\alpha, \beta$: Weighting parameters for pheromones vs. heuristics.
2.  **Pheromone Evaporation**: Pheromones decay over time to prevent stagnation:
    $\tau_{uv} \leftarrow (1 - \rho) \cdot \tau_{uv}$
3.  **Pheromone Deposition**: Ants that find "better" paths (lower total risk and distance) deposit more pheromones.

## 2. Dynamic Graph Weighting
Unlike static graphs (like Google Maps for normal traffic), our system uses a **Dynamic Cost Function**:

$Cost = D \cdot (1 + T + R \cdot \Omega)$
- $D$: Physical distance between nodes.
- $T$: Current traffic density (0.0 to 1.0).
- $R$: Disaster risk level (0.0 to 1.0).
- $\Omega$: **Impact Constant** (currently set to 2.0 or higher depending on disaster type).

This ensures that a road which is 50% shorter but has a 40% risk of flooding will be penalized heavily compared to a slightly longer, safer route.

## 3. Tactical Commander: Graph Distortion
When a **Rescue Asset** is deployed, the system performs a **Localized Graph Mutation**:

1.  **Impact Radius**: The asset (e.g., Helicopter) has a defined radius $r$.
2.  **Edge Modification**: For every edge $e$ within distance $r$ from deployment $(lat, lng)$:
    - `edge.risk *= 0.5` (Reduces risk by 50%).
    - `edge.blocked = False` (Force-clears blockages).
3.  **Live Re-routing**: The UI triggers an immediate re-fetch of graph weights, causing the A* and Swarm algorithms to see the "Clear Zone" created by the asset.

## 4. Network Flow: Edmonds-Karp
To answer the question *"How many people can we evacuate per minute?"*, we use the **Max-Flow Min-Cut Theorem**.

1.  **Residual Graph**: We create a temporary graph representing remaining capacities.
2.  **Augmenting Paths**: We use BFS to find paths from the source (population center) to the sink (shelter).
3.  **Flow Accumulation**: We push the maximum possible flow through these paths until no more paths exist.
4.  **Result**: Provides the "Evacuation Throughput" of the city's infrastructure.

## 5. Hybrid Compute Pipeline (Polyglot)
- **High-Level Logic (Python/Flask)**: Handles API requests, JSON graph data, and complex ACO iterations.
- **Low-Level Compute (C/WASM)**: The simulation engine for "Disaster Pulse" (BFS spread) is written in C for memory efficiency and compiled to **WebAssembly** to run in parallel with the main JS thread.
- **Serialization**: Data is exchanged using lightweight JSON structures, ensuring minimal latency between the Python backend and the Leaflet.js frontend.

## 6. Heuristic Search (A*)
For rapid pathfinding, A* improves on Dijkstra by adding a **Heuristic ($h(n)$)**:
- $f(n) = g(n) + h(n)$
- $g(n)$: The actual cost from start to node $n$.
- $h(n)$: The estimated cost from $n$ to the goal (calculated using the **Haversine formula** for spherical distance on Earth).

---
*This technical breakdown is designed for academic presentation and system architecture review.*
