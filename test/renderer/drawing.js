import { afterEach, describe, it, expect } from 'vitest';
import ASS from '../../src/index.js';

describe('drawing outlines', () => {
  let ass;
  let $container;

  function render(drawing, border = 2, scaled = 'yes') {
    $container = document.createElement('div');
    const $video = document.createElement('video');
    $video.style.cssText = 'width:640px;height:360px';
    $container.append($video);
    document.body.append($container);
    ass = new ASS(String.raw`[Script Info]
PlayResX: 320
PlayResY: 180
ScaledBorderAndShadow: ${scaled}

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:00:05.00,Default,,0,0,0,,{\an7\pos(0,0)\bord${border}\shad0\3c&H00FF00&\p1}${drawing}{\p0}`, $video);
    return $container.querySelector('[data-drawing] svg');
  }

  afterEach(() => {
    ass.destroy();
    $container.remove();
  });

  it.each([
    ['m 10 10 l 70 40', 140, 80],
    ['m 10 10 l 70 40 l 10 10', 140, 80],
    ['m 10 10 l 70 40 10 10', 140, 80],
    ['m 10 10 l 70 10', 140, 20],
    ['m 10 10 l 10 40', 20, 80],
  ])('should stroke %s even though it has no fill area', (drawing, x, y) => {
    const svg = render(drawing);
    const line = svg.querySelector('line, path');
    expect(getComputedStyle(line).stroke).to.equal('rgb(0, 255, 0)');
    expect(getComputedStyle(line).strokeWidth).to.equal('8px');
    const midpoint = svg.createSVGPoint();
    midpoint.x = (20 + x) / 2;
    midpoint.y = (20 + y) / 2;
    expect(line.isPointInStroke(midpoint)).to.equal(true);
    expect(svg.clientWidth).to.equal(x - 20 + 8);
    expect(svg.clientHeight).to.equal(y - 20 + 8);
  });

  it('should respect unscaled borders', () => {
    const line = render('m 10 10 l 70 40', 2, 'no').querySelector('line, path');
    expect(getComputedStyle(line).strokeWidth).to.equal('4px');
  });

  it('should leave a borderless line invisible', () => {
    const line = render('m 10 10 l 70 40', 0).querySelector('line, path');
    expect(getComputedStyle(line).stroke).to.equal('none');
  });

  it('should still fill a triangle', () => {
    const svg = render('m 10 10 l 70 40 10 40');
    const point = svg.createSVGPoint();
    point.x = 20;
    point.y = 30;
    expect(svg.querySelector('path').isPointInFill(point)).to.equal(true);
  });
});
