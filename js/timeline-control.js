// timeline-control.js
// Selector de año + botón "Reproducir evolución": anima con D3 la posición
// de todas las localidades entre 2022 → 2023 → 2024 en secuencia.

(function () {
  const AÑOS = [2022, 2023, 2024];
  const STEP_DURATION = 1200; // ms por transición
  const STEP_PAUSE = 300; // ms de pausa entre años

  // Con prefers-reduced-motion: mismo recorrido 2022 → 2023 → 2024, pero
  // cada año aparece de golpe (sin interpolar posiciones) y se sostiene el
  // mismo tiempo que duraría la transición.
  function prefiereMovimientoReducido() {
    return (
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function esperar(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function reproducirEvolucion(chart, { onYearChange, onYearStart, playBtn } = {}) {
    if (playBtn) {
      playBtn.disabled = true;
    }

    onYearStart && onYearStart(AÑOS[0], 0);
    chart.setYear(AÑOS[0]);
    onYearChange && onYearChange(AÑOS[0]);
    await esperar(400);

    const reducido = prefiereMovimientoReducido();
    for (let i = 1; i < AÑOS.length; i++) {
      if (reducido) {
        onYearStart && onYearStart(AÑOS[i], 0);
        chart.setYear(AÑOS[i]);
        await esperar(STEP_DURATION);
      } else {
        onYearStart && onYearStart(AÑOS[i], STEP_DURATION);
        await chart.transitionToYear(AÑOS[i], STEP_DURATION);
      }
      onYearChange && onYearChange(AÑOS[i]);
      if (i < AÑOS.length - 1) await esperar(STEP_PAUSE);
    }

    if (playBtn) {
      playBtn.disabled = false;
    }
  }

  window.IDESTimeline = { AÑOS, STEP_DURATION, reproducirEvolucion };
})();
