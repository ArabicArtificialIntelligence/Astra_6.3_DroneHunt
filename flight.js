import * as T from "./three.module.js";
const $ = (id) => document.getElementById(id),
  V = T.Vector3,
  pi = Math.PI;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(57, 1, 0.25, 5200);
const renderer = new T.WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
window.onresize = resize;
resize();
scene.fog = new T.FogExp2(0xc3e7ef, 0.00084);
const sky = new T.Mesh(
  new T.SphereGeometry(4500, 40, 26),
  new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader:
      "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
varying vec3 d;
void main(){vec3 v=normalize(d);float t=pow(clamp(v.y*1.55,0.,1.),.65);
vec3 col=mix(vec3(.88,.946,.97),vec3(.12,.54,.88),t);
col+=vec3(.35,.24,.11)*pow(max(dot(v,normalize(vec3(.6,.36,-1.))),0.),23.);
gl_FragColor=vec4(col,1.);}`,
  }),
);
scene.add(sky, new T.HemisphereLight(0xfffaff, 0x98c9ec, 1.65));
const sun = new T.DirectionalLight(0xfff0d6, 2.15);
sun.position.set(460, 690, 240);
scene.add(sun);
let seed = 723;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const mats = new Map();
function mesh(parent, geo, color, x = 0, y = 0, z = 0) {
  if (!mats.has(color))
    mats.set(color, new T.MeshStandardMaterial({ color, flatShading: true }));
  const m = new T.Mesh(geo, mats.get(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const plane = new T.Group();
scene.add(plane);
const red = 0xf54212,
  white = 0xfaf7e9,
  navy = 0x122337;
function body(x, y, z, w, h, l, color) {
  const m = mesh(plane, new T.SphereGeometry(1, 24, 14), color, x, y, z);
  m.scale.set(w, h, l);
  return m;
}
body(0, 0, 0, 0.84, 0.84, 4.45, red);
body(0, -0.15, 0, 0.852, 0.72, 4.39, white);
body(0, 0.63, -0.63, 0.65, 0.75, 1.83, 0x183854);
body(0, 0.65, -0.36, 0.67, 0.76, 0.085, navy);
body(0, 0.63, 0.55, 0.51, 0.58, 0.12, red);
body(0, 0, -3.69, 0.69, 0.7, 0.76, navy);
body(0, 0, -4.24, 0.38, 0.38, 0.48, white);
const prop = body(0, 0, -4.25, 0.11, 1.8, 0.055, navy);
function panel(points, color, height) {
  const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, z)));
  const m = mesh(
    plane,
    new T.ExtrudeGeometry(shape, {
      depth: 0.09,
      bevelSize: 0.035,
      bevelThickness: 0.04,
      bevelSegments: 1,
    }),
    color,
    0,
    height,
    0,
  );
  m.rotation.x = pi / 2;
  return m;
}
for (const s of [-1, 1]) {
  function wing(a, b, c, y) {
    const front = (x) => -1.82 + 0.23 * x,
      back = (x) => 0.76 - 0.035 * x;
    panel(
      [
        [s * a, front(a)],
        [s * b, front(b)],
        [s * b, back(b)],
        [s * a, back(a)],
      ],
      c,
      y,
    );
  }
  wing(0.28, 4.25, white, 0);
  wing(4.25, 4.7, navy, 0);
  wing(4.7, 5.1, white, 0);
  wing(5.1, 6.14, red, 0);
  panel(
    [
      [0, 2.32],
      [s * 2.34, 3.39],
      [s * 2.28, 4],
      [0, 4.12],
    ],
    red,
    0.23,
  );
  body(s * 6.1, 0, 0.1, 0.1, 0.11, 0.35, s > 0 ? 0x1aff99 : 0xff2511);
}
const fin = panel(
  [
    [0, 1.98],
    [1.95, 3.55],
    [2.01, 4.09],
    [0, 4.19],
  ],
  red,
  0,
);
fin.quaternion.setFromAxisAngle(new V(1, 1, 1).normalize(), (2 * pi) / 3);
fin.position.x = -0.045;
// Faceted terrain and trees share one vertex buffer.
const pos = [],
  rgb = [];
function tri(a, b, c, color) {
  pos.push(...a, ...b, ...c);
  const col = new T.Color(color).multiplyScalar(0.86 + rand() * 0.23);
  for (let i = 0; i < 3; i++) rgb.push(col.r, col.g, col.b);
}
function tree([x, y, z]) {
  const h = 5 + rand() * 12,
    w = h * 0.29;
  for (let i = 0; i < 5; i++) {
    const p = (j) => [
      x + w * Math.cos(j * 1.257),
      y - 2,
      z + w * Math.sin(j * 1.257),
    ];
    tri(p(i), [x, y + h, z], p(i + 1), 0x125c49);
  }
}
function island(x, z, R, H) {
  let prev;
  const n = 28,
    edge = Array.from({ length: n }, () => 0.84 + rand() * 0.31);
  for (let j = 0; j <= 12; j++) {
    const f = j / 12,
      row = [];
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * pi) / n,
        r = R * f * edge[i];
      const y =
        j === 12
          ? -3
          : j === 11
            ? 2
            : j === 10
              ? 7
              : H * (1 - f) ** 1.38 * (j ? 0.7 + rand() * 0.56 : 1);
      row.push([
        x + Math.cos(a) * r + (1 - f) * R * 0.14,
        y,
        z + Math.sin(a) * r,
      ]);
    }
    if (j)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          A = prev[i],
          B = prev[k],
          C = row[i],
          D = row[k];
        const tint =
          j === 12
            ? 0x8ce4d6
            : j === 11
              ? 0xffdc95
              : A[1] > 250
                ? 0xfafaff
                : A[1] > 148
                  ? 0x647782
                  : j > 7
                    ? 0x70b954
                    : 0x388352;
        tri(A, D, C, tint);
        tri(A, B, D, tint);
        if (j > 4 && j < 10 && C[1] < 140 && rand() < 0.56) tree(C);
      }
    prev = row;
  }
}
const path = (z) => 95 * (1 - Math.cos(z / 260));
for (let i = -3; i < 14; i++)
  for (const side of [-1, 1]) {
    const z = -i * 320 + rand() * 140;
    island(
      path(z) + side * (370 + rand() * 96),
      z,
      220 + rand() * 66,
      100 + rand() * 245,
    );
    island(path(z) + side * (870 + rand() * 200), z, 510, 280 + rand() * 510);
  }
island(178, -275, 96, 64);
island(-131, -475, 88, 42);
for (let i = 0; i < 8500; i++) {
  const x = rand() * 3000 - 1500,
    z = rand() * 5200 - 4200,
    l = rand() * 16 + 2;
  tri(
    [x, 0.24, z],
    [x + l, 0.24, z],
    [x + l * 0.6, 0.24, z - 1.4],
    rand() < 0.28 ? 0x83dedf : 0x1ba8be,
  );
}
const land = new T.BufferGeometry();
land.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
land.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
land.computeVertexNormals();
const terrain = new T.Mesh(
  land,
  new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
);
scene.add(terrain);
const down = new T.Raycaster(new V(), new V(0, -1, 0)),
  hits = [];
const sea = mesh(scene, new T.PlaneGeometry(9000, 9000), 0x068da9);
sea.rotation.x = -pi / 2;
const puff = new T.DodecahedronGeometry(1);
for (let j = 0; j < 90; j++) {
  const x = rand() * 3600 - 1800,
    y = 265 + rand() * 420,
    z = rand() * 5400 - 4300;
  for (let i = 0; i < 6; i++) {
    const m = mesh(
      scene,
      puff,
      0xffffff,
      x + rand() * 185,
      y + rand() * 30,
      z + rand() * 48,
    );
    m.scale.set(43 + rand() * 56, 19 + rand() * 40, 54);
  }
}
const gates = [];
for (let i = 0; i < 12; i++) {
  const z = -158 - i * 225,
    g = new T.Group();
  g.position.set(path(z), 120 + 22 * Math.sin(i * 1.3), z);
  g.rotation.y = Math.atan((95 / 260) * Math.sin(z / 260));
  const hoop = new T.Mesh(
    new T.TorusGeometry(33, 1.75, 10, 72),
    new T.MeshBasicMaterial({ color: 0xffa000 }),
  );
  g.add(hoop);
  for (let k = 0; k < 8; k++) {
    const stripe = new T.Mesh(
      new T.TorusGeometry(33, 1.87, 10, 6, 0.23),
      new T.MeshBasicMaterial({ color: 0xfff6ac }),
    );
    stripe.rotation.z = (k * pi) / 4;
    g.add(stripe);
  }
  scene.add(g);
  gates.push(g);
}
// One drone per approach. Only nearby drones can be targeted.
const drones = gates.map((g, i) => {
  const model = new T.Group();
  const hull = mesh(model, new T.OctahedronGeometry(1), 0x23273b);
  hull.scale.set(12, 4.4, 5);
  for (const side of [-1, 1]) {
    const pod = mesh(
      model,
      new T.DodecahedronGeometry(1),
      0xf02639,
      side * 8,
      0,
      0,
    );
    pod.scale.set(3, 3, 5);
    const rim = mesh(
      model,
      new T.TorusGeometry(3.9, 0.65, 6, 18),
      0xff273e,
      side * 8,
      0,
      0,
    );
    rim.rotation.x = 1.1;
  }
  const eye = new T.Mesh(
    new T.SphereGeometry(2.35, 12, 8),
    new T.MeshBasicMaterial({ color: 0xff3345 }),
  );
  eye.position.z = 3.2;
  model.add(eye);
  const core = new T.Mesh(
    new T.SphereGeometry(1.2),
    new T.MeshBasicMaterial({ color: 0xffefae }),
  );
  core.position.z = 5;
  model.add(core);
  const anchor = g.position.clone();
  anchor.z += 52;
  anchor.x = i === 0 ? 0 : path(anchor.z);
  scene.add(model);
  return { model, anchor, hp: 2, eye };
});
const bolts = [],
  sparks = [];
function pool(list, n, geo, color) {
  const mat = new T.MeshBasicMaterial({ color });
  for (let i = 0; i < n; i++) {
    const obj = new T.Mesh(geo, mat);
    scene.add(obj);
    obj.visible = false;
    list.push({ obj, v: new V(), life: 0 });
  }
}
pool(bolts, 24, new T.BoxGeometry(0.23, 0.23, 8), 0xffef6b);
pool(sparks, 72, new T.OctahedronGeometry(1), 0xff8720);
pool(sparks, 24, new T.OctahedronGeometry(1), 0xffed82);
let kills,
  elapsed,
  cooldown,
  rewardTime,
  mouseFire = false;
const aim = new V(),
  forward = new V(),
  ray = new T.Ray(),
  segment = new T.Line3(),
  nearest = new V();
function resetCombat() {
  kills = elapsed = cooldown = rewardTime = 0;
  for (const d of drones) {
    d.hp = 2;
    d.eye.material.color.setHex(0xff3345);
  }
  for (const item of [...bolts, ...sparks]) {
    item.life = 0;
    item.obj.visible = false;
  }
}
function reward(text) {
  $("reward").textContent = text;
  rewardTime = 0.8;
}
function explode(position, destroyed) {
  for (let i = 0; i < (destroyed ? 42 : 9); i++) {
    const particle = sparks.shift();
    sparks.push(particle);
    const { obj, v } = particle;
    obj.visible = true;
    obj.position.copy(position);
    v.randomDirection().multiplyScalar(
      (destroyed ? 36 : 19) * (0.35 + Math.random()),
    );
    particle.life = 0.24 + Math.random() * 0.46;
    obj.scale.setScalar(destroyed ? 2 : 1);
  }
}
function combat(dt, active) {
  elapsed += dt;
  cooldown -= dt;
  rewardTime -= dt;
  forward.set(0, 0, -1).applyQuaternion(plane.quaternion);
  ray.set(P, forward);
  let lock = null,
    range = 340;
  for (const [i, d] of drones.entries()) {
    const m = d.model;
    m.position.copy(d.anchor);
    m.position.x += Math.sin(elapsed * 1.15 + i) * (i === 0 ? 3 : 13);
    m.position.y += Math.sin(elapsed * 1.6 + i) * 3;
    m.rotation.z = 0.19 * Math.cos(elapsed * 1.15 + i);
    const dist = m.position.distanceTo(P);
    m.visible = d.hp > 0 && dist < 510 && P.z > m.position.z - 8;
    if (
      m.visible &&
      dist < range &&
      ray.distanceToPoint(m.position) < 9 + dist * 0.045 &&
      ray.direction.dot(nearest.subVectors(m.position, P)) > 0
    ) {
      lock = d;
      range = dist;
    }
  }
  ray.at(lock ? range : 155, aim);
  $("sight").classList.toggle("lock", !!lock);
  if (
    active &&
    cooldown <= 0 &&
    (keys.has("Space") || mouseFire || (mode === "phone" && input[3] === 1))
  ) {
    cooldown = 0.125;
    for (const side of [-1, 1]) {
      const bolt = bolts.find((b) => b.life <= 0);
      if (!bolt) break;
      const { obj, v } = bolt;
      obj.position
        .set(side * 3.1, 0, -1.65)
        .applyQuaternion(plane.quaternion)
        .add(P);
      v.subVectors(lock ? lock.model.position : aim, obj.position)
        .normalize()
        .multiplyScalar(400);
      obj.lookAt(lock ? lock.model.position : aim);
      obj.visible = true;
      bolt.life = 0.88;
    }
  }
  for (const b of bolts) {
    if (b.life <= 0 || !dt) continue;
    segment.start.copy(b.obj.position);
    b.obj.position.addScaledVector(b.v, dt);
    segment.end.copy(b.obj.position);
    b.life -= dt;
    for (const d of drones) {
      if (!d.model.visible) continue;
      segment.closestPointToPoint(d.model.position, true, nearest);
      if (nearest.distanceTo(d.model.position) > 8) continue;
      b.life = 0;
      d.hp--;
      explode(nearest, !d.hp);
      if (!d.hp) {
        d.model.visible = false;
        kills++;
        reward("DRONE DOWN   +100");
      } else d.eye.material.color.setHex(0xffffff);
      break;
    }
    b.obj.visible = b.life > 0;
  }
  for (const s of sparks)
    if (s.life > 0) {
      s.life -= dt;
      s.obj.position.addScaledVector(s.v, dt);
      s.v.y -= 32 * dt;
      s.obj.scale.multiplyScalar(Math.exp(-dt * 3));
      s.obj.visible = s.life > 0;
    }
  $("reward").hidden = !active || rewardTime <= 0;
  $("kills").textContent = kills;
  $("points").textContent = kills * 100 + score * 25;
  $("sight").hidden = mode === "menu" || gate === 12;
  if (!$("sight").hidden) {
    cam.updateMatrixWorld();
    aim.project(cam);
    $("sight").style.left = (aim.x + 1) * 50 + "%";
    $("sight").style.top = (1 - aim.y) * 50 + "%";
  }
}
renderer.domElement.onpointerdown = (e) => {
  if (e.button === 0) mouseFire = true;
};
window.addEventListener("pointerup", () => (mouseFire = false));
window.addEventListener("pointercancel", () => (mouseFire = false));
window.addEventListener("blur", () => (mouseFire = false));

let recovery = 0,
  mode = "menu",
  connected = false,
  paused = false,
  lastInput = -Infinity,
  input = [0, 0, 0.6],
  yaw,
  pitch,
  roll,
  throttle,
  speed,
  score,
  gate,
  offset = 0.12;
const keys = new Set(),
  P = plane.position;
function reset() {
  resetCombat();
  recovery = 0;
  P.set(0, 120, 0);
  yaw = pitch = roll = score = gate = 0;
  speed = 40;
  throttle = 0.6;
  paused = false;
  gates.forEach((g) => (g.visible = true));
}
reset();
let suspended = false;
function menu(next) {
  mode = next;
  paused = false;
  $("pair").hidden = next !== "menu";
  $("keys").hidden = next !== "keyboard";
  if (next === "menu") reset();
}
$("play").onclick = () => {
  menu("keyboard");
  $("play").blur();
};
$("connect").onclick = () => {
  if (suspended && connected && mode === "menu") {
    suspended = false;
    menu("phone");
  } else {
    suspended = connected;
    menu("menu");
  }
  $("connect").blur();
};
$("full").onclick = () => {
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  $("full").blur();
};
window.onkeydown = (e) => {
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "KeyR") reset();
  if (e.code === "Space" && mode !== "menu") e.preventDefault();
  if (e.code === "KeyP" && mode !== "menu") {
    e.preventDefault();
    paused = !paused;
  }
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => keys.clear();
async function pair() {
  try {
    const { url, qr } = await (await fetch("/pair")).json();
    $("qr").src = qr;
    $("address").textContent = new URL(url).origin;
    const ws = new WebSocket("ws://" + location.host + "/" + url.split("#")[1]);
    ws.onmessage = ({ data }) => {
      if (data === "online" || data === "offline") {
        suspended = false;
        connected = data === "online";
        lastInput = -Infinity;
        $("connect").classList.toggle("on", connected);
        $("status").textContent = connected ? "Phone connected" : "Pair phone";
      } else {
        input = JSON.parse(data);
        lastInput = performance.now();
        if (mode === "menu" && !suspended) menu("phone");
      }
    };
    ws.onclose = () => {
      connected = false;
      $("status").textContent = "Reconnecting…";
      setTimeout(pair, 1500);
    };
  } catch {
    setTimeout(pair, 1500);
  }
}
pair();
const damp = T.MathUtils.damp,
  clamp = T.MathUtils.clamp;
let before = performance.now();
function animate(now) {
  const dt = Math.min(0.065, (now - before) / 1000);
  before = now;
  const idle = mode === "menu",
    lost = mode === "phone" && (!connected || now - lastInput > 900);
  const message =
    now < recovery
      ? "Terrain contact · Restarting…"
      : paused
        ? "Paused · P to resume"
        : lost
          ? "Flight paused · Reconnect your phone"
          : idle && connected
            ? suspended
              ? "Scan to replace phone · Click Phone connected to resume"
              : "Tap Start motion on your phone"
            : gate === 12
              ? "Mission complete · " +
                (kills * 100 + score * 25) +
                " / 1500 points · R to restart"
              : "";
  $("notice").hidden = !message;
  $("notice").textContent = message;
  if (idle) {
    roll = 0.13 + 0.055 * Math.sin(now * 0.00075);
    P.y = 120 + Math.sin(now * 0.001) * 0.42;
  } else if (!paused && !lost && gate < 12 && now >= recovery) {
    let [x, y, t] = input;
    if (mode === "keyboard") {
      const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      x = axis("ArrowRight", "ArrowLeft");
      y = axis("ArrowUp", "ArrowDown");
      t = clamp(throttle + axis("KeyW", "KeyS") * dt * 0.45, 0, 1);
    }
    throttle = t;
    speed = damp(speed, 19 + t * 35, 2, dt);
    roll = damp(roll, -x * 1.07, 4, dt);
    pitch = damp(pitch, y * 0.49, 3.6, dt);
    yaw += (Math.tan(roll) * dt * 12) / speed;
    P.x -= Math.sin(yaw) * speed * dt * Math.cos(pitch);
    P.z -= Math.cos(yaw) * speed * dt * Math.cos(pitch);
    P.y = clamp(P.y + Math.sin(pitch) * speed * dt, 8, 650);
    const g = gates[gate];
    if (P.z <= g.position.z) {
      if (Math.hypot(P.x - g.position.x, P.y - g.position.y) < 32) {
        score++;
        reward("RING   +25");
      }
      gate++;
      g.visible = false;
    }
    if (Math.abs(P.x - path(P.z)) > 65) {
      down.ray.origin.set(P.x, 1000, P.z);
      hits.length = 0;
      down.intersectObject(terrain, false, hits);
      if (hits.length && hits[0].point.y > P.y - 1) {
        reset();
        recovery = now + 1400;
      }
    }
    if (Math.abs(P.x) > 1650 || P.z > 850) reset();
  }
  plane.rotation.set(pitch, yaw, roll, "YXZ");
  prop.rotation.z += dt * 44;
  cam.position
    .copy(P)
    .add(
      new V(0, 5.35, 15.6).applyEuler(new T.Euler(pitch * 0.67, yaw, 0, "YXZ")),
    );
  cam.lookAt(
    P.clone().add(
      new V(0, 1.8, -20).applyEuler(new T.Euler(pitch * 0.74, yaw, 0, "YXZ")),
    ),
  );
  cam.rotateZ(roll * 0.14);
  offset = damp(offset, idle ? 0.135 : 0, 5, dt);
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    -offset * innerWidth,
    0,
    innerWidth,
    innerHeight,
  );
  sky.position.copy(cam.position);
  sea.position.set(P.x, 0, P.z);
  const deg = ((Math.round((-yaw * 180) / pi) % 360) + 360) % 360;
  $("heading").textContent =
    String(deg).padStart(3, "0") +
    "° " +
    ["N", "NE", "E", "SE", "S", "SW", "W", "NW", "N"][Math.round(deg / 45)];
  $("alt").textContent = Math.round(P.y);
  $("power").textContent = Math.round(throttle * 100);
  $("speed").textContent = Math.round(speed * 3.6);
  $("count").textContent = score;
  const active = !idle && !paused && !lost && gate < 12 && now >= recovery;
  combat(active ? dt : 0, active);
  renderer.render(scene, cam);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
