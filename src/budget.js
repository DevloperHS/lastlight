// A nonblocking timer query measures only our draws. On systems without the
// extension, measure late frames instead. Neither measures total laptop load.
export function budget(gl, resize, bench) {
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  let query,
    busy = 0,
    samples = 0,
    frames = 0,
    since = 0,
    last = 0,
    scale = 1,
    low = 0,
    rate = 30;
  const profile = document.getElementById("profile");
  const adapter = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = adapter
    ? gl.getParameter(adapter.UNMASKED_RENDERER_WEBGL)
    : "WebGL 2";
  const badge = document.getElementById("adapter");
  if (badge)
    badge.textContent =
      gpu.match(/(?:NVIDIA GeForce RTX \d+|AMD Radeon \w+|Intel[^,]*)/i)?.[0] ??
      gpu.slice(0, 45);
  function begin(now) {
    if (!since) since = now;
    frames++;
    if (query && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        busy += gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        samples++;
      }
      gl.deleteQuery(query);
      query = null;
    }
    if (now - since >= 2200) {
      const fps = (frames * 1000) / (now - since),
        ms = samples ? busy / samples : 0;
      const cost = samples ? (ms * rate) / 1000 : rate / fps;
      if (!bench && now - last > 4200) {
        let before = scale;
        if (cost > (samples ? 0.66 : 1.17)) {
          if (scale > 0.69) scale = Math.max(0.68, scale - 0.1);
          else rate = 24;
          low = 0;
        } else if (cost < (samples ? 0.41 : 1.04) && ++low >= 3) {
          if (rate === 24) rate = 30;
          else if (samples) scale = Math.min(1, scale + 0.05);
          low = 0;
        } else if (cost >= (samples ? 0.41 : 1.04)) low = 0;
        if (before !== scale) {
          resize();
          last = now;
        }
      }
      if (profile)
        profile.textContent =
          gpu +
          " · " +
          gl.drawingBufferWidth +
          "×" +
          gl.drawingBufferHeight +
          " · " +
          fps.toFixed(1) +
          " FPS · " +
          (samples ? ms.toFixed(1) + " ms GPU" : "frame pacing") +
          " · cap " +
          rate;
      since = now;
      frames = samples = busy = 0;
    }
    if (ext && !query && frames % 4 === 1) {
      query = gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
      return true;
    }
    return false;
  }
  return {
    begin,
    end() {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
    },
    get fps() {
      return rate;
    },
    get scale() {
      return scale;
    },
  };
}
