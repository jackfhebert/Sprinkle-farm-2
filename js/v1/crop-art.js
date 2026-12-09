// v1 crop drawings, copied from the original game so the port looks the
// same. Crops 1–12 have their own art; the rest share a hue-shifted star.
// The 2.5D art in js/art/ replaces this in milestone M4.
//
// Draws with the origin at the bottom-centre of the tile. R is growth 0–1.
// The code keeps the original's compact style on purpose: it is a straight
// copy, to be replaced rather than maintained.
import { CROP_ORDER } from './rules.js';

export function drawV1Crop(m, type, R, ready, now = Date.now()) {
  switch (type) {
    case "SPRINKLE_TREE": {
      m.fillStyle = "#92400e";
      const V = 8,
        k = 12 * R;
      if ((m.fillRect(-V / 2, -10 - k, V, k), R > 0.3)) {
        const W = 15 * R;
        if (
          (m.beginPath(),
          m.arc(0, -10 - k - W / 2, W, 0, Math.PI * 2),
          (m.fillStyle = "#fbbf24"),
          m.fill(),
          ready)
        )
          for (let D = 0; D < 8; D++) {
            const Y = (D / 8) * Math.PI * 2,
              I = Math.cos(Y) * (W * 0.7),
              ct = -10 - k - W / 2 + Math.sin(Y) * (W * 0.7);
            ((m.fillStyle = [
              "#f472b6",
              "#60a5fa",
              "#34d399",
              "#fbbf24",
            ][D % 4]),
              m.fillRect(I - 2, ct - 2, 4, 4));
          }
      }
      break;
    }
    case "DONUT_BUSH": {
      m.fillStyle = "#166534";
      const V = 20 * R;
      if (
        (m.beginPath(),
        m.arc(0, -10 - V / 2, V, 0, Math.PI * 2),
        m.fill(),
        ready)
      )
        for (let k = 0; k < 3; k++) {
          const W = (k - 1) * 10,
            D = -15 - (k % 2) * 5;
          ((m.fillStyle = "#f9a8d4"),
            m.beginPath(),
            m.arc(W, D, 6, 0, Math.PI * 2),
            m.fill(),
            (m.fillStyle = "#451a03"),
            m.beginPath(),
            m.arc(W, D, 2, 0, Math.PI * 2),
            m.fill());
        }
      break;
    }
    case "CAKE_VINE": {
      ((m.strokeStyle = "#15803d"),
        (m.lineWidth = 4),
        m.beginPath(),
        m.moveTo(0, -5),
        m.quadraticCurveTo(10 * R, -20 * R, 0, -40 * R),
        m.stroke(),
        ready &&
          ((m.fillStyle = "#fef3c7"),
          m.fillRect(-8, -35, 16, 10),
          (m.fillStyle = "#b45309"),
          m.fillRect(-8, -35, 16, 3)));
      break;
    }
    case "LOLLIPOP_SUNFLOWER": {
      if (
        ((m.fillStyle = "#15803d"),
        m.fillRect(-2, -30 * R, 4, 30 * R),
        R > 0.5)
      ) {
        const V = 12 * R;
        ((m.fillStyle = "#ef4444"),
          m.beginPath(),
          m.arc(0, -30 * R, V, 0, Math.PI * 2),
          m.fill(),
          (m.strokeStyle = "white"),
          (m.lineWidth = 2),
          m.beginPath(),
          m.arc(0, -30 * R, V * 0.6, 0, Math.PI * 1.5),
          m.stroke());
      }
      break;
    }
    case "BROWNIE_TREE": {
      m.fillStyle = "#3f1d0b";
      const V = 12,
        k = 25 * R;
      if ((m.fillRect(-V / 2, -10 - k, V, k), R > 0.4)) {
        const W = 14 * R,
          D = (Y, I, ct) => {
            ((m.fillStyle = "#27120a"),
              m.fillRect(Y, I, W, W),
              (m.strokeStyle = "#451a03"),
              (m.lineWidth = 1),
              m.strokeRect(Y, I, W, W),
              ct &&
                ((m.strokeStyle = "#fef3c7"),
                (m.lineWidth = 2),
                m.beginPath(),
                m.moveTo(Y + 2, I + 2),
                m.bezierCurveTo(
                  Y + W / 2,
                  I - 2,
                  Y + W / 2,
                  I + W + 2,
                  Y + W - 2,
                  I + W - 2,
                ),
                m.stroke()),
              (m.fillStyle = "#fcd34d"),
              m.fillRect(Y + W * 0.3, I + W * 0.4, 3, 3),
              m.fillRect(Y + W * 0.6, I + W * 0.7, 2, 2),
              m.fillRect(Y + W * 0.1, I + W * 0.8, 2, 2));
          };
        if (
          (D(-W - 2, -10 - k - W * 0.3, !0),
          D(2, -10 - k - W * 0.6, !1),
          ready)
        ) {
          (D(-W / 2, -10 - k - W * 1.3, !0),
            (m.fillStyle = "#fbbf24"));
          const Y = now / 200;
          for (let I = 0; I < 3; I++) {
            const ct = Math.sin(Y + I) * 20,
              gt = -40 + Math.cos(Y * 0.7 + I) * 10;
            (m.beginPath(),
              m.arc(ct, gt, 2, 0, Math.PI * 2),
              m.fill());
          }
        }
      }
      break;
    }
    case "MACARON_MUSHROOM": {
      if (
        ((m.fillStyle = "#fef3c7"),
        m.fillRect(-4, -15 * R, 8, 15 * R),
        R > 0.4)
      ) {
        const V = 24 * R,
          k = 12 * R;
        ((m.fillStyle = "#f472b6"),
          m.beginPath(),
          m.ellipse(0, -15 * R, V / 2, k / 2, 0, 0, Math.PI * 2),
          m.fill(),
          (m.fillStyle = "white"),
          m.fillRect(-V / 2, -15 * R - 1, V, 2));
      }
      break;
    }
    case "COOKIE_CACTUS": {
      m.fillStyle = "#15803d";
      const V = 12 * R,
        k = 30 * R;
      if ((m.fillRect(-V / 2, -k, V, k), R > 0.5)) {
        m.fillStyle = "#451a03";
        for (let W = 0; W < 5; W++)
          m.fillRect(
            -V / 2 + 2 + ((W * 2) % V),
            -k + 5 + W * 4,
            2,
            2,
          );
      }
      break;
    }
    case "GUMDROP_FLOWER": {
      if (
        ((m.strokeStyle = "#166534"),
        (m.lineWidth = 3),
        m.beginPath(),
        m.moveTo(0, 0),
        m.lineTo(0, -25 * R),
        m.stroke(),
        R > 0.6)
      ) {
        const V = [
          "#ef4444",
          "#3b82f6",
          "#10b981",
          "#f59e0b",
          "#8b5cf6",
        ];
        for (let k = 0; k < 5; k++) {
          const W = (k / 5) * Math.PI * 2;
          ((m.fillStyle = V[k]),
            m.beginPath(),
            m.arc(
              Math.cos(W) * 10,
              -25 * R + Math.sin(W) * 10,
              6,
              0,
              Math.PI * 2,
            ),
            m.fill());
        }
        ((m.fillStyle = "white"),
          m.beginPath(),
          m.arc(0, -25 * R, 5, 0, Math.PI * 2),
          m.fill());
      }
      break;
    }
    case "COTTON_CANDY_CLOUD": {
      if (
        ((m.fillStyle = "#e5e7eb"),
        m.fillRect(-2, -30 * R, 4, 30 * R),
        R > 0.4)
      ) {
        m.fillStyle = "#f9a8d4";
        const V = 15 * R;
        (m.beginPath(),
          m.arc(-8, -30 * R, V, 0, Math.PI * 2),
          m.arc(8, -30 * R, V, 0, Math.PI * 2),
          m.arc(0, -40 * R, V * 1.2, 0, Math.PI * 2),
          m.fill());
      }
      break;
    }
    case "JELLY_BEAN_STALK": {
      if (
        ((m.strokeStyle = "#22c55e"),
        (m.lineWidth = 5 * R),
        m.beginPath(),
        m.moveTo(0, 0),
        m.quadraticCurveTo(15 * R, -20 * R, 0, -50 * R),
        m.stroke(),
        ready)
      ) {
        const V = ["#ef4444", "#3b82f6", "#f59e0b", "#8b5cf6"];
        for (let k = 0; k < 4; k++)
          ((m.fillStyle = V[k]),
            m.beginPath(),
            m.ellipse(
              Math.sin(k) * 10,
              -10 - k * 10,
              6,
              4,
              Math.PI / 4,
              0,
              Math.PI * 2,
            ),
            m.fill());
      }
      break;
    }
    case "PRETZEL_PALM": {
      if (
        ((m.fillStyle = "#78350f"),
        m.fillRect(-4, -40 * R, 8, 40 * R),
        R > 0.5)
      ) {
        ((m.strokeStyle = "#92400e"), (m.lineWidth = 4));
        for (let V = 0; V < 3; V++) {
          const k = (V / 3) * Math.PI * 2;
          (m.beginPath(),
            m.arc(
              Math.cos(k) * 15,
              -40 * R + Math.sin(k) * 15,
              10,
              0,
              Math.PI * 2,
            ),
            m.stroke(),
            (m.fillStyle = "white"),
            m.fillRect(
              Math.cos(k) * 15 - 2,
              -40 * R + Math.sin(k) * 15 - 2,
              2,
              2,
            ));
        }
      }
      break;
    }
    case "MARSHMALLOW_MOUND": {
      if (R > 0.2) {
        m.fillStyle = "white";
        const V = 25 * R;
        (m.beginPath(),
          m.moveTo(-V, 0),
          m.bezierCurveTo(-V, -V * 1.5, V, -V * 1.5, V, 0),
          m.fill(),
          ready &&
            ((m.fillStyle = "#d97706"),
            m.beginPath(),
            m.ellipse(
              0,
              -V * 0.8,
              V * 0.6,
              V * 0.3,
              0,
              0,
              Math.PI * 2,
            ),
            m.fill()));
      }
      break;
    }
    default: {
      const V = (CROP_ORDER.indexOf(type) * 40) % 360;
      m.fillStyle = `hsl(${V}, 70%, 60%)`;
      const k = 20 * R;
      m.beginPath();
      for (let W = 0; W < 6; W++) {
        const D = (W / 6) * Math.PI * 2,
          Y = W % 2 === 0 ? k : k * 0.6;
        m.lineTo(Math.cos(D) * Y, -10 - k / 2 + Math.sin(D) * Y);
      }
      (m.closePath(),
        m.fill(),
        ready &&
          ((m.shadowBlur = 10),
          (m.shadowColor = `hsl(${V}, 100%, 50%)`),
          m.stroke(),
          (m.shadowBlur = 0)));
      break;
    }
  }
}
