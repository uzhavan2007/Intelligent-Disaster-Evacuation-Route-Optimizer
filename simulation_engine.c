#include <stdio.h>
#include <stdlib.h>
#include <float.h>
#include <math.h>

#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#else
#define EMSCRIPTEN_KEEPALIVE
#endif

// Represents an edge in our graph
typedef struct {
    int to;
    float distance;
    float risk;
} Edge;

// Represents a node with its edges
typedef struct {
    int id;
    Edge* edges;
    int edge_count;
} Node;

// Global graph state
Node* graph = NULL;
int node_count = 0;

// Priority Queue Entry
typedef struct {
    int node_id;
    float priority;
} PQEntry;

typedef struct {
    PQEntry* heap;
    int size;
    int capacity;
} PriorityQueue;

PriorityQueue* create_pq(int capacity) {
    PriorityQueue* pq = (PriorityQueue*)malloc(sizeof(PriorityQueue));
    pq->heap = (PQEntry*)malloc(sizeof(PQEntry) * (capacity + 1));
    pq->size = 0;
    pq->capacity = capacity;
    return pq;
}

void swap(PQEntry* a, PQEntry* b) {
    PQEntry temp = *a;
    *a = *b;
    *b = temp;
}

void push(PriorityQueue* pq, int node_id, float priority) {
    if (pq->size >= pq->capacity) return;
    pq->size++;
    int i = pq->size;
    pq->heap[i].node_id = node_id;
    pq->heap[i].priority = priority;

    while (i > 1 && pq->heap[i].priority < pq->heap[i / 2].priority) {
        swap(&pq->heap[i], &pq->heap[i / 2]);
        i /= 2;
    }
}

PQEntry pop(PriorityQueue* pq) {
    PQEntry root = pq->heap[1];
    pq->heap[1] = pq->heap[pq->size];
    pq->size--;
    int i = 1;
    while (i * 2 <= pq->size) {
        int child = i * 2;
        if (child + 1 <= pq->size && pq->heap[child + 1].priority < pq->heap[child].priority) {
            child++;
        }
        if (pq->heap[i].priority > pq->heap[child].priority) {
            swap(&pq->heap[i], &pq->heap[child]);
            i = child;
        } else break;
    }
    return root;
}

#ifdef __EMSCRIPTEN__
EMSCRIPTEN_KEEPALIVE
#endif
void init_graph(int count) {
    if (graph) {
        for (int i = 0; i < node_count; i++) {
            if (graph[i].edges) free(graph[i].edges);
        }
        free(graph);
    }
    node_count = count;
    graph = (Node*)malloc(sizeof(Node) * count);
    for (int i = 0; i < count; i++) {
        graph[i].id = i;
        graph[i].edges = NULL;
        graph[i].edge_count = 0;
    }
}

#ifdef __EMSCRIPTEN__
EMSCRIPTEN_KEEPALIVE
#endif
void add_edge(int from, int to, float dist, float risk) {
    if (from >= node_count) return;
    graph[from].edge_count++;
    graph[from].edges = (Edge*)realloc(graph[from].edges, sizeof(Edge) * graph[from].edge_count);
    graph[from].edges[graph[from].edge_count - 1] = (Edge){to, dist, risk};
}

#ifdef __EMSCRIPTEN__
EMSCRIPTEN_KEEPALIVE
#endif
float find_safest_path(int start_node, int end_node, int* out_path, int* path_len) {
    float* dist = (float*)malloc(sizeof(float) * node_count);
    int* parent = (int*)malloc(sizeof(int) * node_count);
    for (int i = 0; i < node_count; i++) {
        dist[i] = FLT_MAX;
        parent[i] = -1;
    }

    PriorityQueue* pq = create_pq(node_count * 2);
    dist[start_node] = 0;
    push(pq, start_node, 0);

    while (pq->size > 0) {
        PQEntry curr = pop(pq);
        int u = curr.node_id;

        if (curr.priority > dist[u]) continue;
        if (u == end_node) break;

        for (int i = 0; i < graph[u].edge_count; i++) {
            Edge e = graph[u].edges[i];
            float weight = e.distance * (1.0f + e.risk);
            if (dist[u] + weight < dist[e.to]) {
                dist[e.to] = dist[u] + weight;
                parent[e.to] = u;
                push(pq, e.to, dist[e.to]);
            }
        }
    }

    float final_dist = dist[end_node];
    
    // Reconstruct path
    int count = 0;
    int curr_node = end_node;
    if (parent[end_node] != -1 || start_node == end_node) {
        int* temp_path = (int*)malloc(sizeof(int) * node_count);
        while (curr_node != -1) {
            temp_path[count++] = curr_node;
            curr_node = parent[curr_node];
        }
        for (int i = 0; i < count; i++) {
            out_path[i] = temp_path[count - 1 - i];
        }
        *path_len = count;
        free(temp_path);
    } else {
        *path_len = 0;
    }

    free(dist);
    free(parent);
    free(pq->heap);
    free(pq);

    return final_dist;
}
