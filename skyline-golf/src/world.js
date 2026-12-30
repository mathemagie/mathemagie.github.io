import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { surface, random, skyline, sign, windows, bonus } from "./art.js";

export const distance = 50,
  top = 13,
  row = 3.88;
export const layout = { step: 4.7 };
export function paneCenter(i) {
  return [((i % 8) - 3.5) * layout.step, top - (Math.floor(i / 8) + 0.5) * row];
}
export function hitIndex(x, y) {
  const u = x / layout.step + 4,
    v = (top - y) / row;
  if (
    u < 0 ||
    u >= 8 ||
    v < 0 ||
    v >= 5 ||
    Math.abs((u % 1) - 0.5) > 0.431 ||
    Math.abs((v % 1) - 0.5) > 0.41
  )
    return -1;
  return Math.floor(u) + 8 * Math.floor(v);
}
const vector = (x, y, z) => new T.Vector3(x, y, z);
function texture(img) {
  const tex = new T.CanvasTexture(img);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function grain(base, n) {
  const c = surface(768, 768),
    r = random(45);
  c.fillStyle = base;
  c.fillRect(0, 0, 768, 768);
  for (let i = 0; i < n; i++) {
    c.fillStyle = r() < 0.5 ? "#070a2666" : "#fff79d50";
    c.fillRect(r() * 768, r() * 768, 1 + r() * 2, 1 + r() * 3);
  }
  return c;
}
function grass() {
  const c = grain("#2d8560", 170000);
  for (let i = 0; i < 8; i += 2) {
    c.fillStyle = "#063c3619";
    c.fillRect(96 * i, 0, 96, 768);
  }
  c.strokeStyle = "#fffdd4d6";
  c.lineWidth = 5;
  for (const x of [36, 732]) {
    c.beginPath();
    c.moveTo(x, 194);
    c.lineTo(x, 37);
    c.lineTo(x + (x > 400 ? -110 : 110), 37);
    c.stroke();
  }
  for (let i = 0; i < 3; i++) {
    c.fillStyle = "#f7ffbcad";
    c.fillRect(380, 95 + i * 68, 8, 36);
  }
  return texture(c.canvas);
}
function ballMap(diffuse = false) {
  const c = surface(1024, 512);
  c.fillStyle = "white";
  c.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 20; j++) {
    const n = Math.floor(40 * Math.sin((Math.PI * (j + 0.5)) / 20));
    for (let i = 0; i < n; i++) {
      c.save();
      c.translate(((i + 0.5 * (j % 2)) * 1024) / n, (j + 0.5) * 25.6);
      c.scale(40 / n, 1);
      if (diffuse) {
        const g = c.createLinearGradient(-6, -9, 4, 9);
        g.addColorStop(0, "#8294a8");
        g.addColorStop(0.65, "#efedf0");
        g.addColorStop(1, "#ffffff");
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 9, 0, 7);
        c.fill();
        c.restore();
        continue;
      }
      const g = c.createRadialGradient(0, 0, 1, 0, 0, 11);
      g.addColorStop(0, "#383838");
      g.addColorStop(1, "#fff");
      c.fillStyle = g;
      c.fillRect(-11, -11, 22, 22);
      c.restore();
    }
  }
  return diffuse ? texture(c.canvas) : new T.CanvasTexture(c.canvas);
}
export function makeWorld(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.05, 300);
  scene.background = new T.Color("#ffb383");
  const sun = new T.DirectionalLight("#fff0c6", 2.4);
  sun.position.set(-5, 7, -4);
  scene.add(sun, new T.HemisphereLight("#fffaff", "#aa7494", 1.8));
  const cube = new T.BoxGeometry(),
    quad = new T.PlaneGeometry();
  function mesh(parent, geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function plane(parent, x, y, z, w, h, mat) {
    const m = mesh(parent, quad, mat, x, y, z);
    m.scale.set(w, h, 1);
    return m;
  }
  const flat = (color) => new T.MeshBasicMaterial({ color });
  const mapped = (map, transparent = false) =>
    new T.MeshBasicMaterial({ map, transparent });
  const sky = plane(scene, 0, 0, -174, 1, 1, flat("white"));
  const hotel = new T.Group();
  scene.add(hotel);
  hotel.position.z = -distance;
  // Bake the rigid masonry into a single draw call.
  const pieces = [];
  function masonry(x, y, z, w, h, d, hex) {
    const g = cube.clone().scale(w, h, d).translate(x, y, z),
      color = new T.Color(hex);
    const rgb = [];
    for (let i = 0; i < 24; i++) {
      const k = [0.44, 1, 0.98, 0.46, 0.88, 0.6][Math.floor(i / 4)];
      rgb.push(color.r * k, color.g * k, color.b * k);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    pieces.push(g);
  }
  const cream = "#ffd39c",
    rust = "#c26848",
    rim = "#ffe0b5";
  masonry(0, -8, -4.4, 39, 43, 8, "#392c42");
  masonry(0, 13.69, -3.3, 40.2, 0.53, 8.5, cream);
  masonry(0, 13.33, -0.1, 39.65, 0.24, 0.8, rust);
  masonry(0, 14.26, -4, 13.4, 1.4, 3, "#90534c");
  for (const x of [-16, 13, 16]) {
    masonry(x, 14.42, -3, 2.4, 1.1, 2, "#836066");
    for (let i = 0; i < 4; i++)
      masonry(x, 14.1 + i * 0.19, -1.96, 2.15, 0.09, 0.1, "#513948");
  }
  for (const x of [-6, -3, 0, 3, 6])
    masonry(x, 15, -0.9, 0.13, 2.5, 0.1, "#633f4a");
  for (const x of [-12, 11]) {
    masonry(x, 15, -4, 0.09, 5, 0.09, "#423144");
    for (let j = 0; j < 3; j++)
      masonry(x, 16 + j * 0.55, -4, 2.6 - j * 0.66, 0.065, 0.09, "#423144");
  }
  for (let i = 0; i <= 8; i++) {
    const x = (i - 4) * 4.7;
    masonry(x, -8, 0.03, 0.64, 42.4, 0.74, cream);
    masonry(x - 0.18, -8, 0.41, 0.13, 42.4, 0.05, rim);
    if (i === 0 || i === 8) {
      masonry(x * 1.024, -8, 0.08, 1.28, 43, 0.9, rust);
      masonry(x * 1.024, -8, 0.55, 0.6, 43, 0.11, cream);
    }
  }
  for (let j = 0; j < 11; j++) {
    const y = top - j * row;
    masonry(0, y, -0.02, 38, 0.68, 0.85, rust);
    masonry(0, y + 0.04, 0.29, 38.5, 0.28, 0.84, cream);
    masonry(0, y + 0.18, 0.69, 38.5, 0.06, 0.12, rim);
    masonry(0, y - 0.25, 0.25, 38, 0.14, 0.12, "#713e42");
  }
  mesh(
    hotel,
    mergeGeometries(pieces),
    new T.MeshBasicMaterial({ vertexColors: true }),
    0,
    0,
    0,
  );
  const logo = plane(
    hotel,
    0,
    16.05,
    -0.65,
    16.1,
    4.78,
    mapped(texture(sign()), true),
  );
  const glazing = mapped(texture(windows())),
    gold = mapped(texture(bonus()));
  const panes = [];
  for (let i = 0; i < 80; i++) {
    const geo = quad.clone(),
      uv = geo.attributes.uv;
    for (let j = 0; j < 4; j++)
      uv.setXY(
        j,
        ((i % 8) + uv.getX(j)) / 8,
        1 - ((Math.floor(i / 8) % 5) + 1 - uv.getY(j)) / 5,
      );
    const [x, y] = paneCenter(i);
    const m = mesh(hotel, geo, glazing, x, y, 0);
    m.scale.set(4.06, 3.2, 1);
    m.userData.geo = geo;
    panes.push(m);
  }
  // A broken pane retains an irregular fringe of reflective glass.
  const randomEdge = random(355),
    edgeVertices = [];
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2,
      cos = Math.cos(a),
      sin = Math.sin(a);
    function vertex(x, y) {
      edgeVertices.push(cos * x - sin * y, sin * x + cos * y, 0);
    }
    for (let n = 0; n < 16; n++) {
      const x = n / 16 - 0.5;
      vertex(x, 0.5);
      vertex(x + 0.0625, 0.5);
      vertex(x + randomEdge() * 0.08, 0.49 - randomEdge() ** 2 * 0.16);
    }
  }
  const edge = new T.BufferGeometry();
  edge.setAttribute("position", new T.Float32BufferAttribute(edgeVertices, 3));
  const fracture = new T.MeshBasicMaterial({
    color: "#a9e3ed",
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.81,
  });
  function updatePanes(broken, stars) {
    panes.forEach((p, i) => {
      if (broken.has(i)) {
        p.material = fracture;
        p.geometry = edge;
        return;
      }
      const special = stars.has(i);
      p.material = special ? gold : glazing;
      p.geometry = special ? quad : p.userData.geo;
    });
  }
  function box(parent, x, y, z, w, h, d, mat) {
    const m = mesh(parent, cube, mat, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  const roof = new T.Group();
  scene.add(roof);
  const tiles = grain("#bc8673", 52000);
  tiles.fillStyle = "#382b4355";
  tiles.fillRect(0, 0, 768, 4);
  tiles.fillRect(0, 0, 4, 768);
  tiles.fillStyle = "#ffe2a199";
  tiles.fillRect(0, 4, 768, 3);
  tiles.fillRect(4, 0, 3, 768);
  const concrete = texture(tiles.canvas);
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping;
  concrete.repeat.set(18, 6);
  box(roof, 0, -0.17, 0, 27, 0.3, 9, mapped(concrete));
  box(roof, 0, 0.045, -4.27, 27, 0.16, 0.41, flat("#995e57"));
  box(roof, 0, 0.15, -4.27, 27, 0.053, 0.46, flat("#ffc383"));
  box(roof, 0, 0.001, -0.15, 3.58, 0.05, 4.5, flat("#122e36"));
  const mat = plane(roof, 0, 0.028, -0.15, 3.49, 4.42, mapped(grass()));
  mat.rotation.x = -Math.PI / 2;
  const shadow = surface(180, 180),
    g = shadow.createRadialGradient(90, 90, 0, 90, 90, 90);
  g.addColorStop(0, "#071532cc");
  g.addColorStop(0.7, "#06162b80");
  g.addColorStop(1, "#07173000");
  shadow.fillStyle = g;
  shadow.fillRect(0, 0, 180, 180);
  const sh = mapped(texture(shadow.canvas), true);
  function shade(x, z, w, h) {
    const m = plane(roof, x, 0.031, z, w, h, sh);
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  shade(0, 0.01, 0.115, 0.13);
  const ballShadow = shade(0.14, 0.125, 0.36, 0.225),
    clubShadow = shade(0.53, 0.235, 0.73, 0.47);
  mesh(
    roof,
    new T.CylinderGeometry(0.038, 0.013, 0.089, 20),
    new T.MeshStandardMaterial({ color: "#ff6a30" }),
    0,
    0.074,
    0,
  );
  const ball = mesh(
    scene,
    new T.SphereGeometry(0.092, 64, 48),
    new T.MeshStandardMaterial({
      color: 0xffffff,
      map: ballMap(true),
      bumpMap: ballMap(),
      bumpScale: 0.016,
      roughness: 0.48,
    }),
    0,
    0.199,
    0,
  );
  const club = new T.Group();
  roof.add(club);
  club.position.set(0.34, 0.14, 0.044);
  function rod(a, b, r, mat, r2 = r) {
    const dir = b.clone().sub(a);
    const m = mesh(
      club,
      new T.CylinderGeometry(r2, r, dir.length(), 24),
      mat,
      0,
      0,
      0,
    );
    m.position.lerpVectors(a, b, 0.5);
    m.quaternion.setFromUnitVectors(vector(0, 1, 0), dir.normalize());
    return m;
  }
  const metal = new T.MeshStandardMaterial({
    color: "#c6d6e5",
    metalness: 0.27,
    roughness: 0.22,
  });
  const dark = new T.MeshStandardMaterial({
    color: "#172333",
    roughness: 0.23,
  });
  const lime = new T.MeshStandardMaterial({ color: "#caff40" });
  const head = mesh(club, new T.SphereGeometry(1, 48, 32), dark, 0, 0, 0);
  head.scale.set(0.23, 0.115, 0.17);
  const face = mesh(
    club,
    new T.CylinderGeometry(0.152, 0.163, 0.042, 48),
    metal,
    0,
    0,
    0.158,
  );
  face.rotation.x = Math.PI * 0.44;
  face.scale.set(1.37, 1, 0.64);
  for (let j = -3; j <= 3; j++)
    box(
      club,
      0,
      j * 0.017,
      0.182 - j * 0.00324,
      0.294 - Math.abs(j) * 0.018,
      0.005,
      0.004,
      flat("#394356"),
    );
  box(club, 0, 0.115, 0, 0.016, 0.005, 0.12, lime);
  const base = vector(0.155, 0.025, 0),
    end = vector(1.95, 0.72, 1.56);
  const along = (t) => base.clone().lerp(end, t);
  rod(base, along(0.12), 0.046, dark, 0.026);
  rod(along(0.12), end, 0.025, metal, 0.038);
  rod(along(0.12), along(0.15), 0.027, lime);
  rod(along(0.16), along(0.185), 0.027, dark);
  rod(along(0.53), end, 0.045, dark, 0.065);
  rod(along(0.54), along(0.56), 0.05, lime);
  function resize() {
    const w = innerWidth,
      h = innerHeight,
      a = w / h;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 2100 / w));
    renderer.setSize(w, h, false);
    camera.aspect = a;
    camera.updateProjectionMatrix();
    const scale = Math.min(1, a * 1.28);
    hotel.scale.x = scale;
    layout.step = 4.7 * scale;
    logo.scale.x = 16.1 / Math.sqrt(scale);
    sky.material.map?.dispose();
    sky.material.map = texture(skyline(a));
    sky.material.needsUpdate = true;
    sky.scale.set(190 * a, 190, 1);
    sky.position.y = -4.5;
  }
  resize();
  return {
    camera,
    scene,
    renderer,
    ball,
    club,
    clubShadow,
    ballShadow,
    resize,
    updatePanes,
    roof,
  };
}
