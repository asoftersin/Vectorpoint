// Kopierar instruktionen och underlaget i en övning. Knappen visas bara när skriptet fungerar.
document.querySelectorAll("button[data-kopiera]").forEach(function (button) {
  var section = button.closest("section");
  var status = button.parentElement.querySelector("[role=status]");
  var rad = function (row) {
    var text = row.innerText.trim();
    if (row.matches("h3")) return "\n" + text;
    if (row.matches("ol > li")) return (Array.from(row.parentElement.children).indexOf(row) + 1) + ". " + text;
    return text;
  };
  var visa = function (besked) {
    status.textContent = "";
    setTimeout(function () {
      status.textContent = besked;
      status.scrollIntoView({ block: "nearest" });
    }, 50);
  };
  button.hidden = false;
  button.addEventListener("click", function () {
    var boxar = button.dataset.fran
      ? button.dataset.fran.split(" ").map(function (id) { return document.getElementById(id); })
      : Array.from(section.querySelectorAll(".dokument"));
    var text = boxar.map(function (box, index) {
      var heading = box.previousElementSibling;
      var rubrik = index && heading && heading.matches("h3") ? heading.textContent.trim().toUpperCase() + "\n" : "";
      return rubrik + Array.from(box.querySelectorAll("h3, p, li")).map(rad).join("\n").trim();
    }).join("\n\n").replace(/\u00a0/g, " ");
    var done = function () { visa("Kopierat. Klistra in texten i " + button.dataset.kopiera + "."); };
    var failed = function () { visa("Det gick inte att kopiera. Markera texten och kopiera den själv."); };
    if (!navigator.clipboard) return failed();
    navigator.clipboard.writeText(text).then(done, failed);
  });
});
