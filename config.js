// URL de la aplicación web de Google Apps Script (hoja "Herbicida App")
window.LABORES_API = "https://script.google.com/macros/s/AKfycbxfAiweKGboTLojecUtLidFI-q_O0SpX-1pzktQ8Ek9N9JyjF1V17hlwhL_KOj8bumfYw/exec";

// Avance pintado en los planos de los Excel (todas las labores). Se aplica sobre index.html si es una versión anterior.
addEventListener("DOMContentLoaded", function () {
  // Avance parcial por lote (formato "L1:1.50,L2" de la app de Herbicida): en el mapa cuenta el lote; se edita en la app de Herbicida.
  const lotePuro = l => String(l).split(":")[0].trim();
  if (typeof estadoLotes === "function" && typeof lista === "function") {
    window.estadoLotes = function (camp) {
      const st = {}, H = (typeof historico === "function" ? historico() || {} : {})[A.n] || {};
      Object.entries(H).forEach(([c, d]) => { if (!camp || c === camp) Object.entries(d).forEach(([p, ls]) => ls.forEach(l => { (st[l] = st[l] || {}); (st[l][p] = st[l][p] || []).push("Excel"); })); });
      lista().forEach(r => { if (r.lotes && (!camp || r.campana === camp)) String(r.lotes).split(",").forEach(l => { l = lotePuro(l); if (!l) return; (st[l] = st[l] || {}); (st[l][r.pasada] = st[l][r.pasada] || []).push(r.fecha); }); });
      return st;
    };
  }
  if (typeof editar === "function") {
    const editarOrig = editar;
    window.editar = function (id) {
      const r = S.items[id];
      if (r && String(r.lotes || "").includes(":")) {
        if (confirm("Este registro tiene avance parcial por lote (ha por lote). Para no perder ese detalle, edítalo en la app de Herbicida. ¿Abrirla ahora?")) location.href = "https://arroyogarciayerzon-maker.github.io/herbicida/#bd";
        return;
      }
      editarOrig(id);
    };
  }
  if (typeof historico !== "function" || String(historico).includes("_labores_hist")) return;
  window.historico = function () {
    if (MP._h !== undefined) return MP._h;
    try { MP._h = MP.mapas && MP.mapas._labores_hist ? JSON.parse(MP.mapas._labores_hist) : null; } catch (e) { MP._h = null; }
    return MP._h;
  };
  window.cargaMapas = async function (forzar) {
    let ult = 0; try { ult = +localStorage.getItem("herb.mapas.t") || 0; } catch (e) {}
    const viejo = !MP.mapas || !MP.mapas._labores_hist || Date.now() - ult > 3600e3;
    if (MP.cargando || !API || (!viejo && !forzar)) return;
    try { localStorage.setItem("herb.mapas.t", String(Date.now())); } catch (e) {}
    MP.cargando = true;
    try {
      const j = await (await fetch(API + "?action=mapas", { cache: "no-store" })).json();
      if (j.ok && j.mapas && Object.keys(j.mapas).length) { MP.mapas = j.mapas; MP._h = undefined; try { localStorage.setItem("herb.mapas", JSON.stringify(j.mapas)); } catch (e) {} MP.svgF = ""; if (T === "map") renderMapa(); }
    } catch (e) {} finally { MP.cargando = false; }
  };
  const renderOrig = renderMapa;
  window.renderMapa = function () {
    // campaña del mapa: la elegida; si no, la actual o, si esa no tiene nada pintado, la última con avance pintado
    if (!S.camp[A.n]) {
      const Hc = Object.keys((historico() || {})[A.n] || {}), cm = campActual();
      if (Hc.length && !Hc.includes(cm) && !lista().some(r => r.campana === cm && r.lotes)) {
        const c = campanas().find(x => Hc.includes(x)) || Hc[0];
        S.camp[A.n] = c;
        try { renderOrig(); } finally { delete S.camp[A.n]; }
        return;
      }
    }
    renderOrig();
  };
  MP._h = undefined; cargaMapas(); if (typeof T !== "undefined" && T === "map") renderMapa();
});
