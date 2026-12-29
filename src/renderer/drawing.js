import { uuid, createSVGEl } from '../utils.js';
import { createStrokeFilter } from './stroke.js';

function getLine({ instructions, width, height }) {
  if ((!width && !height) || instructions.length > 3) return null;
  const [move, ...lines] = instructions;
  if (move.type !== 'M' || move.points.length !== 1
    || lines.some(({ type, points }) => type !== 'L' || points.length > 2)) {
    return null;
  }
  const [start] = move.points;
  const points = lines.flatMap((line) => line.points);
  // A line may close implicitly, or explicitly return to its starting point.
  if (points.length === 1
    || (points.length === 2 && points[1].x === start.x && points[1].y === start.y)) {
    return [start, points[0]];
  }
  return null;
}

export function createDrawing(fragment, styleTag, store) {
  if (!fragment.drawing.d) return null;
  const tag = { ...styleTag, ...fragment.tag };
  const { minX, minY, width, height } = fragment.drawing;
  const baseScale = store.scale / (1 << (tag.p - 1));
  const scaleX = (tag.fscx ? tag.fscx / 100 : 1) * baseScale;
  const scaleY = (tag.fscy ? tag.fscy / 100 : 1) * baseScale;
  const blur = tag.blur || tag.be || 0;
  const strokeScale = store.sbas ? store.scale : 1;
  const cssText = `position:relative;width:${width * scaleX}px;height:${height * scaleY}px;`;
  // The stroke filter dilates the fill, but a single segment has no filled pixels.
  const line = tag.xbord > 0 && tag.xbord === tag.ybord && !tag.xshad && !tag.yshad && !blur
    ? getLine(fragment.drawing)
    : null;
  if (line) {
    const [start, end] = line;
    const radius = tag.xbord * strokeScale;
    const left = minX * scaleX - radius;
    const top = minY * scaleY - radius;
    const w = width * scaleX + 2 * radius;
    const h = height * scaleY + 2 * radius;
    const $svg = createSVGEl('svg', [
      ['width', w],
      ['height', h],
      ['viewBox', `${left} ${top} ${w} ${h}`],
    ]);
    $svg.style.cssText = `position:absolute;left:${left}px;top:${top}px;`;
    $svg.append(createSVGEl('line', [
      ['x1', start.x * scaleX], ['y1', start.y * scaleY],
      ['x2', end.x * scaleX], ['y2', end.y * scaleY],
      ['stroke', 'var(--ass-border-color)'],
      ['stroke-width', 2 * radius],
      ['stroke-linecap', 'round'],
    ]));
    return { $svg, cssText };
  }

  const vbx = tag.xbord + (tag.xshad < 0 ? -tag.xshad : 0) + blur;
  const vby = tag.ybord + (tag.yshad < 0 ? -tag.yshad : 0) + blur;
  const vbw = width * scaleX + 2 * tag.xbord + Math.abs(tag.xshad) + 2 * blur;
  const vbh = height * scaleY + 2 * tag.ybord + Math.abs(tag.yshad) + 2 * blur;
  const $svg = createSVGEl('svg', [
    ['width', vbw],
    ['height', vbh],
    ['viewBox', `${-vbx} ${-vby} ${vbw} ${vbh}`],
  ]);
  const $defs = createSVGEl('defs');
  const filter = createStrokeFilter(tag, strokeScale);
  $defs.append(filter.el);
  $svg.append($defs);
  const symbolId = `ASS-${uuid()}`;
  const $symbol = createSVGEl('symbol', [
    ['id', symbolId],
    ['viewBox', `${minX} ${minY} ${width} ${height}`],
  ]);
  $symbol.append(createSVGEl('path', [['d', fragment.drawing.d]]));
  $svg.append($symbol);
  $svg.append(createSVGEl('use', [
    ['width', width * scaleX],
    ['height', height * scaleY],
    ['xlink:href', `#${symbolId}`],
    ['filter', `url(#${filter.id})`],
  ]));
  $svg.style.cssText = (
    'position:absolute;'
    + `left:${minX * scaleX - vbx}px;`
    + `top:${minY * scaleY - vby}px;`
  );
  return { $svg, cssText };
}
