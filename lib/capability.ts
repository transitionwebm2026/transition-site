/**
 * Can this device run the 3D site? Without hardware acceleration (a blocklisted or missing GPU, a virtual machine)
 * the browser draws WebGL on the CPU: the page freezes for many seconds and then runs at a few frames per second.
 * Those visitors, and anyone asking to save data, get the static pages instead. Client only.
 * `?webgl=force` (and the QA flags `?shot` / `?debug`) skip the check.
 *
 * The test needs a WebGL context, and a software one takes over a second to create: it is made in a worker, off the
 * main thread, wherever the browser can.
 */
let answer: Promise<boolean> | null = null;

/** Self-contained (it is also the worker's source). No arguments from outside, no imports. */
function probe(canvas: HTMLCanvasElement | OffscreenCanvas, forced: boolean): boolean {
  // failIfMajorPerformanceCaveat: no context at all when it would be a software one.
  const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: !forced }) as WebGL2RenderingContext | null;
  if (!gl) return false;
  // Some software renderers do not report the caveat: go by the renderer's name too.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return forced || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
}

const onMainThread = (forced: boolean) => {
  try {
    return probe(document.createElement('canvas'), forced);
  } catch {
    return false;
  }
};

function inWorker(forced: boolean): Promise<boolean> {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return Promise.resolve(onMainThread(forced));
  return new Promise((resolve) => {
    let worker: Worker | null = null;
    let url = '';
    const done = (value: boolean) => {
      window.clearTimeout(timer);
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
      resolve(value);
    };
    // A worker that never answers (blocked, or a stuck driver) must not hold the page back.
    const timer = window.setTimeout(() => done(onMainThread(forced)), 4000);
    try {
      const source = `const probe = ${probe.toString()}; onmessage = (e) => postMessage(probe(new OffscreenCanvas(1, 1), e.data));`;
      url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.onmessage = (e) => done(Boolean(e.data));
      worker.onerror = () => done(onMainThread(forced));
      worker.postMessage(forced);
    } catch {
      done(onMainThread(forced));
    }
  });
}

export function canRun3D(): Promise<boolean> {
  if (answer) return answer;
  const q = new URLSearchParams(window.location.search);
  const forced = q.get('webgl') === 'force' || q.has('shot') || q.has('debug');
  const { connection, deviceMemory } = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (!forced && (connection?.saveData || (deviceMemory !== undefined && deviceMemory <= 0.5))) return (answer = Promise.resolve(false));
  return (answer = inWorker(forced));
}
