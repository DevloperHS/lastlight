// A failed upgrade must never strand the player on the launch screen.
export function loadImage(url, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => {
      image.onload = image.onerror = null;
      image.removeAttribute("src");
      reject(new Error("Texture timed out: " + url));
    }, timeout);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Texture unavailable: " + url));
    };
    image.decoding = "async";
    image.fetchPriority = "low";
    image.src = url;
  });
}

export async function upgradeMap(url, load = loadImage, wait = delay) {
  for (const pause of [0, 700, 2800]) {
    if (pause) await wait(pause);
    try {
      return await load(url);
    } catch {
      // Keep the bundled map if the connection never recovers.
    }
  }
  return null;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function streamMap(preview, url, apply, load = loadImage) {
  let upgraded = false;
  load(preview).then(image => {
    if (!upgraded) apply(image);
  }, () => {});
  return upgradeMap(url, load).then(image => {
    if (image) {
      upgraded = true;
      apply(image);
    }
  });
}
