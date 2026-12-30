import * as T from "three";
import { makeWorld, paneCenter, hitIndex, distance, layout } from "./world.js";
import {
  flight,
  charge,
  shotTime,
  height,
  launch,
  perfect,
} from "./physics.js";

const $ = (s) => document.querySelector(s);
const view = $("#view"),
  dialog = $("dialog"),
  target = $("#reticle"),
  tip = $("#tip"),
  feedback = $("#feedback");
const touch = matchMedia("(pointer:coarse)").matches;
const clamp = T.MathUtils.clamp;
let audio,
  muted = false;
function sound(type) {
  if (muted || !audio) return;
  const rate = audio.sampleRate,
    len = type === 1 ? 0.71 : 0.21;
  const buffer = audio.createBuffer(1, Math.floor(rate * len), rate),
    arr = buffer.getChannelData(0);
  for (let i = 0; i < arr.length; i++) {
    const t = i / rate,
      n = Math.random() * 2 - 1;
    if (type === 1) arr[i] = n * 0.59 * Math.exp(-t * 18);
    else if (type === 0)
      arr[i] =
        (0.6 * Math.sin(5700 * t) + 0.47 * n) * Math.exp(-t * 48) +
        0.09 * n * Math.sin(t * 15) * Math.exp(-t * 14);
    else arr[i] = (0.4 * Math.sin(650 * t) + 0.2 * n) * Math.exp(-t * 26);
  }
  if (type === 1)
    for (let k = 0; k < 23; k++) {
      const start = Math.floor(Math.random() ** 2 * 0.42 * rate),
        f = 9000 + Math.random() * 35000;
      for (let i = start; i < arr.length; i++) {
        const t = (i - start) / rate;
        arr[i] += 0.087 * Math.sin(f * t) * Math.exp(-t * 25);
      }
    }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}
function unlock() {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
}
function toggle() {
  muted = !muted;
  $("#audio use").setAttribute("href", muted ? "#mute" : "#sound");
  $("#audio").ariaLabel = muted ? "Activer le son" : "Couper le son";
  unlock();
}
function start() {
  const {
    scene,
    camera,
    renderer,
    ball,
    club,
    clubShadow,
    ballShadow,
    resize,
    updatePanes,
    roof,
  } = makeWorld(view);
  const aim = new T.Vector2(),
    origin = new T.Vector3(0, 1.35, 3.3),
    point = new T.Vector3();
  const dots = new T.Group();
  scene.add(dots);
  const sphere = new T.SphereGeometry(1, 12, 8),
    white = new T.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 32; i++) dots.add(new T.Mesh(sphere, white));
  const trail = new T.Group();
  scene.add(trail);
  for (let i = 0; i < 32; i++) {
    const m = new T.Mesh(
      sphere,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.36 * (1 - i / 32),
        depthWrite: false,
      }),
    );
    m.scale.setScalar(0.078 * (1 - i / 35));
    trail.add(m);
  }
  const shards = [];
  const tri = new T.BufferGeometry();
  tri.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.5, -0.4, 0, 0.5, -0.5, 0, 0.18, 0.67, 0],
      3,
    ),
  );
  const colors = [0xfff9d4, 0x68d4db, 0xdafbff, 0x9ec9da, 0xffbd36].map(
    (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
  );
  for (let i = 0; i < 96; i++) {
    const m = new T.Mesh(tri, colors[i % 4]);
    m.visible = false;
    scene.add(m);
    shards.push({ m, v: new T.Vector3(), spin: Math.random() * 17 - 8 });
  }
  const READY = 0,
    CHARGE = 1,
    SWING = 2,
    AIR = 3,
    HIT = 4;
  let state,
    score,
    balls,
    broken,
    stars,
    streak,
    time,
    power,
    duration,
    pointer,
    record = 0,
    dirty = true;
  try {
    record = Number(localStorage.skylineGolfBest) || 0;
  } catch {}
  function stateTo(next) {
    state = next;
    time = 0;
    const aiming = state <= CHARGE;
    trail.visible = state === AIR;
    target.hidden = !aiming;
    dots.visible = aiming;
    $("#hint").style.visibility = aiming ? "visible" : "hidden";
    tip.textContent =
      state === READY
        ? touch
          ? "Glisse pour viser · Relâche pour tirer"
          : "Maintiens pour charger · Relâche pour tirer"
        : "Relâche dans la zone verte !";
    view.style.cursor = aiming ? "none" : "default";
  }
  function meter(v) {
    power = v;
    $("#percent").textContent = Math.round(100 * v) + " %";
    $("#fill").style.width = 100 * v + "%";
    $("#needle").style.left = "calc(" + v * 100 + "% - 2px)";
  }
  function hud() {
    $("#score").textContent = String(score).padStart(5, "0");
    $("#balls").textContent = String(balls).padStart(2, "0");
  }
  function home() {
    camera.position.copy(origin);
    camera.rotation.set(-0.034, 0, 0);
    camera.updateMatrixWorld();
  }
  function ready() {
    home();
    ball.visible = ballShadow.visible = roof.visible = true;
    ball.position.set(0, launch, 0);
    ball.rotation.x = 0;
    club.position.set(0.34, 0.14, 0.044);
    club.rotation.set(0, 0, 0);
    clubShadow.visible = true;
    shards.forEach((s) => (s.m.visible = false));
    feedback.textContent = "";
    meter(0);
    stateTo(READY);
    preview();
  }
  function reset() {
    balls = 10;
    score = streak = 0;
    broken = new Set();
    stars = new Set([10, 22, 33]);
    aim.set(...paneCenter(19));
    updatePanes(broken, stars);
    hud();
    ready();
  }
  function preview() {
    dirty = true;
    point.set(aim.x, aim.y, -distance).project(camera);
    target.style.left = ((point.x + 1) * innerWidth) / 2 + "px";
    target.style.top = ((1 - point.y) * innerHeight) / 2 + "px";
    const dt = state === READY ? flight : shotTime(power);
    // Space the guide dots in screen space, even very close to the camera.
    const count = clamp(
      Math.round(((0.635 + point.y) * innerHeight) / 36),
      8,
      32,
    );
    dots.children.forEach((dot, i) => {
      dot.visible = i < count;
      if (!dot.visible) return;
      const k = 0.09 + (0.91 * i) / count,
        f = (k * origin.z) / (origin.z + distance * (1 - k));
      const y = height(aim.y, f * dt, dt);
      dot.position.set(aim.x * f, y, -distance * f);
      point.copy(dot.position).project(camera);
      const dx =
        ((point.x + 1) * innerWidth) / 2 - parseFloat(target.style.left);
      const dy =
        ((1 - point.y) * innerHeight) / 2 - parseFloat(target.style.top);
      dot.visible = dx * dx + dy * dy > 570;
      dot.scale.setScalar((0.0037 - 0.0019 * k) * (origin.z + distance * f));
    });
  }
  function aimAt(e) {
    const y = e.clientY - (e.pointerType === "touch" ? 55 : 0);
    point
      .set((e.clientX / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.4)
      .unproject(camera)
      .sub(origin);
    point.multiplyScalar((-distance - origin.z) / point.z).add(origin);
    aim.set(
      clamp(point.x, -layout.step * 4.6, layout.step * 4.6),
      clamp(point.y, -7.2, 15),
    );
    preview();
  }
  function begin(id) {
    unlock();
    pointer = id;
    stateTo(CHARGE);
    meter(0);
  }
  function release() {
    pointer = null;
    duration = shotTime(power);
    stateTo(SWING);
  }
  view.onpointerdown = (e) => {
    if (e.button !== 0 || state !== READY || dialog.open) return;
    view.setPointerCapture(e.pointerId);
    aimAt(e);
    begin(e.pointerId);
  };
  view.onpointermove = (e) => {
    if (dialog.open) return;
    if (
      (state === READY && e.pointerType !== "touch") ||
      (state === CHARGE && pointer === e.pointerId)
    )
      aimAt(e);
  };
  view.onpointerup = (e) => {
    if (state === CHARGE && e.pointerId === pointer) release();
  };
  function cancel() {
    if (state === CHARGE) {
      pointer = null;
      ready();
    }
  }
  view.onpointercancel = cancel;
  window.onblur = cancel;
  function popup(end) {
    cancel();
    $("h1").textContent = end ? score + " points" : "Comment jouer";
    $("section").innerHTML = end
      ? "<p>" +
        broken.size +
        " vitre" +
        (broken.size !== 1 ? "s" : "") +
        " brisée" +
        (broken.size !== 1 ? "s" : "") +
        " sur 10 tirs</p><p>Meilleur score · <b>" +
        record +
        " pts</b></p>"
      : "<p>Tu as <b>10 balles</b> pour briser les vitres du Mirage.</p><p>Vise avec la souris ou le doigt. Maintiens pour charger et relâche dans le vert pour atteindre le viseur. Un tir moins puissant tombe plus bas.</p><p>Une vitre vaut <b>100 points</b>, une étoile dorée <b>300</b>. Chaque réussite consécutive ajoute 25 points de plus.</p><p>Clavier · Flèches pour viser, espace pour tirer, R pour recommencer, M pour le son.</p>";
    $("#action").textContent = end ? "Rejouer" : "Jouer";
    $("#close").hidden = end;
    $("#close").style.display = end ? "none" : "grid";
    dialog.oncancel = (e) => {
      if (end) e.preventDefault();
    };
    $("#action").onclick = () => {
      dialog.close();
      if (end) reset();
    };
    dialog.showModal();
    $("#action").focus();
  }
  $("#close").onclick = () => dialog.close();
  $("#reset").onclick = () => {
    reset();
    $("#reset").blur();
  };
  $("#info").onclick = () => popup(false);
  $("#audio").onclick = () => {
    toggle();
    $("#audio").blur();
  };
  window.onkeydown = (e) => {
    if (dialog.open || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.code === "KeyR") reset();
    if (e.code === "KeyM" && !e.repeat) toggle();
    if (state > CHARGE) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat && state === READY) begin("key");
    }
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      aim.x = clamp(
        aim.x +
          layout.step *
            0.1 *
            ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
        -layout.step * 4,
        layout.step * 4,
      );
      aim.y = clamp(
        aim.y + 0.39 * ((e.key === "ArrowUp") - (e.key === "ArrowDown")),
        -6,
        13,
      );
      preview();
    }
  };
  window.onkeyup = (e) => {
    if (e.code === "Space" && state === CHARGE && pointer === "key") release();
  };
  window.onresize = () => {
    const col = aim.x / layout.step;
    resize();
    aim.x = col * layout.step;
    if (state <= CHARGE) {
      home();
      preview();
    }
  };
  function impact() {
    stateTo(HIT);
    ball.visible = false;
    const i = hitIndex(ball.position.x, ball.position.y);
    const success = i !== -1 && !broken.has(i),
      special = stars.has(i);
    if (success) {
      broken.add(i);
      updatePanes(broken, stars);
      const points = (special ? 300 : 100) + 25 * streak++;
      score += points;
      feedback.textContent =
        (special ? "★ " : "") +
        "+" +
        points +
        (streak > 1 ? "  ·  SÉRIE " + streak : "");
      const [x, y] = paneCenter(i);
      shards.forEach(({ m, v }, j) => {
        m.visible = true;
        m.material = special && j % 2 ? colors[4] : colors[j % 4];
        m.position.set(
          x + (Math.random() - 0.5) * layout.step * 0.85,
          y + 3 * (Math.random() - 0.5),
          -distance + 0.15,
        );
        m.scale.set(
          0.12 + Math.random() * 0.38,
          0.18 + Math.random() * 0.61,
          1,
        );
        v.set(
          2 * (m.position.x - ball.position.x),
          Math.random() * 8 - 2,
          Math.random() * 8,
        );
      });
      sound(1);
    } else {
      streak = 0;
      feedback.textContent =
        i !== -1 ? "DÉJÀ BRISÉE" : power < perfect ? "TROP COURT !" : "RATÉ !";
      sound(2);
    }
    feedback.animate(
      [
        { opacity: 0, scale: 0.7 },
        { opacity: 1, scale: 1.08, offset: 0.21 },
        { scale: 1, opacity: 1, offset: 0.8 },
        { opacity: 0 },
      ],
      { duration: 1380, fill: "forwards" },
    );
    hud();
  }
  function follow(f) {
    const k = f * f * (3 - 2 * f);
    camera.position.set(
      aim.x * k * 0.8,
      1.35 +
        (Math.max(-11, height(aim.y, duration, duration)) - 1.35) * k * 0.86,
      3.3 - 34 * k,
    );
    camera.rotation.x = -0.034 * (1 - k);
  }
  function animate(dt) {
    time += dt;
    if (state === CHARGE) {
      meter(charge(time));
      preview();
      club.position.set(
        0.34 + power * 0.3,
        0.14 + power * 0.32,
        0.044 + power * 0.44,
      );
      club.rotation.z = power * 0.18;
    } else if (state === SWING) {
      const f = Math.min(1, time / 0.145);
      club.position.lerpVectors(
        point.set(
          0.34 + power * 0.3,
          0.14 + power * 0.32,
          0.044 + power * 0.44,
        ),
        originSwing,
        f * f,
      );
      club.rotation.z = power * 0.18 * (1 - f);
      if (f === 1) {
        stateTo(AIR);
        balls--;
        hud();
        sound(0);
        ballShadow.visible = clubShadow.visible = false;
      }
    } else if (state === AIR) {
      const t = Math.min(duration, time * 1.11),
        f = t / duration;
      ball.position.set(aim.x * f, height(aim.y, t, duration), -distance * f);
      ball.rotation.x -= dt * 16;
      trail.children.forEach((m, i) => {
        const u = Math.max(0, f - 0.005 * (i + 1));
        m.position.set(
          aim.x * u,
          height(aim.y, u * duration, duration),
          -distance * u,
        );
      });
      club.position.set(-time * 5, 0.15 + time * 3, 0.22 - time * 8);
      follow(f);
      roof.visible = f < 0.16;
      if (f >= 1) impact();
    } else if (state === HIT) {
      for (const { m, v, spin } of shards)
        if (m.visible) {
          v.y -= 13 * dt;
          m.position.addScaledVector(v, dt);
          m.rotation.x += dt * spin;
          m.rotation.y += dt * 5;
        }
      if (time > 1.03 && balls) {
        const f = clamp(1 - (time - 1.03) / 0.49, 0, 1);
        follow(f);
        roof.visible = f < 0.4;
        if (!f) ready();
      } else if (time > 1.43 && !balls) {
        record = Math.max(score, record);
        try {
          localStorage.skylineGolfBest = record;
        } catch {}
        popup(true);
      }
    }
  }
  const originSwing = new T.Vector3(0, 0.15, 0.224);
  reset();
  let prev = performance.now();
  function loop(now) {
    if (!dialog.open && (state !== READY || dirty)) {
      dirty = false;
      if (state !== READY) animate(Math.min(0.06, (now - prev) / 1000));
      renderer.render(scene, camera);
    }
    prev = now;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
document.fonts.load("325px Script").then(start);
