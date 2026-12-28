import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import kitUrl from '../assets/server-room.glb?url';
import { PROJECTS } from '../content';
import { NAMES, NODES } from '../network';
import { buildShell } from './shell';
import { PROJECT_Y, SKILL_NODE, buildRoom, clamp, smooth } from './room';

// The room with the lights on and off. `background` must match --bg in index.css.
const DAY = {
  background: new THREE.Color('#e2e6dc'),
  floor: new THREE.Color('#b9beb1'),
  platform: new THREE.Color('#b5dc12'),
  wall: new THREE.Color('#c6cbbf'),
  strip: new THREE.Color('#c9f227'),
  sky: 0.9,
  sun: 2.7,
  reflections: 0.95,
};
const NIGHT = {
  background: new THREE.Color('#0c0f0a'),
  floor: new THREE.Color('#1f251b'),
  platform: new THREE.Color('#33440f'),
  wall: new THREE.Color('#1a2016'),
  strip: new THREE.Color('#c9f227'),
  sky: 0.14,
  sun: 0.34,
  reflections: 0.14,
};

/* One camera station per <section>, in page order: what to look at, the direction
   towards the camera, the size (width × height) to keep in frame, and where the
   fog starts and ends behind the target. */
const [skillX, skillZ] = NODES[SKILL_NODE];
const [projectX, projectZ] = NODES[NODES.length - 1];
const ROOM_FOG = [9, 34];
const FIRST_PROJECT = 4;
const STATIONS = [
  { target: [0.45, 0.8, 0.2], from: [-0.3, 0.42, 1], width: 16, height: 7, fog: ROOM_FOG },
  { target: [0.2, 0.7, -0.2], from: [-0.12, 1.05, 1], width: 16, height: 8.6, fog: ROOM_FOG },
  { target: [0.3, 0.9, -0.3], from: [-0.16, 0.6, 1], width: 16.4, height: 7.6, fog: ROOM_FOG },
  { target: [skillX, 1.13, skillZ + 0.7], from: [0.5, 0.2, 1], width: 2.5, height: 2.5, fog: [1, 3] },
  ...PROJECTS.map((_, i) => ({
    target: [projectX, PROJECT_Y[i] + 0.26, projectZ + 1.3],
    from: [i % 2 ? 0.52 : 0.26, 0.3, 1],
    width: 2.9,
    height: 2.1,
    fog: [1.2, 3.4],
  })),
  { target: [0.4, 1.4, 0], from: [-0.8, 0.16, 1], width: 14.6, height: 5, fog: ROOM_FOG },
  { target: [NODES[0][0], 1, NODES[0][1]], from: [0.42, 0.36, 1], width: 2, height: 1.4, fog: [1.2, 4] },
].map((s) => ({ ...s, target: new THREE.Vector3(...s.target), from: new THREE.Vector3(...s.from).normalize() }));
const LAPTOP_STATION = STATIONS.length - 1;

// Light panels that are only ever seen as reflections on the racks.
function studioReflections(renderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#70766a');
  [
    ['#ffffff', 9, 7, 3, -4, 6, 5],
    ['#f7ffd8', 5, 2, 7, 8, 2, 2],
    ['#eef2e4', 3, 9, 2, 0, 1, -8],
    ['#c9f227', 0.7, 14, 14, 0, -6, 0], // the platform, seen from below
  ].forEach(([color, power, width, height, x, y, z]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  });
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.04);
  generator.dispose();
  return texture;
}

async function loadKit() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // The console labels are drawn on canvas, so the font has to be there first,
  // but a slow font server must not hold the room back.
  const font = Promise.race([
    document.fonts?.load('800 62px Archivo').catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 2000)),
  ]);
  const [gltf] = await Promise.all([loader.loadAsync(kitUrl), font]);
  return Object.fromEntries(gltf.scene.children.map((object) => [object.name, object]));
}

/**
 * Builds the server room inside `host` and keeps it in step with the page scroll.
 * Resolves to { set(state), dispose() }; rejects when WebGL or the model is missing.
 */
export async function createScene(host, { onToggleLink, signal }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  let kit;
  try {
    kit = await loadKit();
    signal.throwIfAborted();
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = renderer.domElement;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.append(canvas);

  const scene = new THREE.Scene();
  scene.background = DAY.background.clone();
  scene.fog = new THREE.Fog(DAY.background.clone(), 24, 52);
  scene.environment = studioReflections(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  const sky = new THREE.HemisphereLight('#ffffff', '#c3ccb0', 1);
  const sun = new THREE.DirectionalLight('#fff8e0', 3);
  sun.position.set(-7, 13, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.autoUpdate = false; // redrawn only when something moves
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, far: 40 });
  const glow = new THREE.PointLight('#d8ff5a', 0, 7, 1.6); // rides along with the traffic at night
  scene.add(sky, sun, glow);

  const shell = buildShell(scene, DAY, NIGHT);
  const room = buildRoom(scene, kit);
  const packets = Array.from({ length: 14 }, () => {
    const packet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: '#ff4318' }));
    scene.add(packet);
    return packet;
  });

  const label = (text) => {
    const element = document.createElement('div');
    element.textContent = text;
    host.append(element);
    return element;
  };
  const tags = NAMES.map(label);
  tags.forEach((tag) => (tag.className = 'tag'));
  const tip = label('Putuskan');
  tip.className = 'tag hit';

  /* ---------- state from React ---------- */

  const state = { up: [], route: [], dark: false, job: -1, openJob: -1, skill: null, lines: [] };
  let hover = -1;
  let shadowsStale = true;
  let laptopLines; // what the laptop shows now: null is the greeting

  function set(next) {
    const network = next.route && next.route !== state.route;
    Object.assign(state, next);
    if (network) {
      room.cabling.setNetwork(state.up, state.route);
      room.cabling.paint(hover);
      shadowsStale = true;
    }
  }

  /* ---------- size and scroll ---------- */

  const sections = [...document.querySelectorAll('main > section')];
  const listen = (target, type, handler) => target.addEventListener(type, handler, { signal });
  let width;
  let height;
  let wide;
  let tops = [];
  let pixelRatio = Math.min(devicePixelRatio, 1.75);

  function measure() {
    width = host.clientWidth;
    height = host.clientHeight;
    wide = innerWidth > 860; // same breakpoint as index.css
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    tops = sections.map((section) => section.getBoundingClientRect().top + scrollY);
  }
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(host);
  observer.observe(document.querySelector('main'));

  // Which station the page is at. It rests on a whole number while a section is
  // in the middle of the screen and only travels around the section borders.
  function station() {
    const middle = scrollY + innerHeight / 2;
    const reach = innerHeight * (wide ? 0.4 : 0.3);
    let at = 0;
    for (let i = 1; i < tops.length; i++) at += clamp((middle - tops[i] + reach) / (2 * reach));
    return still ? Math.round(at) : at;
  }

  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const distanceFor = (s) =>
    Math.max(s.width / (2 * tan * camera.aspect * (wide ? 0.57 : 0.94)), s.height / (2 * tan * (wide ? 0.84 : 0.42)));

  /* ---------- pointer ---------- */

  let current = station();
  let pointerX = 0;
  let pointerY = 0;
  let driftX = 0;
  let driftY = 0;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function linkAt(event) {
    if (event.target !== canvas || current > 2.5) return -1;
    pointer.set((event.clientX / width) * 2 - 1, -(event.clientY / height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(room.cabling.hits, false)[0]?.object.userData.link ?? -1;
  }
  function setHover(link) {
    if (link === hover) return;
    hover = link;
    room.cabling.paint(hover);
    canvas.style.cursor = link < 0 ? '' : 'pointer';
    tip.style.opacity = link < 0 ? 0 : 1;
    if (link >= 0) tip.textContent = state.up[link] ? 'Putuskan' : 'Sambungkan';
  }
  listen(window, 'pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointerX = event.clientX / innerWidth - 0.5;
    pointerY = event.clientY / innerHeight - 0.5;
    setHover(linkAt(event));
    tip.style.transform = `translate(${event.clientX + 14}px, ${event.clientY + 16}px)`;
  });
  listen(canvas, 'click', (event) => {
    const link = linkAt(event);
    if (link < 0) return;
    setHover(-1);
    onToggleLink(link);
  });

  /* ---------- frame loop ---------- */

  const timer = new THREE.Timer();
  const target = new THREE.Vector3();
  const from = new THREE.Vector3();
  const point = new THREE.Vector3();
  const mix = (a, b, t) => a + (b - a) * t;
  let night = state.dark ? 1 : 0;
  let zoom = 0; // how far the camera has moved in on the opened job; phones only, on wide screens it would push racks behind the text
  const zoomTarget = new THREE.Vector3();
  let slowness = 0;

  // Drops the resolution step by step on devices that cannot keep up.
  function watchSpeed(rawDelta, time) {
    if (time < 2 || rawDelta > 0.5) return; // still warming up, or the tab was hidden
    slowness = clamp(slowness + (rawDelta > 1 / 40 ? rawDelta : -rawDelta), 0, 1.5);
    if (slowness < 1.5 || pixelRatio <= 0.75) return;
    slowness = 0;
    pixelRatio = Math.max(0.75, pixelRatio * 0.8);
    measure();
  }

  function frame(now) {
    timer.update(now);
    const rawDelta = timer.getDelta();
    const dt = Math.min(rawDelta, 0.05);
    const time = Math.max(0, timer.getElapsed());
    const approach = (speed) => (still ? 1 : 1 - Math.exp(-dt * speed));
    watchSpeed(rawDelta, time);

    // camera
    const goal = station();
    if (Math.abs(goal - current) > 0.002 && Math.max(goal, current) > 2.5) shadowsStale = true; // trays and units are moving
    current += (goal - current) * approach(6);
    const index = Math.min(Math.floor(current), STATIONS.length - 2);
    const t = smooth(clamp(current - index));
    const a = STATIONS[index];
    const b = STATIONS[index + 1];
    target.lerpVectors(a.target, b.target, t);
    from.lerpVectors(a.from, b.from, t).normalize();
    let distance = Math.exp(mix(Math.log(distanceFor(a)), Math.log(distanceFor(b)), t));

    const atJobs = clamp(1 - Math.abs(current - 2) * 2);
    if (state.openJob >= 0) {
      const [x, z] = NODES[state.openJob + 1];
      zoomTarget.lerp(point.set(x, 1.1, z), zoom < 0.02 ? 1 : approach(5));
    }
    zoom += ((!wide && state.openJob >= 0 ? 1 : 0) - zoom) * approach(5);
    target.lerp(zoomTarget, zoom * atJobs * 0.5);
    distance *= 1 - zoom * atJobs * 0.3;

    if (!still) {
      driftX += (pointerX - driftX) * 0.06;
      driftY += (pointerY - driftY) * 0.06;
      from.x += driftX * 0.16;
      from.y -= driftY * 0.1;
      from.normalize();
    }
    camera.position.copy(target).addScaledVector(from, distance);
    camera.lookAt(target);
    // Shift the picture so the scene sits beside the text, or above it on phones.
    camera.setViewOffset(width, height, wide ? -width * 0.205 : 0, wide ? 0 : height * 0.21, width, height);
    camera.updateMatrixWorld();
    scene.fog.near = distance + mix(a.fog[0], b.fog[0], t);
    scene.fog.far = distance + mix(a.fog[1], b.fog[1], t);

    // light switch
    night += ((state.dark ? 1 : 0) - night) * approach(7);
    scene.background.lerpColors(DAY.background, NIGHT.background, night);
    scene.fog.color.copy(scene.background);
    shell.setNight(night);
    sky.intensity = mix(DAY.sky, NIGHT.sky, night);
    sun.intensity = mix(DAY.sun, NIGHT.sun, night);
    scene.environmentIntensity = mix(DAY.reflections, NIGHT.reflections, night);
    glow.intensity = night * 6;
    room.setGlow(mix(0.06, 0.86, night));
    room.cabling.setNight(night);

    // cables and traffic
    if (room.cabling.update(dt, still)) shadowsStale = true;
    const { route } = state;
    packets.forEach((packet, k) => {
      packet.visible = route.length > 0;
      if (!packet.visible) return;
      const s = ((still ? 0 : time * 0.55) + (k / packets.length) * route.length) % route.length;
      const step = route[Math.floor(s)];
      const cable = room.cabling.cables[step.link];
      packet.position.copy(cable.at(cable.a === step.from ? s % 1 : 1 - (s % 1)));
      if (k === 0) glow.position.copy(packet.position).setY(packet.position.y + 0.9);
    });

    // things that belong to one section
    room.blink(time, still);
    PROJECTS.forEach((_, i) => room.openConsole(i, clamp(1.55 - Math.abs(current - FIRST_PROJECT - i) * 2.6)));
    room.slideSkill(Math.abs(current - 3) < 0.6 ? state.skill : null, approach(9));
    const lines = current > LAPTOP_STATION - 0.6 ? state.lines : null;
    if (lines !== laptopLines) {
      laptopLines = lines;
      room.laptop.show(lines);
    }

    // rack labels, and the rack of the active job lifts off the floor
    const labels = clamp(1.9 - Math.abs(current - 1.5) * 1.6);
    const job = current > 1.5 && current < 2.6 ? state.job + 1 : 0;
    room.groups.forEach((group, n) => {
      const lift = n > 0 && n === job ? 0.35 : 0;
      if (Math.abs(lift - group.position.y) > 0.002) {
        group.position.y = mix(group.position.y, lift, approach(9));
        shadowsStale = true;
      }
      point.copy(room.tagPoints[n]);
      point.y += group.position.y;
      point.project(camera);
      const x = ((point.x + 1) / 2) * width;
      const y = ((1 - point.y) / 2) * height;
      tags[n].style.opacity = labels;
      tags[n].classList.toggle('hit', n > 0 && n === job);
      tags[n].style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    });

    if (shadowsStale) sun.shadow.needsUpdate = true;
    shadowsStale = false;
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  return {
    set,
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse((object) => {
        object.geometry?.dispose();
        [object.material].flat().forEach((material) => {
          material?.map?.dispose();
          material?.dispose();
        });
      });
      scene.environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      host.replaceChildren();
    },
  };
}
