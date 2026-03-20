import json
import random
import os

REGIONS = {
    "chennai": {
        "name": "Chennai Urban Core (2015 Flood)",
        "center": [13.0827, 80.2707],
        "landmarks": [
            {"id": "CHENNAI_GCC", "name": "GCC HQ", "type": "intersection", "pos": [13.0827, 80.2707], "pop": 500},
            {"id": "ADYAR_SHELTER", "name": "Adyar Relief Center", "type": "shelter", "pos": [13.0067, 80.2206], "pop": 0},
            {"id": "CHEMBAR_LAKE", "name": "Chembarambakkam Lake Area", "type": "intersection", "pos": [13.0064, 80.0531], "pop": 200},
            {"id": "APOLLO_HOSP", "name": "Apollo Hospital", "type": "hospital", "pos": [13.0601, 80.2541], "pop": 0}
        ]
    },
    "sendai": {
        "name": "Sendai Coastal Zone (2011 Tsunami)",
        "center": [38.2682, 140.8694],
        "landmarks": [
            {"id": "SENDAI_AIRPORT", "name": "Sendai Airport", "type": "intersection", "pos": [38.1397, 140.9272], "pop": 300},
            {"id": "ARAHAMA_TOWER", "name": "Arahama Evac Tower", "type": "shelter", "pos": [38.2185, 140.9786], "pop": 0},
            {"id": "SENDAI_HOSP", "name": "Sendai Medical Center", "type": "hospital", "pos": [38.2575, 140.8926], "pop": 0}
        ]
    }
}

HISTORICAL_SCENARIOS = {
    "2004_tsunami": {
        "title": "2004 Indian Ocean Tsunami",
        "brief": "Massive coastal inundation and communication collapse. Focus on high-ground evacuation.",
        "block_probability": 0.8,
        "risk_multiplier": 2.5
    },
    "2005_katrina": {
        "title": "2005 Hurricane Katrina",
        "brief": "Levee breaches in New Orleans. Key shelters (Superdome) became isolated.",
        "block_probability": 0.6,
        "risk_multiplier": 2.0
    },
    "2023_turkey_eq": {
        "title": "2023 Turkey-Syria Earthquake",
        "brief": "High-density urban rubble and bridge collapses. The 'Golden Hour' response.",
        "block_probability": 0.5,
        "risk_multiplier": 3.0
    }
}

def generate_sample_dataset(region_id="chennai"):
    region = REGIONS.get(region_id, REGIONS["chennai"])
    center = region["center"]
    
    nodes = []
    # Add landmarks first
    for lm in region["landmarks"]:
        nodes.append({
            "id": lm["id"],
            "type": lm["type"],
            "population": lm["pop"],
            "pos": lm["pos"]
        })
    
    # Fill with random intersections
    for i in range(1, 15):
        nodes.append({
            "id": f"{region_id.upper()}_N{i}",
            "type": "intersection",
            "population": random.randint(100, 500),
            "pos": [center[0] + random.uniform(-0.05, 0.05), center[1] + random.uniform(-0.05, 0.05)]
        })
    
    # Ensure some shelters and hospitals exist
    if not any(n["type"] == "shelter" for n in nodes):
        nodes.append({"id": f"{region_id}_S1", "type": "shelter", "population": 0, "pos": [center[0]+0.02, center[1]-0.02]})
    if not any(n["type"] == "hospital" for n in nodes):
        nodes.append({"id": f"{region_id}_H1", "type": "hospital", "population": 0, "pos": [center[0]-0.02, center[1]+0.02]})

    edges = []
    node_ids = [n["id"] for n in nodes]
    for i in range(len(node_ids)):
        # Connect to 2 random other nodes
        for _ in range(2):
            j = random.randint(0, len(node_ids)-1)
            if i == j: continue
            
            u, v = node_ids[i], node_ids[j]
            # Check if edge already exists
            if any(e["u"] == u and e["v"] == v for e in edges): continue
            
            p1 = nodes[i]["pos"]
            p2 = nodes[j]["pos"]
            dist_val = ((p1[0]-p2[0])**2 + (p1[1]-p2[1])**2)**0.5 * 111 # km approx
            
            edges.append({
                "u": u, "v": v,
                "distance": round(float(dist_val), 2),
                "capacity": random.randint(50, 200),
                "risk": round(random.uniform(0.1, 0.4), 2),
                "blocked": False
            })
            # Bi-directional
            edges.append({
                "u": v, "v": u,
                "distance": round(float(dist_val), 2),
                "capacity": random.randint(50, 200),
                "risk": round(random.uniform(0.1, 0.4), 2),
                "blocked": False
            })
    
    dataset = {"nodes": nodes, "edges": edges, "region_name": region["name"], "center": center}
    with open(f"{region_id}_data.json", "w") as f:
        json.dump(dataset, f, indent=4)
    return dataset

def get_historical_scenario(scenario_id):
    return HISTORICAL_SCENARIOS.get(scenario_id)

def load_graph_from_json(graph_obj, region_id="chennai"):
    filepath = f"{region_id}_data.json"
    if not os.path.exists(filepath):
        generate_sample_dataset(region_id)
        
    with open(filepath, "r") as f:
        data = json.load(f)
    
    # Clear existing graph data safely
    graph_obj.nodes = {}
    graph_obj.edges = {}
    graph_obj.adjacency = {}
    
    for node in data["nodes"]:
        graph_obj.add_node(node["id"], node["type"], node["population"], node["pos"])
    for edge in data["edges"]:
        graph_obj.add_edge(edge["u"], edge["v"], edge["distance"], edge["capacity"], edge["risk"], edge["blocked"])
    return data
