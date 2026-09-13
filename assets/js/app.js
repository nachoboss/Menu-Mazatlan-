(function () {
  "use strict";

  var APP = window.MAZATLAN;
  if (!APP) return;

  var CART_KEY = "mazatlan-pedido-v1";
  var MODE_KEY = "mazatlan-modo";
  var ITEMS = APP.items;
  var BARRA = APP.barra;
  var WA = APP.wa;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var bar = $("#order");
  var cnt = $("#o-n");
  var tot = $("#o-t");
  var sheet = $("#sheet");
  var sheetList = $("#sheet-list");
  var modeBtn = $("#mode");
  var inp = $("#q");
  var chips = $$(".chip[data-c]");
  var secs = $$(".sec");
  var cart = [];
  var cat = "";
  var feria = false;

  function readMode() {
    var params = new URLSearchParams(location.search);
    var path = (location.pathname || "").replace(/\/+$/, "");
    if (params.get("modo") === "feria" || params.get("modo") === "expo" || /\/feria$/i.test(path)) {
      return true;
    }
    if (params.get("modo") === "local") return false;
    try {
      return localStorage.getItem(MODE_KEY) === "feria";
    } catch (e) {
      return false;
    }
  }

  function persistMode(on) {
    try { localStorage.setItem(MODE_KEY, on ? "feria" : "local"); } catch (e) {}
    var url = new URL(location.href);
    if (on) url.searchParams.set("modo", "feria");
    else url.searchParams.delete("modo");
    history.replaceState(null, "", url);
  }

  function setMode(on) {
    feria = !!on;
    document.body.classList.toggle("modo-feria", feria);
    document.documentElement.classList.toggle("modo-feria", feria);
    document.documentElement.dataset.mode = feria ? "feria" : "local";
    if (modeBtn) {
      modeBtn.setAttribute("aria-pressed", feria ? "true" : "false");
      modeBtn.setAttribute("aria-label", feria ? "Volver a la carta del local" : "Activar modo feria");
      modeBtn.textContent = feria ? "Local" : "Feria";
    }
    var hdS = $("#hd-s");
    if (hdS) hdS.textContent = feria ? "Stand feria" : "Mexican Food";
    syncHeader();
    document.title = feria
      ? "Mazatlán · Stand feria / Expocruz · Pedido rápido"
      : "Mazatlán Mexican Food · Carta y pedidos · Santa Cruz de la Sierra";
    apply();
    renderSheet();
  }

  function syncHeader() {
    var hd = document.querySelector(".site-header");
    if (hd) {
      document.documentElement.style.setProperty("--header-h", hd.offsetHeight + "px");
    }
  }

  function loadCart() {
    try {
      var raw = sessionStorage.getItem(CART_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      cart = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      cart = [];
    }
  }

  function saveCart() {
    try { sessionStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function totals() {
    var q = cart.reduce(function (a, b) { return a + b.q; }, 0);
    var s = cart.reduce(function (a, b) { return a + b.q * b.p; }, 0);
    return { q: q, s: s };
  }

  function flash(el) {
    if (!el) return;
    el.classList.add("done");
    setTimeout(function () { el.classList.remove("done"); }, 700);
  }

  function render() {
    var t = totals();
    if (!cart.length) {
      bar.classList.remove("on");
      document.body.style.removeProperty("--barra");
    } else {
      cnt.textContent = t.q + (t.q === 1 ? " producto" : " productos");
      tot.innerHTML = t.s + " <small>Bs</small>";
      bar.classList.add("on");
    }
    saveCart();
    if (sheet && sheet.classList.contains("on")) renderSheet();
  }

  function push(name, price) {
    var f = cart.find(function (x) { return x.n === name; });
    if (f) f.q += 1;
    else cart.push({ n: name, p: price, q: 1 });
    render();
  }

  function setQty(index, next) {
    if (!cart[index]) return;
    if (next <= 0) cart.splice(index, 1);
    else cart[index].q = next;
    render();
  }

  function clearCart() {
    cart.length = 0;
    render();
    closeSheet();
  }

  function waHref() {
    var t = totals();
    var lines = feria
      ? ["Hola Mazatlán! Pedido stand Feria / Expocruz:", ""]
      : ["Hola Mazatlan! Quiero hacer este pedido:", ""];
    cart.forEach(function (i) {
      lines.push(i.q + " x " + i.n + " - " + (i.q * i.p) + " Bs");
    });
    lines.push("", "TOTAL: " + t.s + " Bs", "");
    if (feria) {
      lines.push("Mi nombre es: ");
      lines.push("Stand / mesa: ");
    } else {
      lines.push("Mi nombre es: ");
      lines.push("Direccion / retiro en local: ");
    }
    return "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  function sendWhatsApp() {
    if (!cart.length) return;
    window.open(waHref(), "_blank", "noopener");
  }

  function openSheet() {
    if (!sheet) return;
    renderSheet();
    sheet.classList.add("on");
    sheet.setAttribute("aria-hidden", "false");
    var closeBtn = $("#sheet-x");
    if (closeBtn) closeBtn.focus();
  }

  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove("on");
    sheet.setAttribute("aria-hidden", "true");
  }

  function renderSheet() {
    if (!sheetList) return;
    if (!cart.length) {
      sheetList.innerHTML = '<li class="sheet-empty">Todavía no hay productos. Tocá Agregar en la carta.</li>';
      return;
    }
    sheetList.innerHTML = cart.map(function (item, i) {
      return (
        '<li class="sheet-row">' +
          "<div><strong>" + escapeHtml(item.n) + "</strong>" +
          '<div class="sub">' + (item.q * item.p) + " Bs</div></div>" +
          '<div class="qty">' +
            '<button type="button" data-qty="' + i + '" data-d="-1" aria-label="Quitar">−</button>' +
            "<b>" + item.q + "</b>" +
            '<button type="button" data-qty="' + i + '" data-d="1" aria-label="Sumar">+</button>' +
          "</div>" +
        "</li>"
      );
    }).join("");
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function apply() {
    var q = inp ? inp.value.trim().toLowerCase() : "";
    secs.forEach(function (s) {
      var okCat = !cat || s.dataset.cat === cat;
      var vis = 0;
      $$(".card", s).forEach(function (c) {
        var ok = okCat && (!q || (c.dataset.name || "").indexOf(q) !== -1);
        c.classList.toggle("hidden", !ok);
        if (ok) vis += 1;
      });
      var isBar = s.id === "c-bebidas";
      s.classList.toggle("hidden", !okCat || (q && !vis && !(isBar && !q)));
    });
    var barra = $("#barra");
    if (barra) barra.classList.toggle("hidden", (!!cat && cat !== "bebidas") || !!q);
    var none = secs.every(function (s) { return s.classList.contains("hidden"); });
    var empty = $("#empty");
    if (empty) empty.classList.toggle("hidden", !none);
  }

  document.addEventListener("click", function (ev) {
    var qtyBtn = ev.target.closest("[data-qty]");
    if (qtyBtn) {
      var idx = +qtyBtn.getAttribute("data-qty");
      var d = +qtyBtn.getAttribute("data-d");
      setQty(idx, (cart[idx] ? cart[idx].q : 0) + d);
      return;
    }
    var add = ev.target.closest(".add, .opt");
    if (add) {
      var d = ITEMS[+add.dataset.i];
      if (!d) return;
      var o = d.o[+add.dataset.o];
      if (!o) return;
      push(d.n + (o.l ? " (" + o.l + ")" : ""), o.p);
      flash(add);
      return;
    }
    var b = ev.target.closest(".bl");
    if (b) {
      var x = BARRA[+b.dataset.b];
      if (!x) return;
      push(x.n, x.p);
      flash(b);
    }
  });

  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var same = c.classList.contains("on");
      chips.forEach(function (x) { x.classList.remove("on"); });
      if (!same) {
        c.classList.add("on");
        cat = c.dataset.c;
      } else {
        cat = "";
      }
      apply();
      if (!same) {
        var t = $("#c-" + cat);
        if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 150, behavior: "smooth" });
      }
    });
  });

  if (inp) inp.addEventListener("input", apply);
  var clr = $("#clr");
  if (clr) {
    clr.addEventListener("click", function () {
      if (inp) inp.value = "";
      chips.forEach(function (x) { x.classList.remove("on"); });
      cat = "";
      apply();
    });
  }

  var ox = $("#o-x");
  if (ox) ox.addEventListener("click", clearCart);
  var os = $("#o-s");
  if (os) os.addEventListener("click", sendWhatsApp);
  var oc = $("#o-c");
  if (oc) oc.addEventListener("click", openSheet);
  var sheetX = $("#sheet-x");
  if (sheetX) sheetX.addEventListener("click", closeSheet);
  var sheetBg = $("#sheet-bg");
  if (sheetBg) sheetBg.addEventListener("click", closeSheet);
  var sheetSend = $("#sheet-send");
  if (sheetSend) sheetSend.addEventListener("click", sendWhatsApp);
  var sheetClear = $("#sheet-clear");
  if (sheetClear) sheetClear.addEventListener("click", clearCart);

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeSheet();
  });

  if (modeBtn) {
    modeBtn.addEventListener("click", function () {
      var next = !feria;
      persistMode(next);
      setMode(next);
    });
  }

  loadCart();
  setMode(readMode());
  render();
  syncHeader();
  window.addEventListener("resize", syncHeader);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }
})();
