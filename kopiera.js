// Kopierar instruktionen och underlaget i en övning. Knappen visas bara när skriptet fungerar.
document.querySelectorAll("button[data-kopiera]").forEach(function (button) {
  var section = button.closest("section");
  var status = button.parentElement.querySelector("[role=status]");
  button.hidden = false;
  button.addEventListener("click", function () {
    var text = Array.from(section.querySelectorAll(".dokument")).map(function (box, index) {
      var heading = box.previousElementSibling;
      var lines = Array.from(box.querySelectorAll("p, li")).map(function (row) { return row.textContent.trim(); });
      return (index ? heading.textContent.trim().toUpperCase() + "\n" : "") + lines.join("\n");
    }).join("\n\n").replace(/\u00a0/g, " ");
    var done = function () { status.textContent = "Kopierat. Klistra in texten i " + button.dataset.kopiera + "."; };
    var failed = function () { status.textContent = "Det gick inte att kopiera. Markera texten och kopiera den själv."; };
    if (!navigator.clipboard) return failed();
    navigator.clipboard.writeText(text).then(done, failed);
  });
});
