import * as THREE from 'three';

const FLOOR_Y = -0.14; // the racks stand on a platform, the floor lies a step lower
const TILE = 1.2;

function repeating(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  return texture;
}

// Raised-floor tiles, 4 × 4 per repeat. `perforated` lists the tiles that let cold air through.
function tileTexture(perforated = []) {
  return repeating(1024, 1024, (ctx) => {
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        const shade = 250 - ((x * 7 + y * 5) % 4) * 3;
        ctx.fillStyle = `rgb(${shade} ${shade} ${shade})`;
        ctx.fillRect(x * 256, y * 256, 256, 256);
        if (perforated.includes(`${x},${y}`)) {
          ctx.fillStyle = 'rgb(0 0 0 / 0.34)';
          for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
              ctx.beginPath();
              ctx.arc(x * 256 + 40 + i * 22, y * 256 + 40 + j * 22, 5.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.strokeStyle = 'rgb(0 0 0 / 0.2)';
        ctx.lineWidth = 4;
        ctx.strokeRect(x * 256, y * 256, 256, 256);
      }
    }
  });
}

function wallTexture() {
  return repeating(512, 512, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 512);
    const shade = ctx.createLinearGradient(0, 0, 0, 512);
    shade.addColorStop(0, 'rgb(0 0 0 / 0)');
    shade.addColorStop(1, 'rgb(0 0 0 / 0.1)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgb(0 0 0 / 0.16)';
    ctx.fillRect(0, 0, 5, 512);
    ctx.fillStyle = 'rgb(255 255 255 / 0.7)';
    ctx.fillRect(5, 0, 4, 512);
  });
}

/** The room around the racks: floor, platform, back wall and its light strips. */
export function buildShell(scene, day, night) {
  const surface = (options) => new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.25, ...options });

  const floorMap = tileTexture();
  floorMap.repeat.set(140 / (4 * TILE), 140 / (4 * TILE));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), surface({ map: floorMap, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;

  const [width, depth, radius] = [16.8, 10.8, 0.5];
  const outline = new THREE.Shape();
  outline.moveTo(-width / 2 + radius, -depth / 2);
  outline.lineTo(width / 2 - radius, -depth / 2).quadraticCurveTo(width / 2, -depth / 2, width / 2, -depth / 2 + radius);
  outline.lineTo(width / 2, depth / 2 - radius).quadraticCurveTo(width / 2, depth / 2, width / 2 - radius, depth / 2);
  outline.lineTo(-width / 2 + radius, depth / 2).quadraticCurveTo(-width / 2, depth / 2, -width / 2, depth / 2 - radius);
  outline.lineTo(-width / 2, -depth / 2 + radius).quadraticCurveTo(-width / 2, -depth / 2, -width / 2 + radius, -depth / 2);
  const platformMap = tileTexture(['1,0', '3,2']);
  platformMap.repeat.set(1 / (4 * TILE), 1 / (4 * TILE)); // extruded shapes use world units as texture coordinates
  const platform = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, { depth: -FLOOR_Y - 0.03, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 }),
    surface({ map: platformMap, roughness: 0.85 }),
  );
  platform.rotation.x = -Math.PI / 2;
  platform.position.set(-0.2, FLOOR_Y, -0.5);

  const wallMap = wallTexture();
  wallMap.repeat.set(100 / 2.4, 1);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(100, 9), surface({ map: wallMap, roughness: 0.9 }));
  wall.position.set(0, 4.5 + FLOOR_Y, -9.5);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(100, 0.16, 0.08), new THREE.MeshBasicMaterial());
  strip.position.set(0, 3.1, -9.44);
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(100, 0.24, 0.1), wall.material);
  skirting.position.set(0, FLOOR_Y + 0.12, -9.44);

  [floor, platform, wall].forEach((mesh) => (mesh.receiveShadow = true));
  platform.castShadow = true;
  scene.add(floor, platform, wall, strip, skirting);

  return {
    setNight(t) {
      floor.material.color.lerpColors(day.floor, night.floor, t);
      platform.material.color.lerpColors(day.platform, night.platform, t);
      wall.material.color.lerpColors(day.wall, night.wall, t);
      strip.material.color.lerpColors(day.strip, night.strip, t);
    },
  };
}
