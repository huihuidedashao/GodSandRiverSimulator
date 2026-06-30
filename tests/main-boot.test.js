/**
 * Unit tests for main.ad7a5.js — the Cocos Creator boot/loader script.
 *
 * The boot function is responsible for:
 *  1. Reading & clearing window._CCSettings
 *  2. Setting up loading progress display
 *  3. Configuring view (retina, resize, orientation)
 *  4. Limiting Android download concurrency
 *  5. Building game options (debug mode, FPS, collision)
 *  6. Initialising assetManager and loading bundles
 *  7. Launching the main scene once all bundles are ready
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

describe('window.boot()', () => {
  let cc;

  beforeEach(() => {
    cc = createCCMock();
    global.cc = cc;
    window.cc = cc;
    window._CCSettings = createSettings();
    window.jsb = undefined;
    setupDOM();

    // Evaluate main.js to define window.boot
    // eslint-disable-next-line no-eval
    eval(loadBoot());
  });

  afterEach(() => {
    delete global.cc;
    delete window.cc;
    delete window._CCSettings;
    delete window.boot;
  });

  // ── Settings handling ──────────────────────────────────

  test('should clear window._CCSettings after boot', () => {
    window.boot();
    expect(window._CCSettings).toBeUndefined();
  });

  // ── Asset manager initialisation ───────────────────────

  test('should call assetManager.init with bundle versions, remoteBundles and server', () => {
    const settings = window._CCSettings;
    window.boot();
    expect(cc.assetManager.init).toHaveBeenCalledWith({
      bundleVers: settings.bundleVers,
      remoteBundles: settings.remoteBundles,
      server: settings.server,
    });
  });

  // ── Bundle loading ─────────────────────────────────────

  test('should load internal bundle', () => {
    window.boot();
    expect(cc.assetManager.loadBundle).toHaveBeenCalledWith(
      'internal',
      expect.any(Function),
    );
  });

  test('should load resources bundle when hasResourcesBundle is true', () => {
    window.boot();
    const calls = cc.assetManager.loadBundle.mock.calls.map((c) => c[0]);
    expect(calls).toContain('resources');
  });

  test('should not load resources bundle when hasResourcesBundle is false', () => {
    window._CCSettings = createSettings({ hasResourcesBundle: false });
    // re-eval with updated settings
    eval(loadBoot());
    window.boot();
    const calls = cc.assetManager.loadBundle.mock.calls.map((c) => c[0]);
    // only 'internal' + 'main' (once all ready), no 'resources'
    expect(calls).not.toContain('resources');
  });

  test('should load scripts via assetManager.loadScript with src/ prefix', () => {
    window.boot();
    const scripts = cc.assetManager.loadScript.mock.calls[0][0];
    scripts.forEach((s) => {
      expect(s.startsWith('src/')).toBe(true);
    });
  });

  test('should load MAIN bundle after scripts + bundles finish', () => {
    window.boot();
    // loadBundle should have been called with 'main' eventually
    const calls = cc.assetManager.loadBundle.mock.calls.map((c) => c[0]);
    expect(calls).toContain('main');
  });

  // ── Game run ───────────────────────────────────────────

  test('should call cc.game.run once all bundles loaded', () => {
    window.boot();
    expect(cc.game.run).toHaveBeenCalled();
    const option = cc.game.run.mock.calls[0][0];
    expect(option.id).toBe('GameCanvas');
    expect(option.frameRate).toBe(60);
  });

  // ── Option construction ────────────────────────────────

  test('should set debugMode to ERROR when debug is false', () => {
    window.boot();
    const option = cc.game.run.mock.calls[0][0];
    expect(option.debugMode).toBe('ERROR');
    expect(option.showFPS).toBe(false);
  });

  test('should set debugMode to INFO when debug is true', () => {
    window._CCSettings = createSettings({ debug: true });
    eval(loadBoot());
    window.boot();
    const option = cc.game.run.mock.calls[0][0];
    expect(option.debugMode).toBe('INFO');
    expect(option.showFPS).toBe(true);
  });

  test('should pass groupList and collisionMatrix from settings to options', () => {
    window.boot();
    const option = cc.game.run.mock.calls[0][0];
    expect(option.groupList).toEqual(['default', 'world']);
    expect(option.collisionMatrix).toEqual([[true], [false, false]]);
  });

  // ── View configuration (via onStart) ───────────────────

  test('should enable retina and browser resize', () => {
    window.boot();
    expect(cc.view.enableRetina).toHaveBeenCalledWith(true);
    expect(cc.view.resizeWithBrowserSize).toHaveBeenCalledWith(true);
  });

  // ── Loading display (setLoadingDisplay) ────────────────

  test('should show splash and register progress callback in browser', () => {
    window.boot();
    const splash = document.getElementById('splash');
    expect(splash.style.display).toBe('block');
  });

  test('should register EVENT_AFTER_SCENE_LAUNCH to hide splash', () => {
    window.boot();
    expect(cc.director.once).toHaveBeenCalledWith(
      'after-scene-launch',
      expect.any(Function),
    );
    // Simulate the event callback
    const hideCallback = cc.director.once.mock.calls[0][1];
    hideCallback();
    const splash = document.getElementById('splash');
    expect(splash.style.display).toBe('none');
  });

  // ── Orientation on mobile ──────────────────────────────

  test('should set portrait orientation on mobile when orientation is portrait', () => {
    cc.sys.isMobile = true;
    window._CCSettings = createSettings({ orientation: 'portrait' });
    eval(loadBoot());
    window.boot();
    expect(cc.view.setOrientation).toHaveBeenCalledWith('portrait');
  });

  test('should set landscape orientation on mobile when orientation is landscape', () => {
    cc.sys.isMobile = true;
    window._CCSettings = createSettings({ orientation: 'landscape' });
    eval(loadBoot());
    window.boot();
    expect(cc.view.setOrientation).toHaveBeenCalledWith('landscape');
  });

  test('should not set orientation when not mobile', () => {
    cc.sys.isMobile = false;
    window.boot();
    expect(cc.view.setOrientation).not.toHaveBeenCalled();
  });

  // ── Auto full-screen exclusion on mobile ───────────────

  test('should disable auto full-screen for excluded browser types on mobile', () => {
    cc.sys.isMobile = true;
    cc.sys.browserType = 'wechat';
    window._CCSettings = createSettings();
    eval(loadBoot());
    window.boot();
    expect(cc.view.enableAutoFullScreen).toHaveBeenCalledWith(false);
  });

  test('should enable auto full-screen for non-excluded browsers on mobile', () => {
    cc.sys.isMobile = true;
    cc.sys.browserType = 'chrome';
    window._CCSettings = createSettings();
    eval(loadBoot());
    window.boot();
    expect(cc.view.enableAutoFullScreen).toHaveBeenCalledWith(true);
  });

  // ── Android download concurrency ───────────────────────

  test('should limit download concurrency on Android browser', () => {
    cc.sys.isBrowser = true;
    cc.sys.os = 'Android';
    cc.sys.OS_ANDROID = 'Android';
    window._CCSettings = createSettings();
    eval(loadBoot());
    window.boot();
    expect(cc.assetManager.downloader.maxConcurrency).toBe(2);
    expect(cc.assetManager.downloader.maxRequestsPerFrame).toBe(2);
  });

  test('should not limit download concurrency on non-Android browser', () => {
    cc.sys.isBrowser = true;
    cc.sys.os = 'iOS';
    cc.sys.OS_ANDROID = 'Android';
    cc.assetManager.downloader.maxConcurrency = 6;
    cc.assetManager.downloader.maxRequestsPerFrame = 6;
    window._CCSettings = createSettings();
    eval(loadBoot());
    window.boot();
    expect(cc.assetManager.downloader.maxConcurrency).toBe(6);
    expect(cc.assetManager.downloader.maxRequestsPerFrame).toBe(6);
  });

  // ── Scene loading ──────────────────────────────────────

  test('should load the launch scene from settings', () => {
    window.boot();
    const bundleFindFn = cc.assetManager.bundles.find;
    expect(bundleFindFn).toHaveBeenCalled();
    // The mock bundle.loadScene should have been called
    const mockBundle = bundleFindFn.mock.results[0].value;
    expect(mockBundle.loadScene).toHaveBeenCalledWith(
      'db://assets/start/startScene.fire',
      null,
      expect.any(Function),
      expect.any(Function),
    );
  });

  test('should run scene and show canvas on successful scene load', () => {
    window.boot();
    expect(cc.director.runSceneImmediate).toHaveBeenCalled();
    const canvas = document.getElementById('GameCanvas');
    expect(canvas.style.visibility).toBe('');
    const div = document.getElementById('GameDiv');
    expect(div.style.backgroundImage).toBe('');
  });

  // ── Error handling in bundle callback ──────────────────

  test('should log error when bundle loading fails', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    // Make loadScript callback receive an error
    cc.assetManager.loadScript.mockImplementation((scripts, cb) => {
      cb(new Error('script load failed'));
    });
    window._CCSettings = createSettings();
    eval(loadBoot());
    window.boot();
    expect(consoleSpy).toHaveBeenCalledWith(
      'script load failed',
      expect.anything(),
    );
    consoleSpy.mockRestore();
  });
});
