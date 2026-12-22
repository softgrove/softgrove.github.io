importScripts("/assets/string-art-core.js");

self.onmessage = (event) => {
  const message = event.data;
  if (!message || message.type !== "start") return;
  try {
    const pixels = new Uint8Array(message.pixels);
    const result = self.StringArtCore.solve({
      pixels,
      size: message.size,
      pinCount: message.pinCount,
      lineCount: message.lineCount,
      diameterMM: message.diameterMM,
      palette: message.palette,
      progress(completed) {
        self.postMessage({ type: "progress", completed, total: message.lineCount });
      },
    });
    self.postMessage({ type: "complete", sequence: result.sequence, hitLineLimit: result.hitLineLimit });
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};
