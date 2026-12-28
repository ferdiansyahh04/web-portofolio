import { JOBS } from './content';

// The demo network. Node 0 is the visitor's laptop, 1–5 are the job racks (same
// order as JOBS) and 6 is the projects rack. Positions are [x, z] on the floor.
export const NODES = [[-6.4, 1], [-4.6, -1.5], [-1.9, 1.9], [-1.5, -3.8], [1.3, 0.1], [3.1, -4], [6, 2.5]];
export const NAMES = ['Kamu', ...JOBS.map((job) => job.tag), 'Proyek'];
const START = 0;
const GOAL = 6;

// A link's cost is simply its length on the floor, times ten.
export const LINKS = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5], [4, 6], [5, 6]].map(([a, b]) => ({
  a,
  b,
  name: `${NAMES[a]}–${NAMES[b]}`,
  cost: Math.round(Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]) * 10),
}));

// Dijkstra from the visitor to the projects rack, over the links that are up.
// Returns the route as steps { link, from, to }; an empty route means unreachable.
export function solve(up) {
  const cost = NODES.map(() => Infinity);
  const via = [];
  const open = new Set(NODES.keys());
  cost[START] = 0;
  while (open.size) {
    const node = [...open].reduce((best, n) => (cost[n] < cost[best] ? n : best));
    open.delete(node);
    if (cost[node] === Infinity) break;
    LINKS.forEach((link, i) => {
      if (!up[i] || (link.a !== node && link.b !== node)) return;
      const next = link.a === node ? link.b : link.a;
      if (cost[node] + link.cost < cost[next]) {
        cost[next] = cost[node] + link.cost;
        via[next] = { link: i, from: node, to: next };
      }
    });
  }
  const route = [];
  if (cost[GOAL] < Infinity) for (let n = GOAL; n !== START; n = via[n].from) route.unshift(via[n]);
  return { route, cost: cost[GOAL] };
}

const allUp = LINKS.map(() => true);
export const initialNetwork = { up: allUp, note: '', ...solve(allUp) };

export function networkReducer(state, action) {
  if (action.type === 'restore') return initialNetwork;
  const up = state.up.map((value, i) => (i === action.link ? !value : value));
  const wasUsed = state.route.some((step) => step.link === action.link);
  const { name } = LINKS[action.link];
  const note = up[action.link]
    ? `${name} tersambung lagi.`
    : wasUsed
      ? `${name} putus, jalur dialihkan.`
      : `${name} putus, tapi jalur utama tidak lewat sana.`;
  return { up, note, ...solve(up) };
}

// A link on the current route to cut, preferring one the network can survive
// losing so the reroute is visible.
export function pickLinkToCut({ up, route }) {
  const used = route.map((step) => step.link);
  const survivable = used.filter((link) => solve(up.map((value, i) => value && i !== link)).route.length);
  const from = survivable.length ? survivable : used;
  return from[Math.floor(Math.random() * from.length)];
}
