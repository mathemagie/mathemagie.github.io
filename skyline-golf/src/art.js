export function surface(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d");
}
export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function gradient(c, y, h, colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function poly(c, color, ...points) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
export function skyline(aspect) {
  const w = 1000 * aspect,
    c = surface(Math.floor(w * 1.5), 1500),
    r = random(101);
  c.scale(1.5, 1.5);
  c.fillStyle = gradient(c, 0, 510, [
    "#4287ad",
    "#7fc3cb",
    "#f6c6ab",
    "#ffb17c",
    "#ffd493",
  ]);
  c.fillRect(0, 0, w, 1000);
  const sx = w * 0.21,
    sy = 313;
  const glow = c.createRadialGradient(sx, sy, 45, sx, sy, 390);
  ["#fff9a7", "#ffcf7955", "#ffb87800"].forEach((v, i) =>
    glow.addColorStop(i / 2, v),
  );
  c.fillStyle = glow;
  c.fillRect(0, 0, w, 750);
  c.fillStyle = "#fffee0";
  c.beginPath();
  c.arc(sx, sy, 59, 0, 7);
  c.fill();
  for (let i = 0; i < 42; i++) {
    const x = r() * w,
      y = r() * 315 + 40,
      a = 40 + r() * 185,
      h = 2 + r() * 13;
    c.fillStyle = gradient(c, y - h, h * 2, [
      "#ffebc5ac",
      "#ffdac2cc",
      "#ffa09b65",
    ]);
    c.beginPath();
    c.moveTo(x - a, y);
    c.lineTo(x - a * 0.35, y - h * 0.33);
    c.bezierCurveTo(x, y - h * 0.3, x, y - h * 1.6, x + a * 0.22, y - h * 0.6);
    c.lineTo(x + a, y + 1);
    c.lineTo(x + a * 0.1, y + h * 0.34);
    c.fill();
    c.fillStyle = "#fff3c788";
    c.fillRect(x - a * 0.5, y + h * 0.65, a * 0.8, 1.3);
  }
  for (let layer = 0; layer < 3; layer++) {
    let y = 0;
    c.beginPath();
    c.moveTo(0, 800);
    for (let x = 0; x < w + 10; x += 5) {
      y = y * 0.86 + (r() - 0.5) * 12;
      c.lineTo(
        x,
        405 +
          layer * 39 +
          Math.sin(x * 0.013 + layer * 3) * 31 +
          Math.sin(x * 0.038) * 9 +
          y,
      );
    }
    c.lineTo(w, 800);
    c.fillStyle = ["#e89987", "#c47c81", "#9e687a"][layer];
    c.fill();
  }
  function tower(x, y, b, color, lit, detail) {
    const side = b * 0.29;
    c.fillStyle = color;
    c.fillRect(x, y, b, 900 - y);
    c.fillRect(x + b * 0.18, y - b * 0.09, b * 0.5, b * 0.1);
    if (r() < 0.45) {
      c.fillRect(x + b * 0.3, y - b * 0.36, 2, b * 0.38);
      c.fillRect(x + b * 0.36, y - b * 0.22, 1, b * 0.2);
    }
    c.fillStyle = lit;
    c.fillRect(x, y, side, 900 - y);
    c.fillRect(x, y, b, 2);
    if (detail) {
      const step = detail === 1 ? 10 : 17;
      for (let j = y + 8; j < 760; j += step) {
        c.fillStyle = "#26345056";
        c.fillRect(x + side + 2, j, b - side - 5, step * 0.61);
        for (let k = x + side + 4; k < x + b - 5; k += step * 0.68) {
          c.fillStyle = r() < 0.17 ? "#ffd593bc" : "#ef9b9733";
          c.fillRect(k, j + 1, step * 0.4, step * 0.44);
        }
        c.fillStyle = "#4b365555";
        c.fillRect(x, j, side - 3, step * 0.65);
      }
    }
  }
  for (let x = -30; x < w; x += 20 + r() * 30)
    tower(x, 411 + r() * 110, r() * 53 + 22, "#ac6e76", "#ef9d7e", 0);
  for (let x = -65; x < w; x += 50 + r() * 50)
    tower(x, 460 + r() * 116, r() * 76 + 50, "#785670", "#dc8574", 1);
  tower(w * 0.08, 365, 88, "#845671", "#ffad75", 1);
  tower(w * 0.817, 307, 115, "#66516c", "#ffa26d", 1);
  tower(w * 0.885, 407, 79, "#745875", "#ea8571", 1);
  c.fillStyle = gradient(c, 340, 270, ["#ffc98d00", "#ffb77a9c"]);
  c.fillRect(0, 340, w, 420);
  for (let x = -80; x < w; x += 86 + r() * 65)
    tower(x, 545 + r() * 100, r() * 115 + 85, "#443e59", "#b86a63", 2);
  tower(-60, 461, 186, "#56405b", "#cd7763", 2);
  tower(w - 105, 484, 160, "#433c57", "#c87061", 2);
  function palm(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const ink = "#303148";
    poly(c, ink, -4, 0, 6, 0, 20, 180, 25, 400, -2, 400, 4, 175);
    for (let j = 0; j < 15; j++) {
      const a = j * 2.4,
        len = (70 + r() * 65) * Math.cos(a),
        end = 65 * Math.sin(a) + 22,
        arch = 37 + r() * 59;
      for (let k = 0; k < 57; k++) {
        const t = k / 57,
          u = t + 0.043,
          px = len * t,
          py = end * t - arch * 4 * t * (1 - t),
          h = (10 + r() * 25) * Math.sin(Math.PI * t) ** 0.55;
        poly(
          c,
          ink,
          px,
          py,
          len * u,
          end * u - arch * 4 * u * (1 - u),
          px + len * 0.06,
          py + 5 + h,
        );
      }
    }
    c.restore();
  }
  palm(w * 0.135, 502, 0.68);
  palm(w * 0.049, 330, 1.02);
  palm(w * 0.923, 455, 0.83);
  palm(w * 0.99, 285, 1.18);
  for (let i = 0; i < 8; i++) {
    const x = w * 0.705 + r() * 165,
      y = 133 + r() * 78,
      b = 4 + r() * 7;
    c.strokeStyle = "#4b4156";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x - b, y - 3);
    c.quadraticCurveTo(x - 3, y - 3, x, y + 1);
    c.quadraticCurveTo(x + 2, y - 4, x + b, y - 6);
    c.stroke();
  }
  return c.canvas;
}
export function sign() {
  const c = surface(1400, 415);
  c.textAlign = "center";
  c.font = "325px Script";
  c.lineJoin = "round";
  c.translate(697, 308);
  c.rotate(-0.05);
  for (const [color, y, l] of [
    ["#542f43", 13, 17],
    ["#ff5c46", 0, 14],
    ["#ffedb9", 0, 5],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = l;
    c.strokeText("Mirage", 0, y);
    c.fillStyle = color;
    c.fillText("Mirage", 0, y);
  }
  return c.canvas;
}
export function windows() {
  const c = surface(2400, 1500),
    r = random(345);
  c.fillStyle = gradient(c, 0, 1500, [
    "#256087",
    "#4094a7",
    "#74adad",
    "#efaa8a",
    "#874f66",
  ]);
  c.fillRect(0, 0, 2400, 1500);
  for (let x = 0; x < 2400; x += 65 + r() * 150) {
    const y = 750 + r() * 470,
      w = 90 + r() * 190;
    c.fillStyle = "#28395256";
    c.fillRect(x, y, w, 780);
    c.fillRect(x + w * 0.4, y - 15, w * 0.45, 15);
    for (let j = y + 10; j < 1500; j += 22) {
      c.fillStyle = "#ffc49c42";
      c.fillRect(x + 4, j, w - 8, 8);
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = r() * 2800 - 400,
      w = 5 + r() * 90;
    poly(c, "#ffe9c61c", x, 0, x + w, 0, x + w - 750, 1500, x - 750, 1500);
  }
  for (let i = 0; i < 40; i++) {
    const x = (i % 8) * 300,
      y = Math.floor(i / 8) * 300;
    c.fillStyle = "rgba(9,27,56," + (0.08 + r() * 0.32) + ")";
    c.fillRect(x, y, 300, 300);
    if (r() < 0.44) {
      c.fillStyle = "#082a3a44";
      const l = r() * 160;
      for (let j = 0; j < l; j += 10) c.fillRect(x, y + j, 300, 6);
    }
    c.fillStyle = "#0a203b66";
    c.fillRect(x, y, 300, 25);
    c.fillRect(x, y, 12, 300);
    c.fillStyle = "#ffdfb979";
    c.fillRect(x + 294, y, 6, 300);
    c.fillRect(x, y + 293, 300, 7);
  }
  return c.canvas;
}
export function bonus() {
  const c = surface(384, 320);
  c.fillStyle = gradient(c, 0, 320, ["#ff9b0a", "#ffce30", "#f37e11"]);
  c.fillRect(0, 0, 384, 320);
  poly(c, "#fff6b542", 100, 0, 220, 0, 60, 320, -60, 320);
  poly(c, "#fff6b542", 235, 0, 263, 0, 103, 320, 75, 320);
  c.strokeStyle = "#fff697";
  c.lineWidth = 10;
  c.strokeRect(5, 5, 374, 310);
  c.translate(192, 160);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      b = i % 2 ? 48 : 95;
    c.lineTo(Math.cos(a) * b, Math.sin(a) * b);
  }
  c.closePath();
  c.lineJoin = "round";
  c.strokeStyle = "#dd6c13";
  c.lineWidth = 14;
  c.stroke();
  c.fillStyle = "#fffde2";
  c.fill();
  return c.canvas;
}
