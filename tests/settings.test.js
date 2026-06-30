/**
 * Unit tests for src/settings.b2ba0.js
 *
 * The settings module assigns window._CCSettings with the game
 * configuration used by the Cocos Creator boot process.
 */

describe('Settings module (src/settings.b2ba0.js)', () => {
  beforeEach(() => {
    delete window._CCSettings;
  });

  function loadSettings() {
    // Re-evaluate the settings script in the current window context
    const fs = require('fs');
    const path = require('path');
    const code = fs.readFileSync(
      path.resolve(__dirname, '../src/settings.b2ba0.js'),
      'utf-8',
    );
    // eslint-disable-next-line no-eval
    eval(code);
    return window._CCSettings;
  }

  test('should populate window._CCSettings', () => {
    const settings = loadSettings();
    expect(settings).toBeDefined();
    expect(typeof settings).toBe('object');
  });

  test('should set platform to web-mobile', () => {
    const settings = loadSettings();
    expect(settings.platform).toBe('web-mobile');
  });

  test('should define groupList with default and world', () => {
    const settings = loadSettings();
    expect(settings.groupList).toEqual(['default', 'world']);
  });

  test('should define collisionMatrix correctly', () => {
    const settings = loadSettings();
    expect(settings.collisionMatrix).toEqual([[true], [false, false]]);
  });

  test('should have hasResourcesBundle set to true', () => {
    const settings = loadSettings();
    expect(settings.hasResourcesBundle).toBe(true);
  });

  test('should have hasStartSceneBundle set to false', () => {
    const settings = loadSettings();
    expect(settings.hasStartSceneBundle).toBe(false);
  });

  test('should set launchScene to startScene', () => {
    const settings = loadSettings();
    expect(settings.launchScene).toBe('db://assets/start/startScene.fire');
  });

  test('should set orientation to portrait', () => {
    const settings = loadSettings();
    expect(settings.orientation).toBe('portrait');
  });

  test('should list required JS plugins in jsList', () => {
    const settings = loadSettings();
    expect(settings.jsList).toHaveLength(3);
    expect(settings.jsList).toContain('assets/scripts/plugins/async.c473b.js');
    expect(settings.jsList).toContain('assets/scripts/plugins/pako.min.f52f3.js');
    expect(settings.jsList).toContain('assets/scripts/plugins/regenerator_runtime.e841b.js');
  });

  test('should contain all expected bundle versions', () => {
    const settings = loadSettings();
    expect(settings.bundleVers).toEqual({
      internal: 'd17e2',
      common: '70e69',
      game: '6db07',
      logon: 'f7952',
      resources: 'fc7aa',
      main: '81e49',
    });
  });

  test('should have empty remoteBundles and subpackages', () => {
    const settings = loadSettings();
    expect(settings.remoteBundles).toEqual([]);
    expect(settings.subpackages).toEqual([]);
  });
});
