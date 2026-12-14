// Offline time advances only after each submitted frame.
export async function record(canvas, draw) {
  const status = document.createElement("output");
  status.style =
    "position:fixed;left:16px;bottom:16px;background:black;padding:9px";
  document.body.append(status);
  const small = document.createElement("canvas");
  small.width = 1920;
  small.height = 1080;
  const ctx = small.getContext("2d", { alpha: false });
  ctx.imageSmoothingQuality = "high";
  const config = {
    codec: "avc1.64002a",
    width: 1920,
    height: 1080,
    bitrate: 46000000,
    bitrateMode: "constant",
    framerate: 60,
    avc: { format: "annexb" },
    latencyMode: "realtime",
  };
  const test = new URLSearchParams(location.search).has("test");
  const total = test ? 60 : 3600;
  let bytes = [],
    chain = Promise.resolve(),
    first = true,
    error = null,
    count = 0;
  function flush() {
    if (!bytes.length) return;
    const body = new Blob(bytes),
      path = first ? "/movie?start" : "/movie";
    first = false;
    bytes = [];
    chain = chain.then(async () => {
      if (!(await fetch(path, { method: "POST", body })).ok)
        throw Error("Upload");
    });
  }
  try {
    if (!(await VideoEncoder.isConfigSupported(config)).supported)
      throw Error("No AVC encoder");
    const encoder = new VideoEncoder({
      output: (c) => {
        const b = new Uint8Array(c.byteLength);
        c.copyTo(b);
        bytes.push(b);
        count++;
        if (bytes.length === 30) flush();
      },
      error: (e) => {
        error = e;
      },
    });
    encoder.configure(config);
    const start = performance.now();
    for (let i = 0; i < total; i++) {
      if (error) throw error;
      draw(i / 60);
      ctx.drawImage(canvas, 0, 0, 1920, 1080);
      const frame = new VideoFrame(small, {
        timestamp: Math.round((i * 1e6) / 60),
        duration: 16667,
      });
      encoder.encode(frame, { keyFrame: i % 120 === 0 });
      frame.close();
      if (encoder.encodeQueueSize > 4) await encoder.flush();
      if (i % 8 === 0) {
        status.textContent =
          "RENDER   " +
          i +
          " / " +
          total +
          "   ·   " +
          Math.round((i * 1000) / (performance.now() - start)) +
          " fps";
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    await encoder.flush();
    encoder.close();
    flush();
    await chain;
    status.textContent =
      "COMPLETE   " +
      count +
      " frames in " +
      Math.round((performance.now() - start) / 1000) +
      "s";
  } catch (e) {
    status.textContent = e.message;
  }
}
