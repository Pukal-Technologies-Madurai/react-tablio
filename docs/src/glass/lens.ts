/** Refraction of the page itself, for small clear pieces of glass: an SVG filter bends what is behind the element at its
 *  rim. Only Chromium can use such a filter as a backdrop; elsewhere the piece stays clear. Do not use it for panes:
 *  the cost grows with the area. Those are bent by the scene, see scene.ts. */
export type LensOptions = {
  /** Width of the curved rim, in pixels. */ bezel: number;
  /** How far the rim bends the picture, in pixels. */ depth: number;
  /** Difference in bending between red and blue, from 0 to 1. */ dispersion: number;
};
const svgNamespace = 'http://www.w3.org/2000/svg';
let holder: SVGSVGElement | undefined, serial = 0;

/** A picture whose red and green say where each pixel gets its color from. Grey means: from its own place. */
function drawMap(width: number, height: number, radius: number, bezel: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d')!, image = context.createImageData(width, height), data = image.data, r = Math.min(radius, width / 2, height / 2);
  for (let row = 0; row < height; row++) for (let column = 0; column < width; column++) {
    const x = column + .5 - width / 2, y = row + .5 - height / 2, qx = Math.abs(x) - width / 2 + r, qy = Math.abs(y) - height / 2 + r;
    const corner = qx > 0 && qy > 0, length = Math.hypot(qx, qy) || 1, inside = r - (corner ? length : Math.max(qx, qy));
    const nx = corner ? qx / length : qx > qy ? 1 : 0, ny = corner ? qy / length : qx > qy ? 0 : 1;
    const t = Math.min(1, Math.max(0, 1 - inside / bezel)), bend = t * t * (.55 + .45 * t * t), index = (row * width + column) * 4;
    data[index] = 128 - Math.sign(x) * nx * bend * 127; data[index + 1] = 128 - Math.sign(y) * ny * bend * 127; data[index + 2] = 128; data[index + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function filterMarkup(href: string, width: number, height: number, { depth, dispersion }: LensOptions) {
  // Each color is bent by its own amount, taken out with a matrix, and added to the others again.
  const channel = (scale: number, matrix: string, result: string) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${matrix} 0 0 0 1 0" result="${result}"/>`;
  return `<feImage href="${href}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none" result="map"/>${
    channel(depth * 2 * (1 - dispersion), '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0', 'red')}${channel(depth * 2, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0', 'green')}${channel(depth * 2 * (1 + dispersion), '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0', 'blue')
  }<feBlend in="red" in2="green" mode="screen" result="both"/><feBlend in="both" in2="blue" mode="screen"/>`;
}

/** Keeps the filter of one element the size of the element. Returns the cleanup. */
export function attachLens(element: HTMLElement, options: LensOptions) {
  if (!holder) {
    holder = document.createElementNS(svgNamespace, 'svg');
    holder.setAttribute('aria-hidden', 'true'); holder.setAttribute('style', 'position:absolute;width:0;height:0');
    document.body.append(holder);
  }
  const filter = document.createElementNS(svgNamespace, 'filter'), id = `lens-${++serial}`;
  for (const [name, value] of Object.entries({ id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', x: '0', y: '0' })) filter.setAttribute(name, value);
  holder.append(filter);
  const observer = new ResizeObserver(() => {
    const width = element.offsetWidth, height = element.offsetHeight;
    if (!width || !height) return;
    filter.setAttribute('width', String(width)); filter.setAttribute('height', String(height));
    filter.innerHTML = filterMarkup(drawMap(width, height, parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, options.bezel), width, height, options);
    element.style.setProperty('--lens', `url(#${id})`);
  });
  observer.observe(element);
  return () => { observer.disconnect(); filter.remove(); element.style.removeProperty('--lens'); };
}
