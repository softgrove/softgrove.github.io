importScripts("/assets/cross-stitch-core.js");

self.onmessage = ({ data }) => {
  if (data.type !== "start") return;
  try {
    const pattern = self.CrossStitchCore.makePattern(data.image, data.settings);
    self.postMessage({ type: "complete", pattern }, [pattern.cells.buffer]);
  } catch {
    self.postMessage({ type: "error" });
  }
};
