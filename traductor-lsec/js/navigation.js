// Menú móvil y marca de la página actual
(function () {
  const b = document.getElementById("menuBtn"), n = document.getElementById("nav");
  if (b && n) b.addEventListener("click", () => b.setAttribute("aria-expanded", n.classList.toggle("open")));
  const aqui = location.pathname.split("/").pop();
  document.querySelectorAll(".tabs a[data-page]").forEach((a) => { if (a.dataset.page === aqui) a.setAttribute("aria-current", "page"); });
})();
