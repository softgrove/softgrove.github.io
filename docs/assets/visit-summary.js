(() => {
  const tool = document.getElementById("visit-tool");
  const editor = document.getElementById("visit-editor");
  const summary = document.getElementById("visit-summary");
  const fields = editor.querySelectorAll("textarea");
  const preview = document.getElementById("preview");
  const print = document.getElementById("print");
  const edit = document.getElementById("edit");

  // Keep the print view current even for the browser's own Print command.
  function sync() {
    for (const field of fields) {
      document.getElementById("note-" + field.id).textContent = field.value;
    }
  }

  function showPreview(active) {
    editor.hidden = preview.hidden = active;
    summary.hidden = print.hidden = edit.hidden = !active;
  }

  function clear() {
    for (const field of fields) field.value = "";
    sync();
    showPreview(false);
  }

  editor.addEventListener("input", sync);
  preview.addEventListener("click", () => {
    sync();
    showPreview(true);
    summary.querySelector("h2").focus();
  });
  edit.addEventListener("click", () => {
    showPreview(false);
    fields[0].focus();
  });
  print.addEventListener("click", () => window.print());
  document.getElementById("clear").addEventListener("click", () => {
    clear();
    fields[0].focus();
  });
  window.addEventListener("beforeprint", sync);
  // A browser history entry can retain the live DOM in the back-forward cache.
  window.addEventListener("pagehide", clear);
  clear();
  tool.hidden = false;
})();
