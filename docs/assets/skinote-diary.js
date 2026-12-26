(() => {
  const sheet = document.getElementById("visit-summary");
  const fields = sheet.querySelectorAll("textarea, select");

  // Print the full text, including lines scrolled out of the input.
  function sync() {
    for (const field of fields) {
      field.parentElement.nextElementSibling.textContent = field.value;
    }
  }

  function clear() {
    for (const field of fields) field.value = "";
    sync();
  }

  for (const button of document.querySelectorAll(".print")) {
    button.addEventListener("click", () => window.print());
    button.hidden = false;
  }
  document.querySelector(".dl").hidden = false;
  document.getElementById("clear").addEventListener("click", () => {
    clear();
    fields[0].focus();
  });
  sheet.addEventListener("input", sync);
  window.addEventListener("beforeprint", sync);
  window.addEventListener("pagehide", clear);
  clear();
})();
