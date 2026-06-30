/**
 * Creates a fresh mock of the Cocos Creator `cc` global and related DOM,
 * isolating each test from side-effects.
 */
function createCCMock(overrides = {}) {
  const director = {
    once: jest.fn(),
    runSceneImmediate: jest.fn(),
  };

  const view = {
    enableRetina: jest.fn(),
    resizeWithBrowserSize: jest.fn(),
    setOrientation: jest.fn(),
    enableAutoFullScreen: jest.fn(),
  };

  const assetManager = {
    init: jest.fn(),
    loadScript: jest.fn((scripts, cb) => cb(null)),
    loadBundle: jest.fn((name, cb) => cb(null)),
    downloader: { maxConcurrency: 6, maxRequestsPerFrame: 6 },
    bundles: {
      find: jest.fn(() => ({
        getSceneInfo: jest.fn(() => true),
        loadScene: jest.fn((scene, _a, _b, cb) => cb(null, { name: scene })),
      })),
    },
  };

  const game = {
    run: jest.fn((option, onStart) => { if (onStart) onStart(); }),
  };

  const cc = {
    AssetManager: {
      BuiltinBundleName: {
        RESOURCES: 'resources',
        INTERNAL: 'internal',
        MAIN: 'main',
      },
    },
    Director: { EVENT_AFTER_SCENE_LAUNCH: 'after-scene-launch' },
    director,
    view,
    sys: {
      isBrowser: true,
      isMobile: false,
      os: 'Android',
      OS_ANDROID: 'Android',
      browserType: 'chrome',
      BROWSER_TYPE_BAIDU: 'baidu',
      BROWSER_TYPE_BAIDU_APP: 'baiduApp',
      BROWSER_TYPE_WECHAT: 'wechat',
      BROWSER_TYPE_MOBILE_QQ: 'mobileQQ',
      BROWSER_TYPE_MIUI: 'miui',
      BROWSER_TYPE_HUAWEI: 'huawei',
      BROWSER_TYPE_UC: 'uc',
    },
    macro: {
      ORIENTATION_LANDSCAPE: 'landscape',
      ORIENTATION_PORTRAIT: 'portrait',
      CLEANUP_IMAGE_CACHE: false,
    },
    debug: { DebugMode: { INFO: 'INFO', ERROR: 'ERROR' } },
    assetManager,
    game,
    ...overrides,
  };

  return cc;
}

/**
 * Creates a minimal settings object matching the structure produced by
 * src/settings.b2ba0.js.
 */
function createSettings(overrides = {}) {
  return {
    platform: 'web-mobile',
    groupList: ['default', 'world'],
    collisionMatrix: [[true], [false, false]],
    hasResourcesBundle: true,
    hasStartSceneBundle: false,
    remoteBundles: [],
    subpackages: [],
    launchScene: 'db://assets/start/startScene.fire',
    orientation: 'portrait',
    debug: false,
    jsList: [
      'assets/scripts/plugins/async.c473b.js',
      'assets/scripts/plugins/pako.min.f52f3.js',
      'assets/scripts/plugins/regenerator_runtime.e841b.js',
    ],
    bundleVers: {
      internal: 'd17e2',
      common: '70e69',
      game: '6db07',
      logon: 'f7952',
      resources: 'fc7aa',
      main: '81e49',
    },
    ...overrides,
  };
}

module.exports = { createCCMock, createSettings };
