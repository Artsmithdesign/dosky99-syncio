// Still-wine bottle rendered with an orthographic camera where
// 1 world unit = 1 CSS pixel, so the bottle can be placed over DOM anchors.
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
  CanvasTexture,
  SRGBColorSpace,
  NeutralToneMapping,
  DirectionalLight,
  MeshBasicMaterial,
  AdditiveBlending,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { LABEL_W as LABEL_PX_W, LABEL_H as LABEL_PX_H } from "./label.js";

// Proportions measured from the client's Bordeaux reference photo
// (body width / height = 0.2385). Body radius is 0.5 model units.
export const BOTTLE_HEIGHT = 4.193; // model units
const BODY_R = 0.5;
const LABEL_H = 1.35;
const LABEL_ASPECT = LABEL_PX_W / LABEL_PX_H; // label.js canvas
const LABEL_CENTER = 1.45;

// Glass, [radius, y] from the base up.
const PROFILE = [
  [0, 0], [0.13, 0.004], [0.287, 0.021], [0.375, 0.042], [0.425, 0.063],
  [0.466, 0.096], [0.483, 0.138], [0.49, 0.172], [0.4985, 0.411], [0.5, 2.642],
  [0.491, 2.7], [0.473, 2.776], [0.4425, 2.843], [0.412, 2.893], [0.374, 2.944],
  [0.335, 2.985], [0.29, 3.019], [0.26, 3.052], [0.232, 3.09], [0.211, 3.149],
  [0.2025, 3.224], [0.195, 3.396], [0.185, 4.08], [0, 4.08],
];

// Capsule (foil), sits just outside the glass: long sleeve plus top bead.
const CAPSULE = [
  [0.2, 3.396], [0.19, 3.652], [0.182, 3.925], [0.186, 3.967], [0.194, 4.088],
  [0.176, 4.168], [0.14, 4.185], [0, 4.193],
];

// A soft diagonal band of light, swept across the label as a glint.
function glintTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 256, 100);
  g.addColorStop(0.38, "rgba(255,236,190,0)");
  g.addColorStop(0.5, "rgba(255,236,190,0.9)");
  g.addColorStop(0.62, "rgba(255,236,190,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export async function createBottleScene(canvas, varietals, labels, { pixelRatio = 2 } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 1.2;
  room.dispose();
  pmrem.dispose();

  const key = new DirectionalLight(0xffe9c4, 1.4);
  key.position.set(-2, 3, 4);
  scene.add(key);

  const camera = new OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  camera.position.z = 1000;

  // labels: { key: <canvas> } drawn by label.js.
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = {};
  for (const v of varietals) {
    const t = new CanvasTexture(labels[v.key]);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = maxAniso;
    textures[v.key] = t;
  }
  const glassColors = Object.fromEntries(varietals.map((v) => [v.key, new Color(v.glass)]));

  const glass = new MeshPhysicalMaterial({
    roughness: 0.06,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  // The shoulder and neck caught the brightest studio reflections and read
  // as chrome. Fade the glass's reflections down from the shoulder up,
  // leaving the body (and the label's sheen) as it was.
  const SHOULDER_START = 2.4 - BOTTLE_HEIGHT / 2;
  const SHOULDER_END = 2.85 - BOTTLE_HEIGHT / 2;
  glass.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vBottleY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBottleY = position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vBottleY;")
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        float topDim = mix(1.0, 0.12, smoothstep(${SHOULDER_START.toFixed(3)}, ${SHOULDER_END.toFixed(3)}, vBottleY));
        reflectedLight.directSpecular *= topDim;
        reflectedLight.indirectSpecular *= topDim;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularDirect *= topDim;
          clearcoatSpecularIndirect *= topDim;
        #endif`,
      );
  };
  // Flat print, no gloss: the label must read as paper, not foil.
  const paper = new MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  // Black capsule to match the black label on every varietal: matte, so the
  // top of the bottle does not glare.
  const foil = new MeshStandardMaterial({ color: 0x0f0c0d, roughness: 0.85, metalness: 0, envMapIntensity: 0.5 });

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
  const capsule = new Mesh(
    new LatheGeometry(CAPSULE.map(([r, y]) => new Vector2(r, y - half)), 96),
    foil,
  );
  // Glint: an additive band laid just over the label, hidden at rest.
  const glintMat = new MeshBasicMaterial({
    map: glintTexture(),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    opacity: 0.7,
  });
  const glint = new Mesh(
    new CylinderGeometry(BODY_R + 0.007, BODY_R + 0.007, LABEL_H, 64, 1, true, -theta / 2, theta),
    glintMat,
  );
  glint.position.y = label.position.y;
  glint.visible = false;
  bottle.add(label, capsule, glint);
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

  function setPixelRatio(r) {
    renderer.setPixelRatio(r);
    resize(width, height);
  }

  // pose: { x, y, h } in CSS px (centre and height), rotation in radians,
  // from/to varietal keys and mix 0..1 between them. light: key light x
  // (the idle sweep); glint: 0..1 progress of the label glint, 0 = off.
  function render({ x, y, h, rotation, from, to, mix, light = -2, glint: g = 0 }) {
    key.position.x = light;
    glint.visible = g > 0 && g < 1;
    glintMat.map.offset.x = 1 - g * 2;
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
    glintMat.map.dispose();
    [glass, paper, foil, glintMat].forEach((m) => m.dispose());
    Object.values(textures).forEach((t) => t.dispose());
    scene.environment.dispose();
    renderer.dispose();
  }

  return { resize, render, setPixelRatio, dispose };
}
