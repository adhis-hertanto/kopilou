// Cup pictures: loading, the shadow cast from each cup's outline, and painting.
// Sizes come from data/cups.json, so a cup's place is known before its picture has loaded.

const WIDTH = 0.681;                  // width of the standard cup, when its height is 1
const RATIO = 2;                      // highest pixel density worth painting

let measures = {};
const loading = new Map();            // image path to a promise of { img, shadow }

export const useMeasures = m => { measures = m; };
export const isMeasured = drink => drink.image in measures;
export const density = () => Math.min(RATIO, devicePixelRatio || 1);

// Cups are sized by width, so a garnish on top never shrinks the cup.
export function shape(drink) {
  const m = measures[drink.image], size = drink.size || 1, unit = m.w / WIDTH;
  return { ...m, unit: unit / size, base: m.base / unit * size };
}

// Where the cup's picture goes when it stands on the point (0,0), `height` px tall.
export function place(drink, height) {
  const p = shape(drink), s = height / p.unit;
  return { left: -p.foot * s, top: -p.h * s, width: p.w * s, height: p.h * s };
}

// Resolves to { img, shadow }. A failed picture is forgotten, so it can be asked for again.
export function load(drink) {
  if (!loading.has(drink.image)) {
    const img = new Image();
    img.src = drink.image;
    const wait = img.decode().then(() => ({ img, shadow: castShadow(drink, img) }));
    wait.catch(() => loading.delete(drink.image));
    loading.set(drink.image, wait);
  }
  return loading.get(drink.image);
}

const newCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

// Drawn once per drink, in units where the cup is 200 tall.
const SHADOW = { width: 460, height: 200, x: 110, y: 150 };
function castShadow(drink, img) {
  const p = shape(drink), s = 200 / p.unit, { width, height, x: fx, y: fy } = SHADOW;
  const shade = newCanvas(width, height), a = shade.getContext('2d', { willReadFrequently: true });
  a.setTransform(1, 0, -.82, .42, fx, fy - p.base * 34);   // light comes from the front left, so it falls back and right
  a.drawImage(img, p.x, p.y, p.w, p.h, -p.foot * s, -p.h * s * .97, p.w * s, p.h * s);
  a.setTransform(1, 0, 0, 1, 0, 0);
  a.beginPath();
  a.ellipse(fx + 5, fy - p.base * 60, p.base * 102, p.base * 66, 0, 0, 7);
  a.fill();

  // Blurred by hand, because Safari has no blur for canvases. This way it looks the same everywhere.
  const pixels = a.getImageData(0, 0, width, height);
  soften(pixels);
  a.putImageData(pixels, 0, 0);

  a.globalCompositeOperation = 'source-in';
  const fade = a.createLinearGradient(fx, fy, fx + 200, fy - 70);
  fade.addColorStop(0, 'rgba(62,46,38,.6)');
  fade.addColorStop(1, 'rgba(62,46,38,.12)');
  a.fillStyle = fade;
  a.fillRect(0, 0, width, height);
  return shade;
}

// Three box blurs in a row come very close to a 6px Gaussian blur. Only the alpha matters here.
function soften({ data, width, height }) {
  let from = new Float32Array(width * height), to = new Float32Array(width * height);
  for (let i = 0; i < from.length; i++) from[i] = data[i * 4 + 3];
  const pass = (lines, length, line, next, radius) => {
    for (let l = 0; l < lines; l++) {
      let sum = 0;
      for (let i = -radius; i < length; i++) {
        if (i + radius < length) sum += from[l * line + (i + radius) * next];
        if (i - radius - 1 >= 0) sum -= from[l * line + (i - radius - 1) * next];
        if (i >= 0) to[l * line + i * next] = sum / (radius * 2 + 1);
      }
    }
    [from, to] = [to, from];
  };
  for (const radius of [5, 6, 6]) {
    pass(height, width, width, 1, radius);
    pass(width, height, 1, width, radius);
  }
  for (let i = 0; i < from.length; i++) data[i * 4 + 3] = from[i] + .5;
}

// Paints a loaded picture and its shadow into el, standing on el's (0,0).
// Both grow from that point, so a cup that scales up on hover stays put with its shadow attached.
export function paint(el, drink, { img, shadow }, height, pixels) {
  const p = shape(drink), box = place(drink, height), S = height / 200;
  const shade = newCanvas(SHADOW.width, SHADOW.height);
  shade.className = 'shade';
  shade.getContext('2d').drawImage(shadow, 0, 0);
  shade.style.cssText = `width:${SHADOW.width * S}px;height:${SHADOW.height * S}px;left:${-SHADOW.x * S}px;top:${-SHADOW.y * S}px;transform-origin:${SHADOW.x * S}px ${SHADOW.y * S}px`;

  const body = newCanvas(Math.round(box.width * pixels), Math.round(box.height * pixels));
  body.className = 'body';
  const c = body.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, p.x, p.y, p.w, p.h, 0, 0, body.width, body.height);
  body.style.cssText = `width:${box.width}px;height:${box.height}px;left:${box.left}px;top:${box.top}px;transform-origin:${-box.left}px ${-box.top}px`;
  el.prepend(shade, body);
}

// Fills el with a piece of the picture from inside the cup's opening: ice, foam or garnish, up close.
const CLOSE = { x: .43, y: .08, width: .42 };              // shares of the cup's width
export function paintCloseup(el, drink, { img }, pixels) {
  const m = measures[drink.image], canvas = newCanvas(Math.round(el.clientWidth * pixels), Math.round(el.clientHeight * pixels));
  const width = m.w * CLOSE.width, c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, m.x + m.w * CLOSE.x, m.y + m.w * CLOSE.y, width, width * canvas.height / canvas.width, 0, 0, canvas.width, canvas.height);
  el.replaceChildren(canvas);
}
