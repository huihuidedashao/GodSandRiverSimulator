/**
 * Unit tests for the loading progress callback defined inside
 * setLoadingDisplay() in main.ad7a5.js.
 *
 * The progress callback (onProgress) is passed to bundle.loadScene
 * and updates a DOM progress bar width.
 */

const { createCCMock, createSettings } = require('./helpers/ccMock');

function setupDOM() {
  document.body.innerHTML = `
    <canvas id="GameCanvas" style="visibility: hidden"></canvas>
    <div id="GameDiv" style="background-image: url(bg.png)"></div>
    <div id="splash" style="display: none">
      <div class="progress-bar stripes">
        <span style="width: 0%"></span>
      </div>
    </div>
  `;
}

function loadBoot() {
  const fs = require('fs');
  const path = require('path');
  return fs.readFileSync(
    path.resolve(__dirname, '../main.ad7a5.js'),
    'utf-8',
  );
}

describe('Loading progress callback', () => {
  let cc;
  let capturedOnProgress;

  beforeEach(() => {
    setupDOM();

    cc = createCCMock();
    // Capture the onProgress callback passed to loadScene
    const mockBundle = {
      getSceneInfo: jest.fn(() => true),
      loadScene: jest.fn((scene, _a, onProgress, onComplete) => {
        capturedOnProgress = onProgress;
        onComplete(null, { name: scene });
      }),
    };
    cc.assetManager.bundles.find = jest.fn(() => mockBundle);
    cc.sys.isBrowser = true;

    global.cc = cc;
    window.cc = cc;
    window._CCSettings = createSettings();
    window.jsb = undefined;

    eval(loadBoot());
    window.boot();
  });

  afterEach(() => {
    delete global.cc;
    delete window.cc;
    delete window._CCSettings;
    delete window.boot;
    capturedOnProgress = null;
  });

  test('should capture a progress callback function', () => {
    expect(typeof capturedOnProgress).toBe('function');
  });

  test('should set progress bar to 0% initially', () => {
    const bar = document.querySelector('.progress-bar span');
    expect(bar.style.width).toBe('0%');
  });

  test('should update progress bar width on progress', () => {
    capturedOnProgress(50, 100);
    const bar = document.querySelector('.progress-bar span');
    expect(bar.style.width).toBe('50.00%');
  });

  test('should handle 100% completion', () => {
    capturedOnProgress(100, 100);
    const bar = document.querySelector('.progress-bar span');
    expect(bar.style.width).toBe('100.00%');
  });

  test('should handle partial progress', () => {
    capturedOnProgress(1, 3);
    const bar = document.querySelector('.progress-bar span');
    const percent = parseFloat(bar.style.width);
    expect(percent).toBeCloseTo(33.33, 1);
  });

  test('should handle 0 progress', () => {
    capturedOnProgress(0, 100);
    const bar = document.querySelector('.progress-bar span');
    expect(bar.style.width).toBe('0.00%');
  });
});
