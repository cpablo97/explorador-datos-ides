// latex-ajuste.js
// Renderiza fórmulas LaTeX con KaTeX y las ajusta al ancho de su caja, sin
// scroll horizontal (corrección del cliente: con scroll, una fórmula como
// "… × 10 000" se veía cortada como "× 1" y parecía multiplicar por 1).
//
// Pasos, de menos a más invasivo:
//   1. Se reduce el tamaño de letra de la fórmula hasta que quepa, con un
//      piso legible (TAMANO_MINIMO_PX).
//   2. Si ni al tamaño mínimo cabe, se vuelve a renderizar partiendo los
//      \text{…} largos en varias líneas (cortes en espacios), probando
//      líneas cada vez más cortas.
// Se vuelve a ajustar cuando la caja cambia de ancho (ResizeObserver).
//
// Usado por js/scrollytelling-intro.js (fórmula de cada indicador en la
// página de inicio) y js/ficha-tecnica-template.js (ficha técnica).

(function () {
  const TAMANO_MINIMO_PX = 11;
  const LARGOS_DE_LINEA = [null, 60, 44, 32];

  function tieneDelimitadoresLatex(latex) {
    return /\\\(|\\\[|\$/.test(latex);
  }

  // Parte un texto en trozos de como mucho `max` caracteres, cortando en
  // espacios (una palabra más larga que `max` queda entera en su línea).
  function partirEnLineas(texto, max) {
    const palabras = texto.split(/\s+/).filter(Boolean);
    const lineas = [];
    let actual = "";
    palabras.forEach((p) => {
      if (actual && (actual + " " + p).length > max) {
        lineas.push(actual);
        actual = p;
      } else {
        actual = actual ? actual + " " + p : p;
      }
    });
    if (actual) lineas.push(actual);
    return lineas;
  }

  // Reemplaza cada \text{…} (sin llaves anidadas) de más de `max`
  // caracteres por un bloque de varias líneas centradas.
  function partirTextosLargos(latex, max) {
    return latex.replace(/\\text\{([^{}]*)\}/g, (completo, contenido) => {
      if (contenido.length <= max) return completo;
      const lineas = partirEnLineas(contenido, max);
      if (lineas.length < 2) return completo;
      return (
        "\\begin{gathered}" + lineas.map((l) => `\\text{${l}}`).join("\\\\") + "\\end{gathered}"
      );
    });
  }

  function pintar(el, latex) {
    if (tieneDelimitadoresLatex(latex)) {
      // Prosa con fórmulas delimitadas (p. ej. una nota al pie): solo se
      // procesan las partes delimitadas, el resto queda como texto.
      el.textContent = latex;
      window.renderMathInElement(el, {
        delimiters: [
          { left: "\\(", right: "\\)", display: false },
          { left: "\\[", right: "\\]", display: true },
        ],
        throwOnError: false,
      });
    } else {
      window.katex.render(latex, el, { displayMode: true, throwOnError: false });
    }
  }

  // Ajusta el tamaño de letra de cada fórmula en bloque dentro de `el`.
  // Devuelve false si alguna no cabe ni al tamaño mínimo.
  function ajustarTamano(el) {
    const disponible = el.clientWidth;
    if (!disponible) return true; // caja oculta: se reajusta al mostrarse
    let cabe = true;
    el.querySelectorAll(".katex-display > .katex").forEach((nodo) => {
      nodo.style.fontSize = "";
      if (nodo.scrollWidth <= disponible) return;
      // El ancho no escala exactamente en proporción a la letra (KaTeX
      // tiene espaciados fijos), así que se repite hasta que quepa.
      let tamano = parseFloat(getComputedStyle(nodo).fontSize);
      for (let i = 0; i < 6 && nodo.scrollWidth > disponible; i++) {
        tamano = Math.max(TAMANO_MINIMO_PX, Math.floor(tamano * (disponible / nodo.scrollWidth) * 0.99 * 100) / 100);
        nodo.style.fontSize = `${tamano}px`;
        if (tamano === TAMANO_MINIMO_PX) break;
      }
      if (nodo.scrollWidth > disponible + 1) cabe = false;
    });
    return cabe;
  }

  function ajustar(el, latex) {
    for (const largo of LARGOS_DE_LINEA) {
      pintar(el, largo === null ? latex : partirTextosLargos(latex, largo));
      if (ajustarTamano(el)) return;
    }
  }

  // Fórmulas renderizadas, para reajustarlas al imprimir (el ancho del
  // papel no dispara el ResizeObserver).
  const registradas = new Map();
  function reajustarTodas() {
    registradas.forEach((latex, el) => {
      if (el.isConnected) ajustar(el, latex);
      else registradas.delete(el);
    });
  }
  window.addEventListener("beforeprint", reajustarTodas);
  window.addEventListener("afterprint", reajustarTodas);

  // Punto de entrada: renderiza `latex` en `el` y lo mantiene ajustado.
  function renderAjustado(el, latex) {
    if (!el || !latex || !window.katex) return;
    registradas.set(el, latex);
    ajustar(el, latex);

    if (el._latexObserver) el._latexObserver.disconnect();
    if (!window.ResizeObserver) return;
    let anchoPrevio = el.clientWidth;
    el._latexObserver = new ResizeObserver(() => {
      if (el.clientWidth === anchoPrevio) return;
      anchoPrevio = el.clientWidth;
      ajustar(el, latex);
    });
    el._latexObserver.observe(el);
  }

  window.IDESLatex = { renderAjustado, partirTextosLargos };
})();
