import { describe, it, expect } from 'vitest';
import ASS from '../../src/index.js';

function getClipPath(text, width, height) {
  const $container = document.createElement('div');
  const $video = document.createElement('video');
  $video.style.width = `${width}px`;
  $video.style.height = `${height}px`;
  $container.append($video);
  document.body.append($container);
  const ass = new ASS(`[Script Info]
PlayResX: 640
PlayResY: 360

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,28,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,2,0,2,20,20,20,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:00:05.00,Default,,0,0,0,,${text}`, $video);
  const { clipPath } = $container.querySelector('.ASS-clip-area').style;
  ass.destroy();
  $container.remove();
  return clipPath;
}

describe('render clip', () => {
  it('should scale the drawing of \\clip', () => {
    expect(getClipPath('{\\clip(m 0 0 l 100 0 100 50)}text', 1280, 720))
      .to.equal('path(evenodd, "M 0 0 L 200 0 L 200 100")');
  });

  it('should keep the whole box outside of the drawing of \\iclip', () => {
    const text = '{\\iclip(m 0 0 l 100 0 100 50)}text';
    expect(getClipPath(text, 640, 360))
      .to.equal('path(evenodd, "M 0 0 L 100 0 L 100 50 M 0 0 L 0 360 L 640 360 L 640 0 L 0 0 Z")');
    expect(getClipPath(text, 1280, 720))
      .to.equal('path(evenodd, "M 0 0 L 200 0 L 200 100 M 0 0 L 0 720 L 1280 720 L 1280 0 L 0 0 Z")');
  });
});
