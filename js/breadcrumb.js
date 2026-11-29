// breadcrumb.js
// Miga de pan reutilizable, ligada a la estructura de navegación del sitio
// — mismo patrón que taller-template.js/ficha-dimension-template.js: la
// plantilla no cambia, cada página solo aporta su propia cadena de items.
//
// items: [{label, href}, ...] en orden raíz → hoja. El último item se
// renderiza SIEMPRE como texto plano (la página actual), tenga o no href.

(function () {
  function render(container, items) {
    if (!container) return;

    const nav = document.createElement("nav");
    nav.className = "breadcrumb";
    nav.setAttribute("aria-label", "Miga de pan");

    const ol = document.createElement("ol");
    ol.className = "breadcrumb__list";

    items.forEach((item, i) => {
      const esUltimo = i === items.length - 1;

      const li = document.createElement("li");
      li.className = "breadcrumb__item";

      if (esUltimo) {
        li.classList.add("is-current");
        li.setAttribute("aria-current", "page");
        const span = document.createElement("span");
        span.textContent = item.label;
        li.appendChild(span);
      } else {
        const a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.label;
        li.appendChild(a);
      }
      ol.appendChild(li);

      if (!esUltimo) {
        const sep = document.createElement("li");
        sep.className = "breadcrumb__separator";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "/";
        ol.appendChild(sep);
      }
    });

    nav.appendChild(ol);
    container.replaceWith(nav);
  }

  // Nav principal en pantallas angostas: es una tira con scroll horizontal
  // (ver #nav-real en explorador.css). Al cargar, se desplaza para que el
  // enlace de la página actual quede a la vista — p. ej. "Preguntas
  // Frecuentes" queda fuera de pantalla a 375px. Solo mueve la tira, nunca
  // la página.
  function mostrarEnlaceActivo() {
    const ul = document.querySelector("#nav-real ul");
    const activo = ul && ul.querySelector("li.is-active");
    if (!activo || ul.scrollWidth <= ul.clientWidth) return;
    const destino = activo.offsetLeft - (ul.clientWidth - activo.offsetWidth) / 2;
    ul.scrollLeft = Math.max(0, destino - ul.offsetLeft);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mostrarEnlaceActivo);
  } else {
    mostrarEnlaceActivo();
  }

  window.IDESBreadcrumb = { render };
})();
