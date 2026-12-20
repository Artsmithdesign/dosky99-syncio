// Generic still-wine bottle rendered with an orthographic camera where
// 1 world unit = 1 CSS pixel, so the bottle can be placed over DOM anchors.
// Shape is a placeholder until the client's bottle references arrive.
import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  Group,
  Mesh,
  LatheGeometry,
  CylinderGeometry,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector2,
  Color,
  PMREMGenerator,
  TextureLoader,
  SRGBColorSpace,
  NeutralToneMapping,
  DirectionalLight,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const BOTTLE_HEIGHT = 3.15; // model units
const BODY_R = 0.5;
const LABEL_H = 1.45;
const LABEL_ASPECT = 344 / 1040; // supplied label art
const LABEL_CENTER = 0.97;

// [radius, y] from the base up.
const PROFILE = [
  [0, 0], [0.47, 0], [0.5, 0.03], [0.5, 1.9], [0.49, 2.0], [0.45, 2.12],
  [0.36, 2.24], [0.26, 2.34], [0.2, 2.42], [0.172, 2.5], [0.165, 2.6],
  [0.165, 3.0], [0.18, 3.02], [0.18, 3.12], [0.16, 3.15], [0, 3.15],
];

export async function createBottleScene(canvas, varietals) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 1;
  room.dispose();
  pmrem.dispose();

  const key = new DirectionalLight(0xffe9c4, 1.4);
  key.position.set(-2, 3, 4);
  scene.add(key);

  const camera = new OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  camera.position.z = 1000;

  const loader = new TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = {};
  await Promise.all(
    varietals.map(async (v) => {
      const t = await loader.loadAsync(v.label);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = maxAniso;
      textures[v.key] = t;
    }),
  );
  const glassColors = Object.fromEntries(varietals.map((v) => [v.key, new Color(v.glass)]));

  const glass = new MeshPhysicalMaterial({
    roughness: 0.1,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  // Flat print, no gloss: the label must read as paper, not foil.
  const paper = new MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  // Black foil capsule to match the black label on every varietal.
  const foil = new MeshStandardMaterial({ color: 0x141011, roughness: 0.45, metalness: 0.4 });

  const bottle = new Group();
  const half = BOTTLE_HEIGHT / 2;
  bottle.add(
    new Mesh(new LatheGeometry(PROFILE.map(([r, y]) => new Vector2(r, y - half)), 96), glass),
  );
  const theta = (LABEL_H * LABEL_ASPECT) / BODY_R;
  const label = new Mesh(
    new CylinderGeometry(BODY_R + 0.004, BODY_R + 0.004, LABEL_H, 64, 1, true, -theta / 2, theta),
    paper,
  );
  label.position.y = LABEL_CENTER - half;
  const capsule = new Mesh(new CylinderGeometry(0.186, 0.172, 0.62, 64), foil);
  capsule.position.y = 2.85 - half;
  bottle.add(label, capsule);
  scene.add(bottle);

  let width = 1;
  let height = 1;
  function resize(w, h) {
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    camera.updateProjectionMatrix();
  }

  // pose: { x, y, h } in CSS px (centre and height), rotation in radians,
  // from/to varietal keys and mix 0..1 between them.
  function render({ x, y, h, rotation, from, to, mix }) {
    bottle.scale.setScalar(h / BOTTLE_HEIGHT);
    bottle.position.set(x - width / 2, height / 2 - y, 0);
    bottle.rotation.y = rotation;
    glass.color.lerpColors(glassColors[from], glassColors[to], mix);
    const map = textures[mix < 0.5 ? from : to];
    if (paper.map !== map) {
      paper.map = map;
      paper.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  function dispose() {
    scene.traverse((o) => o.geometry && o.geometry.dispose());
    [glass, paper, foil].forEach((m) => m.dispose());
    Object.values(textures).forEach((t) => t.dispose());
    scene.environment.dispose();
    renderer.dispose();
  }

  return { resize, render, dispose };
}
