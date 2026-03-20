import heapq
from collections import deque
import time
import math
import random

class Graph:
    def __init__(self):
        self.nodes = {}  # id: {type, population, pos: (lat, lon)}
        self.edges = {}  # (u, v): {distance, capacity, risk, blocked, traffic}
        self.adjacency = {}  # u: [v1, v2, ...]
        self.pheromones = {} # (u, v): amount (for Swarm Intelligence)

    def add_node(self, node_id, node_type, population, pos):
        self.nodes[node_id] = {
            'type': node_type,
            'population': population,
            'pos': pos
        }
        if node_id not in self.adjacency:
            self.adjacency[node_id] = []

    def add_edge(self, u, v, distance, capacity, risk, blocked=False, traffic=0):
        self.edges[(u, v)] = {
            'distance': distance,
            'capacity': capacity,
            'risk': risk,
            'blocked': blocked,
            'traffic': traffic
        }
        if u not in self.adjacency:
            self.adjacency[u] = []
        if v not in self.adjacency[u]:
            self.adjacency[u].append(v)

    def get_neighbors(self, u):
        return [v for v in self.adjacency.get(u, []) if not self.edges.get((u, v), {'blocked': True})['blocked']]

    # 1. Real-Time Hazard Weighting (Dynamic Dijkstra)
    def dynamic_dijkstra(self, start_node, goal_type='shelter'):
        # Weight = Distance + Traffic + (Risk * Impact)
        dist = {node: float('inf') for node in self.nodes}
        parent = {node: None for node in self.nodes}
        dist[start_node] = 0
        pq = [(0, start_node)]
        
        while pq:
            d, u = heapq.heappop(pq)
            if d > dist[u]: continue
            
            if self.nodes[u]['type'] == goal_type:
                return self._reconstruct_path(parent, u)

            for v in self.get_neighbors(u):
                edge = self.edges[(u, v)]
                # DAA Concept: Dynamic Weight adaptation
                weight = edge['distance'] * (1 + edge['traffic'] + edge['risk'] * 2)
                if dist[u] + weight < dist[v]:
                    dist[v] = dist[u] + weight
                    parent[v] = u
                    heapq.heappush(pq, (dist[v], v))
        return None

    # 1.1 A* Algorithm (Heuristic Search)
    def a_star(self, start_node, goal_type='shelter'):
        def heuristic(u, v):
            p1, p2 = self.nodes[u]['pos'], self.nodes[v]['pos']
            return math.sqrt((p1[0]-p2[0])**2 + (p1[1]-p2[1])**2) * 111

        shelters = [n for n, d in self.nodes.items() if d['type'] == goal_type]
        if not shelters: return None
        
        # Closest shelter heuristic
        dist = {node: float('inf') for node in self.nodes}
        parent = {node: None for node in self.nodes}
        dist[start_node] = 0
        pq = [(0, start_node)]
        
        while pq:
            f, u = heapq.heappop(pq)
            if self.nodes[u]['type'] == goal_type:
                return self._reconstruct_path(parent, u)
            
            for v in self.get_neighbors(u):
                edge = self.edges[(u, v)]
                g_score = dist[u] + edge['distance'] * (1 + edge['risk'])
                if g_score < dist[v]:
                    dist[v] = g_score
                    parent[v] = u
                    h_score = min([heuristic(v, s) for s in shelters])
                    heapq.heappush(pq, (g_score + h_score, v))
        return None

    def _reconstruct_path(self, parent, end):
        path = []
        curr = end
        while curr:
            path.append(curr)
            curr = parent[curr]
        return path[::-1]

    # 2. Multi-Shelter Optimization (Greedy + Multi-source BFS)
    def multi_shelter_allocation(self, population_nodes):
        # Goal: Assign each population center to the nearest shelter with capacity
        allocations = {}
        shelters = {n: d['population'] for n, d in self.nodes.items() if d['type'] == 'shelter'} # population here means capacity for shelter
        
        # Sort population nodes by density (High priority first)
        sorted_pop = sorted(population_nodes, key=lambda n: self.nodes[n]['population'], reverse=True)
        
        for p_node in sorted_pop:
            best_shelter = self.closest_shelter_dc(p_node)
            allocations[p_node] = best_shelter
        return allocations

    # 9. Safe Zone Detection (Connected Components)
    def find_safe_zones(self):
        visited = set()
        components = []
        for node in self.nodes:
            if node not in visited and self.nodes[node].get('risk', 0) < 0.3:
                component = self.dfs_reachable(node)
                visited.update(component)
                components.append(list(component))
        return components

    # 10. Priority Routing Logic
    def priority_scheduling(self, groups):
        # groups: [{'id': 'G1', 'priority': 3}, ...]
        return sorted(groups, key=lambda x: x['priority'], reverse=True)

    # EXTRA: Disaster Spread Simulation (BFS Wave Propagation)
    def simulate_disaster_spread(self, epicenters, intensity):
        # Spread disaster from epicenters using BFS
        affected_nodes = set()
        for epicenter in epicenters:
            queue = deque([(epicenter, 0)])
            visited = {epicenter}
            while queue:
                curr, depth = queue.popleft()
                if depth > (intensity * 5): continue
                affected_nodes.add(curr)
                
                for neighbor in self.adjacency.get(curr, []):
                    if neighbor not in visited:
                        visited.add(neighbor)
                        # Increase risk of edges
                        self.edges[(curr, neighbor)]['risk'] = min(1.0, self.edges[(curr, neighbor)]['risk'] + 0.2)
                        queue.append((neighbor, depth + 1))
        return list(affected_nodes)

    # SWARM INTELLIGENCE: Ant Colony Optimization (ACO)
    def aco_optimize(self, start_node, goal_type='shelter', iterations=5, ant_count=10):
        # Initialize pheromones if not exists
        for edge in self.edges:
            if edge not in self.pheromones:
                self.pheromones[edge] = 1.0
        
        best_path = None
        best_score = float('inf')
        
        alpha = 1.0 # Pheromone importance
        beta = 2.0  # Heuristic importance (safety/distance)
        evaporation = 0.5
        
        for _ in range(iterations):
            paths = []
            for ant in range(ant_count):
                path = self._sim_ant_path(start_node, goal_type, alpha, beta)
                if path:
                    score = self._rate_path(path)
                    paths.append((path, score))
                    if score < best_score:
                        best_score = score
                        best_path = path
            
            # Evaporate pheromones
            for edge in self.pheromones:
                self.pheromones[edge] *= (1 - evaporation)
            
            # Deposit pheromones based on path quality
            for path, score in paths:
                deposit = 100.0 / (score + 1)
                for i in range(len(path) - 1):
                    u, v = path[i], path[i+1]
                    if (u, v) in self.pheromones:
                        self.pheromones[(u, v)] += deposit

        return {"path": best_path, "pheromones": {str(k): v for k, v in self.pheromones.items() if v > 1.1}}

    def _sim_ant_path(self, start, goal_type, alpha, beta):
        curr = start
        path = [curr]
        visited = {curr}
        
        for step in range(30): # Max path length
            if self.nodes[curr]['type'] == goal_type:
                return path
            
            neighbors = [v for v in self.get_neighbors(curr) if v not in visited]
            if not neighbors: break
            
            # Calculate probabilities based on pheromones and attractiveness
            probs = []
            for v in neighbors:
                tau = self.pheromones.get((curr, v), 1.0) ** alpha
                # Attractiveness = 1 / (Dist * Risk)
                edge = self.edges[(curr, v)]
                eta = (1.0 / (edge['distance'] * (1 + edge['risk'] * 5) + 0.1)) ** beta
                probs.append(tau * eta)
            
            total = sum(probs)
            if total == 0: break
            probs = [p/total for p in probs]
            
            # Choose next node
            curr = random.choices(neighbors, weights=probs)[0]
            path.append(curr)
            visited.add(curr)
        return None

    def _rate_path(self, path):
        total_risk = 0
        total_dist = 0
        for i in range(len(path) - 1):
            edge = self.edges.get((path[i], path[i+1]), {'distance': 100, 'risk': 1})
            total_dist += edge['distance']
            total_risk += edge['risk']
        return total_dist + total_risk * 50

    # Legacy Algos with Lint Fixes
    def bfs_nearest_shelter(self, start_node):
        queue = deque([(start_node, [start_node])])
        visited = {start_node}
        while queue:
            curr, path = queue.popleft()
            if self.nodes[curr]['type'] == 'shelter': return path
            for neighbor in self.get_neighbors(curr):
                if neighbor not in visited:
                    visited.add(neighbor); queue.append((neighbor, path + [neighbor]))
        return None

    def dfs_reachable(self, start_node):
        visited = set()
        stack = [start_node]
        while stack:
            curr = stack.pop()
            if curr not in visited:
                visited.add(curr)
                for neighbor in self.get_neighbors(curr):
                    stack.append(neighbor)
        return visited

    def closest_shelter_dc(self, start_node):
        start_pos = self.nodes[start_node]['pos']
        shelters = [n for n, d in self.nodes.items() if d['type'] == 'shelter']
        if not shelters: return None
        def dist(p1, p2): return ((p1[0]-p2[0])**2 + (p1[1]-p2[1])**2)**0.5
        return min(shelters, key=lambda s: dist(start_pos, self.nodes[s]['pos']))

    def edmonds_karp(self, source, sink):
        flow = 0
        cap_map = {(u, v): d['capacity'] for (u, v), d in self.edges.items()}
        for (u, v) in list(cap_map.keys()):
            if (v, u) not in cap_map: cap_map[(v, u)] = 0
        
        parent = {}
        def bfs():
            nonlocal parent
            parent = {n: None for n in self.nodes}
            q = deque([source])
            parent[source] = source
            while q:
                u = q.popleft()
                for v in self.nodes.keys():
                    if parent[v] is None and cap_map.get((u, v), 0) > 0:
                        parent[v] = u
                        if v == sink: return True
                        q.append(v)
            return False

        while bfs():
            path_flow = float('inf')
            s = sink
            while s != source:
                path_flow = min(path_flow, cap_map[(parent[s], s)])
                s = parent[s]
            flow += path_flow
            v = sink
            while v != source:
                u = parent[v]
                cap_map[(u, v)] -= path_flow
                cap_map[(v, u)] += path_flow
                v = parent[v]
        return flow

    def bellman_ford(self, start_node, goal_type='shelter'):
        dist = {node: float('inf') for node in self.nodes}
        parent = {node: None for node in self.nodes}
        dist[start_node] = 0
        for _ in range(len(self.nodes) - 1):
            for (u, v), data in self.edges.items():
                if data['blocked']: continue
                w = data['distance'] * (1 + data['risk'])
                if dist[u] + w < dist[v]:
                    dist[v] = dist[u] + w
                    parent[v] = u
        best = min([n for n, d in self.nodes.items() if d['type'] == goal_type], key=lambda n: dist[n], default=None)
        return self._reconstruct_path(parent, best) if best else None

    def kruskal_mst(self):
        edges = sorted([(d['distance'], u, v) for (u, v), d in self.edges.items()])
        parent = {n: n for n in self.nodes}
        def find(i):
            if parent[i] == i: return i
            parent[i] = find(parent[i])
            return parent[i]
        def union(i, j):
            root_i, root_j = find(i), find(j)
            if root_i != root_j: parent[root_i] = root_j; return True
            return False
        mst = []
        for d, u, v in edges:
            if union(u, v): mst.append((u, v, d))
        return mst
