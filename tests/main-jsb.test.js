/**
 * Unit tests for the JSB (native runtime) branch in main.ad7a5.js.
 *
 * When window.jsb is truthy the script requires native modules and
 * calls window.boot().
 */

const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { createCCMock, createSettings } = require('./helpers/ccMock');

function loadBootCode() {
  return fs.readFileSync(
    path.resolve(__dirname, '../main.ad7a5.js'),
    'utf-8',
  );
}

function runInSandbox(code, sandbox) {
  const script = new vm.Script(code, { filename: 'main.ad7a5.js' });
  const ctx = vm.createContext(sandbox);
  script.runInContext(ctx);
  return ctx;
}

describe('JSB branch (native runtime detection)', () => {
  let cc;
  let requireCalls;

  function buildSandbox(overrides = {}) {
    requireCalls = [];
    cc = createCCMock();
    const mockRequire = function (mod) {
      requireCalls.push(mod);
    };
    return {
      window: {
        _CCSettings: createSettings(),
        boot: jest.fn(),
        jsb: undefined,
        ...overrides,
      },
      cc,
      require: mockRequire,
      console,
      setTimeout,
      document: {
        getElementById: jest.fn(() => ({ style: {}, querySelector: jest.fn(() => ({ style: {} })) })),
      },
      CC_PHYSICS_BUILTIN: overrides.CC_PHYSICS_BUILTIN || false,
      CC_PHYSICS_CANNON: overrides.CC_PHYSICS_CANNON || false,
      loadRuntime: overrides.loadRuntime,
      typeof: undefined,
    };
  }

  test('should not call require when window.jsb is falsy', () => {
    const sandbox = buildSandbox({ jsb: undefined });
    runInSandbox(loadBootCode(), sandbox);
    expect(requireCalls).toHaveLength(0);
  });

  test('should use jsb-engine when jsb is truthy and loadRuntime is not a function', () => {
    const sandbox = buildSandbox({ jsb: true });
    runInSandbox(loadBootCode(), sandbox);
    expect(requireCalls).toContain('src/settings.b2ba0.js');
    expect(requireCalls).toContain('src/cocos2d-jsb.js');
    expect(requireCalls).toContain('jsb-adapter/jsb-engine.js');
    expect(requireCalls).not.toContain('src/cocos2d-runtime.js');
  });

  test('should use runtime-engine when loadRuntime is a function', () => {
    const sandbox = buildSandbox({ jsb: true, loadRuntime: function () {} });
    runInSandbox(loadBootCode(), sandbox);
    expect(requireCalls).toContain('src/cocos2d-runtime.js');
    expect(requireCalls).toContain('jsb-adapter/engine/index.js');
    expect(requireCalls).not.toContain('src/cocos2d-jsb.js');
  });

  test('should require physics when CC_PHYSICS_BUILTIN is true', () => {
    const sandbox = buildSandbox({ jsb: true, CC_PHYSICS_BUILTIN: true });
    sandbox.CC_PHYSICS_BUILTIN = true;
    runInSandbox(loadBootCode(), sandbox);
    expect(requireCalls).toContain('src/physics.js');
  });

  test('should require physics when CC_PHYSICS_CANNON is true', () => {
    const sandbox = buildSandbox({ jsb: true, CC_PHYSICS_CANNON: true });
    sandbox.CC_PHYSICS_CANNON = true;
    runInSandbox(loadBootCode(), sandbox);
    expect(requireCalls).toContain('src/physics.js');
  });

  test('should not require physics when both physics flags are false', () => {
    const sandbox = buildSandbox({ jsb: true });
    runInSandbox(loadBootCode(), sandbox);
    expect(requireCalls).not.toContain('src/physics.js');
  });

  test('should set cc.macro.CLEANUP_IMAGE_CACHE to true', () => {
    const sandbox = buildSandbox({ jsb: true });
    runInSandbox(loadBootCode(), sandbox);
    expect(cc.macro.CLEANUP_IMAGE_CACHE).toBe(true);
  });

  test('should call window.boot() in JSB branch (verified via side effect)', () => {
    const sandbox = buildSandbox({ jsb: true });
    // Before boot, _CCSettings is defined
    expect(sandbox.window._CCSettings).toBeDefined();
    runInSandbox(loadBootCode(), sandbox);
    // boot() clears _CCSettings as its first action
    expect(sandbox.window._CCSettings).toBeUndefined();
  });
});
