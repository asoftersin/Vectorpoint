// Visar samma företagsfråga som högst upp i guiden, direkt under prompten som besökaren nyss kopierade.
(function () {
  var fraga = document.querySelector(".jobbrad b");
  var svar = document.querySelector(".jobbrad span");
  if (!fraga || !svar) return;
  var slug = location.pathname.split("/")[1];
  document.querySelectorAll(".copy button[data-jobb]").forEach(function (knapp) {
    knapp.addEventListener("click", function () {
      if (document.querySelector(".jobb-efter")) return;
      var rad = document.createElement("p");
      var lank = document.createElement("a");
      rad.className = "jobb-efter";
      lank.href = "#jobbet";
      lank.dataset.goatcounterClick = slug + "-jobb-kopierat";
      lank.textContent = svar.textContent;
      rad.append(fraga.textContent + " ", lank);
      knapp.closest(".copy").after(rad);
    });
  });
})();
