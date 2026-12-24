import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import ASS from '../../src/index.js';

const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 640
PlayResY: 360

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,2,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`;

const texts = ($divs) => $divs.map(($div) => $div.textContent);

describe('play', () => {
  let $container;
  let ass;
  let present;

  function play(events) {
    const $video = document.createElement('video');
    $video.style.cssText = 'width:640px;height:360px';
    let callback;
    let currentTime = 0;
    Object.defineProperty($video, 'currentTime', { get: () => currentTime });
    $video.requestVideoFrameCallback = (fn) => {
      callback = fn;
      return 1;
    };
    $video.cancelVideoFrameCallback = () => {};
    $container.append($video);
    const lines = events.map(([start, end, text]) => (
      `Dialogue: 0,0:00:0${start},0:00:0${end},Default,,0,0,0,,${text}`
    ));
    ass = new ASS([header, ...lines].join('\n'), $video);
    $video.dispatchEvent(new Event('play'));
    present = (mediaTime, time) => {
      currentTime = time;
      callback(0, { mediaTime });
      return [...$container.querySelectorAll('.ASS-dialogue')];
    };
  }

  beforeEach(() => {
    $container = document.createElement('div');
    $container.style.position = 'relative';
    document.body.append($container);
  });

  afterEach(() => {
    ass.destroy();
    $container.remove();
  });

  it('should follow the presented frame instead of currentTime', () => {
    play([['0.00', '0.04', 'A'], ['0.04', '0.08', 'B']]);
    expect(texts(present(0.04, 0.039999))).to.deep.equal(['B']);
  });

  it('should follow the first frame when its mediaTime is 0', () => {
    play([['0.00', '0.04', 'A'], ['0.04', '0.08', 'B']]);
    expect(texts(present(0, 0.041234))).to.deep.equal(['A']);
  });

  it('should replace a dialogue on the frame where it ends', () => {
    play([['0.00', '0.04', 'A'], ['0.04', '0.08', 'B']]);
    const [{ style: { top } }] = present(0.02, 0.02);
    const $divs = present(0.04, 0.04);
    expect(texts($divs)).to.deep.equal(['B']);
    expect($divs[0].style.top).to.equal(top);
  });

  it('should stack simultaneous dialogues', () => {
    play([['0.04', '0.08', 'A'], ['0.04', '0.08', 'B']]);
    const $divs = present(0.04, 0.04);
    expect(texts($divs)).to.deep.equal(['A', 'B']);
    expect($divs[0].style.top).to.not.equal($divs[1].style.top);
  });
});
