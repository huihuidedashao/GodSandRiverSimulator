/**
 * Unit tests for the inline loadScript() function in index.html.
 *
 * loadScript creates a <script> element, appends it to the body,
 * and invokes the callback once the script has loaded.
 */

describe('loadScript (index.html inline helper)', () => {
  let loadScript;

  beforeEach(() => {
    // Simulate the function extracted from index.html
    loadScript = function (moduleName, cb) {
      function scriptLoaded() {
        document.body.removeChild(domScript);
        domScript.removeEventListener('load', scriptLoaded, false);
        cb && cb();
      }
      var domScript = document.createElement('script');
      domScript.async = true;
      domScript.src = moduleName;
      domScript.addEventListener('load', scriptLoaded, false);
      document.body.appendChild(domScript);
    };
  });

  test('should create and append a script element to the body', () => {
    loadScript('test-module.js');
    const scripts = document.querySelectorAll('script[src="test-module.js"]');
    expect(scripts.length).toBe(1);
  });

  test('should set script src to the given module name', () => {
    loadScript('cocos2d-js-min.379f2.js');
    const script = document.querySelector('script[src="cocos2d-js-min.379f2.js"]');
    expect(script).not.toBeNull();
    expect(script.src).toContain('cocos2d-js-min.379f2.js');
  });

  test('should set async to true on the script element', () => {
    loadScript('some-lib.js');
    const script = document.querySelector('script[src="some-lib.js"]');
    expect(script.async).toBe(true);
  });

  test('should call the callback when the script fires load event', () => {
    const cb = jest.fn();
    loadScript('module.js', cb);
    const script = document.querySelector('script[src="module.js"]');
    // Simulate the load event
    script.dispatchEvent(new Event('load'));
    expect(cb).toHaveBeenCalledTimes(1);
  });

  test('should remove the script element after load', () => {
    const cb = jest.fn();
    loadScript('cleanup.js', cb);
    const script = document.querySelector('script[src="cleanup.js"]');
    script.dispatchEvent(new Event('load'));
    expect(document.querySelector('script[src="cleanup.js"]')).toBeNull();
  });

  test('should not throw if no callback is provided', () => {
    loadScript('no-cb.js');
    const script = document.querySelector('script[src="no-cb.js"]');
    expect(() => {
      script.dispatchEvent(new Event('load'));
    }).not.toThrow();
  });

  test('should handle multiple concurrent loadScript calls', () => {
    const cb1 = jest.fn();
    const cb2 = jest.fn();
    loadScript('first.js', cb1);
    loadScript('second.js', cb2);

    const first = document.querySelector('script[src="first.js"]');
    const second = document.querySelector('script[src="second.js"]');

    second.dispatchEvent(new Event('load'));
    expect(cb2).toHaveBeenCalledTimes(1);
    expect(cb1).not.toHaveBeenCalled();

    first.dispatchEvent(new Event('load'));
    expect(cb1).toHaveBeenCalledTimes(1);
  });
});
