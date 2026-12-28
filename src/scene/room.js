import * as THREE from 'three';
import { PROJECTS } from '../content';
import { LINKS, NODES } from '../network';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => t * t * (3 - 2 * t);

const UNIT = 0.107; // height of one rack unit, same as in blender/build.py
const BASE = 0.1; // height of the plinth under the first unit
const PROJECT_SCALE = 1.45;
const UNIT_HEIGHT = { storage: 2, server: 1, switch: 1, patch: 3, bezel: 2, ups: 3, blank: 1 };
const CABINET = [null, 16, 18, 20, 20, 22, 20]; // rack units per node
const CONTENTS = [
  null,
  'ups patch storage server server switch bezel server storage',
  'ups storage server server patch bezel switch storage server blank',
  'ups bezel storage storage patch server server bezel server switch server server',
  'ups storage bezel server patch server switch storage server server bezel',
  'ups storage storage bezel patch server server switch storage server server storage',
];
const PROJECT_CONTENTS = [['ups', 0], ['storage', 3], ['patch', 6], ['bezel', 10], ['server', 12], ['storage', 14], ['server', 16], ['switch', 18], ['server', 19]];
const PROJECT_SLOTS = [17, 13, 9, 5];
export const PROJECT_Y = PROJECT_SLOTS.map((slot) => (BASE + (slot + 0.5) * UNIT) * PROJECT_SCALE);
export const SKILL_NODE = 2; // the rack whose units slide out in the skills section

const HOT = '#ff4318';
const INK = '#11140a';
const LED_COLORS = [new THREE.Color('#1a1f14'), new THREE.Color(HOT), new THREE.Color('#e2ff5c')];
const IDLE_CABLE = [new THREE.Color('#6f8a08'), new THREE.Color('#39452a')];
const FONT = 'Archivo, Arial, sans-serif';

// Where the cables of a node end: on top of a rack, or at the right edge of the desk.
const DESK_TURN = 0.5;
function anchorOf(n) {
  const [x, z] = NODES[n];
  if (n === 0) return new THREE.Vector3(0.88, 0.82, -0.05).applyAxisAngle(THREE.Object3D.DEFAULT_UP, DESK_TURN).add(new THREE.Vector3(x, 0, z));
  return new THREE.Vector3(x, (0.24 + CABINET[n] * UNIT) * (n === NODES.length - 1 ? PROJECT_SCALE : 1), z);
}

function canvasTexture(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { ctx: canvas.getContext('2d'), texture };
}

/* ---------- the visitor's laptop ---------- */

function buildLaptop() {
  const { ctx, texture } = canvasTexture(1024, 640);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.45), new THREE.MeshBasicMaterial({ map: texture }));
  screen.position.set(0.02, 1.0725, -0.3095);
  screen.rotation.x = -0.24;

  const greet = () => {
    ctx.fillStyle = HOT;
    ctx.fillRect(0, 0, 1024, 640);
    ctx.fillStyle = INK;
    ctx.font = `850 236px ${FONT}`;
    ctx.fillText('Halo', 80, 380);
    ctx.fillRect(80, 452, 380, 32);
  };
  const terminal = (lines) => {
    ctx.fillStyle = '#0c0f0a';
    ctx.fillRect(0, 0, 1024, 640);
    ctx.font = '600 44px ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
    const columns = Math.floor(944 / ctx.measureText('M').width);
    const rows = lines.flatMap(({ type, text }) =>
      text.split('\n').flatMap((row) => {
        const out = [''];
        row.split(' ').forEach((word) => {
          const last = out.length - 1;
          if (out[last] && out[last].length + 1 + word.length > columns) out.push(word);
          else out[last] += (out[last] ? ' ' : '') + word;
        });
        return out.map((part) => ({ type, part }));
      }),
    );
    rows.push({ type: 'input', part: 'root@rizky:~# ▌' });
    rows.slice(-9).forEach(({ type, part }, i) => {
      ctx.fillStyle = type === 'input' ? '#eef5d8' : '#c9f227';
      ctx.fillText(part, 40, 84 + i * 62);
    });
  };
  return {
    screen,
    show(lines) {
      if (lines) terminal(lines);
      else greet();
      texture.needsUpdate = true;
    },
  };
}

/* ---------- cables ---------- */

const STEPS = 30;

function buildCables(scene) {
  const material = (options) => new THREE.MeshStandardMaterial({ roughness: 0.5, ...options });
  const materials = {
    route: material({ color: '#14180d', emissive: '#c9f227', emissiveIntensity: 0 }),
    idle: material({ color: IDLE_CABLE[0] }),
    hover: material({ color: HOT, emissive: HOT, emissiveIntensity: 0.5 }),
    cut: material({ color: '#f4ffd0' }),
  };

  const cables = LINKS.map((link, i) => {
    const a = anchorOf(link.a);
    const b = anchorOf(link.b);
    const sag = 0.3 + a.distanceTo(b) * 0.1;
    const at = (u) => {
      const p = new THREE.Vector3().lerpVectors(a, b, u);
      p.y = a.y + (b.y - a.y) * smooth(u) - Math.sin(u * Math.PI) ** 3.4 * sag + 0.03;
      return p;
    };
    // Two halves, so a cut cable can fall to both sides.
    const halves = [new THREE.Mesh(), new THREE.Mesh()];
    halves.forEach((mesh) => {
      mesh.castShadow = true;
      scene.add(mesh);
    });
    // A fatter invisible tube makes the thin cable easy to hit.
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, k) => at(k / 13)));
    const hit = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.24, 5), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.link = i;
    scene.add(hit);
    return { ...link, at, halves, hit, up: true, used: false, fall: 0 };
  });

  // Points of one half: fall 0 hangs between the racks, 1 lies on the floor.
  function halfPoints(cable, flip, fall) {
    const node = flip ? cable.b : cable.a;
    const from = anchorOf(node);
    const dir = anchorOf(flip ? cable.a : cable.b).sub(from).setY(0);
    const length = dir.length() * 0.56;
    dir.normalize();
    const edge = (node === 6 ? 1.02 : node ? 0.72 : 0.05) + 0.1; // how far until it clears the rack or desk
    const points = [];
    for (let i = 0; i <= STEPS / 2; i++) {
      const u = i / STEPS;
      const s = (i / (STEPS / 2)) * length;
      const down = from.clone();
      if (s < edge) down.addScaledVector(dir, s);
      else if (s < edge + from.y) down.addScaledVector(dir, edge).setY(from.y - (s - edge) + 0.04);
      else down.addScaledVector(dir, s - from.y).setY(0.04);
      points.push(cable.at(flip ? 1 - u : u).lerp(down, fall));
    }
    for (let pass = 0; pass < 2 && fall > 0; pass++) {
      for (let i = 1; i < points.length - 1; i++) {
        points[i].multiplyScalar(2).add(points[i - 1]).add(points[i + 1]).divideScalar(4); // round the bends
      }
    }
    return points;
  }

  function rebuild(cable) {
    const fall = cable.up ? cable.fall : cable.fall ** 2;
    cable.halves.forEach((mesh, k) => {
      mesh.geometry.dispose();
      const curve = new THREE.CatmullRomCurve3(halfPoints(cable, k === 1, fall));
      mesh.geometry = new THREE.TubeGeometry(curve, STEPS, cable.used ? 0.048 : 0.026, 8);
    });
  }

  return {
    cables,
    hits: cables.map((cable) => cable.hit),
    setNetwork(up, route) {
      cables.forEach((cable, i) => {
        cable.up = up[i];
        cable.used = route.some((step) => step.link === i);
        rebuild(cable);
      });
    },
    paint(hover) {
      cables.forEach((cable, i) => {
        const name = i === hover ? 'hover' : !cable.up ? 'cut' : cable.used ? 'route' : 'idle';
        cable.halves.forEach((mesh) => (mesh.material = materials[name]));
      });
    },
    // Moves falling and rising cables; returns true while something moved.
    update(dt, instant) {
      let moved = false;
      cables.forEach((cable) => {
        const goal = cable.up ? 0 : 1;
        if (cable.fall === goal) return;
        cable.fall = instant ? goal : clamp(cable.fall + (goal ? dt * 2.1 : -dt * 1.8));
        rebuild(cable);
        moved = true;
      });
      return moved;
    },
    setNight(night) {
      materials.route.emissiveIntensity = night * 0.9;
      materials.idle.color.lerpColors(IDLE_CABLE[0], IDLE_CABLE[1], night);
    },
  };
}

/* ---------- racks, desk and project consoles ---------- */

export function buildRoom(scene, kit) {
  // One material for every model: colour and baked shading live in the vertices,
  // and the coloured parts light up at night.
  const uGlow = { value: 0 };
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.28 });
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = uGlow;
    shader.fragmentShader = `uniform float uGlow;\n${shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `vec3 vc = vColor.rgb;
       totalEmissiveRadiance += vc * smoothstep(.12, .5, max(vc.r, vc.g) - vc.b) * uGlow;`,
    )}`;
  };

  // A copy of one Blender model, plus the positions of its LEDs.
  const part = (name, castShadow = true) => {
    const source = kit[name];
    source.updateWorldMatrix(true, true);
    const from = source.isMesh ? source : source.getObjectByProperty('isMesh', true); // compression may park the mesh on a child
    const mesh = new THREE.Mesh(from.geometry, skin);
    mesh.applyMatrix4(from.matrixWorld);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.add(mesh);
    const leds = [];
    source.traverse((child) => child.name.includes('_led') && leds.push(child.getWorldPosition(new THREE.Vector3())));
    return { group, leds };
  };

  const matrix = new THREE.Matrix4();
  const skillUnits = [];
  const blinkers = [];
  const laptop = buildLaptop();
  let projectRack;

  const groups = NODES.map(([x, z], n) => {
    const node = new THREE.Group();
    node.position.set(x, 0, z);
    scene.add(node);
    if (n === 0) {
      node.rotation.y = DESK_TURN;
      node.add(part('desk').group, laptop.screen);
      return node;
    }

    const isProjects = n === NODES.length - 1;
    const scale = isProjects ? PROJECT_SCALE : 1;
    const rack = new THREE.Group();
    rack.position.z = 0.575 * scale;
    rack.scale.setScalar(scale);
    rack.add(part(`cab${CABINET[n]}`).group);
    node.add(rack);

    const leds = [];
    const place = (kind, slot) => {
      const { group, leds: local } = part(kind, false);
      group.position.set(0, BASE + slot * UNIT, 0.012);
      rack.add(group);
      const own = local.map((p) => p.add(group.position));
      if (n === SKILL_NODE) skillUnits.push({ kind, group, first: leds.length, own, out: 0 });
      leds.push(...own);
    };
    if (isProjects) {
      PROJECT_CONTENTS.forEach(([kind, slot]) => place(kind, slot));
      projectRack = rack;
    } else {
      let slot = 0;
      CONTENTS[n].split(' ').forEach((kind) => {
        if (slot + UNIT_HEIGHT[kind] > CABINET[n]) return;
        place(kind, slot);
        slot += UNIT_HEIGHT[kind];
      });
      while (slot < CABINET[n]) place('blank', slot++);
    }

    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.013, 0.013, 0.008), new THREE.MeshBasicMaterial(), leds.length);
    leds.forEach((p, i) => mesh.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z)));
    mesh.frustumCulled = false;
    rack.add(mesh);
    blinkers.push({
      mesh,
      leds: leds.map(() => ({ rate: 0.6 + Math.random() * 6, phase: Math.random() * 9, hot: Math.random() < 0.07 })),
    });
    return node;
  });
  const skillLeds = blinkers[SKILL_NODE - 1].mesh;

  const textures = new THREE.TextureLoader();
  const consoles = PROJECTS.map((project, i) => {
    const { group: tray } = part('tray');
    tray.position.set(0, PROJECT_Y[i] / PROJECT_SCALE - 0.012, 0.012);
    projectRack.add(tray);

    const { ctx, texture } = canvasTexture(1024, 96);
    ctx.fillStyle = '#eef5d8';
    ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = INK;
    ctx.font = `800 62px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(project.name, 10, 52);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.075), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }));
    label.position.set(-0.05, 0.012, 0.0285);

    const hinge = new THREE.Group();
    hinge.position.set(0, 0.03, -0.5);
    const { group: back } = part('screen');
    back.position.z = 0.02;
    const picture = new THREE.MeshBasicMaterial({ color: '#222233' });
    textures.load(project.image, (map) => {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      picture.map = map;
      picture.color.set('#ffffff');
      picture.needsUpdate = true;
    });
    const display = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.43), picture);
    display.position.set(0, 0.254, 0.0255);
    hinge.add(back, display);
    tray.add(label, hinge);
    return { tray, hinge };
  });

  const cabling = buildCables(scene);

  return {
    groups,
    laptop,
    cabling,
    tagPoints: groups.map((_, n) => (n === 0 ? new THREE.Vector3(NODES[0][0], 1.5, NODES[0][1]) : anchorOf(n).setY(anchorOf(n).y + 0.3))),
    setGlow(value) {
      uGlow.value = value;
    },
    blink(time, still) {
      blinkers.forEach(({ mesh, leds }) => {
        leds.forEach((led, i) => {
          const isOff = !still && Math.sin(time * led.rate + led.phase) < -0.35;
          mesh.setColorAt(i, LED_COLORS[isOff ? 0 : led.hot ? 1 : 2]);
        });
        mesh.instanceColor.needsUpdate = true;
      });
    },
    // How far console i is out: 0 closed, then the tray slides, then the screen flips up.
    openConsole(i, amount) {
      const { tray, hinge } = consoles[i];
      const t = amount * 1.7;
      tray.position.z = 0.012 + smooth(clamp(t)) * 0.74;
      hinge.rotation.x = Math.PI / 2 - smooth(clamp(t - 0.7)) * (Math.PI / 2 + 0.16);
      hinge.visible = t > 0.02;
    },
    // Slides the units of one kind out of the skills rack.
    slideSkill(kind, ease) {
      skillUnits.forEach((unit) => {
        const goal = unit.kind === kind ? 0.42 : 0;
        if (Math.abs(goal - unit.out) < 0.001) return;
        unit.out += (goal - unit.out) * ease;
        unit.group.position.z = 0.012 + unit.out;
        unit.own.forEach((p, i) => skillLeds.setMatrixAt(unit.first + i, matrix.makeTranslation(p.x, p.y, p.z + unit.out)));
        skillLeds.instanceMatrix.needsUpdate = true;
      });
    },
  };
}
