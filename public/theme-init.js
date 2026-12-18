(function () {
  var mode = "system";
  try {
    var stored = JSON.parse(localStorage.getItem("theme") || "null");
    if (stored && stored.state && stored.state.mode) mode = stored.state.mode;
  } catch (e) {
    mode = "system";
  }
  var dark =
    mode === "dark" ||
    (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
})();
