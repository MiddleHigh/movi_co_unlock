// ==UserScript==
// @name         Mitrastar Unlocker
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Desbloquea el menú avanzado (NAT/Puertos, Routing, Firewall, VPN, etc.) en el router Mitrastar GPT-2741GNAC de Movistar. Reinyecta automáticamente cuando el router reconstruye el menú por AJAX.
// @author       -
// @match        https://192.168.1.1:8000/*
// @match        https://192.168.1.1/*
// @match        http://192.168.1.1:8000/*
// @match        http://192.168.1.1/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=192.168.1.1
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const host = window.location.hostname;
  const path = window.location.pathname;

  function showToast(msg) {
    const t = document.createElement("div");
    t.innerText = msg;
    t.style.cssText =
      "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);" +
      "background-color:#313033;color:#F4EFF4;padding:14px 24px;border-radius:8px;" +
      "font-family:system-ui,Arial,sans-serif;font-size:14px;z-index:99999;" +
      "box-shadow:0px 4px 8px 3px rgba(0,0,0,0.15);transition:opacity 0.3s;";
    document.body.appendChild(t);
    setTimeout(() => {
      t.style.opacity = "0";
      setTimeout(() => t.remove(), 300);
    }, 4000);
  }

  // Solo actuar si estamos en la IP del router
  if (host !== "192.168.1.1") {
    return;
  }

  if (path.includes("indexmain.cgi")) {
    const r = [
      { p: "network/broadband", n: "WAN (Broadband)" },
      { p: "network/wireless", n: "WiFi 2.4G" },
      { p: "network/wireless5G", n: "WiFi Plus" },
      { p: "network/homeNetworking", n: "LAN" },
      { p: "network/routing", n: "Routing" },
      { p: "network/qos", n: "QoS" },
      { p: "network/nat", n: "NAT / Puertos" },
      { p: "security/filter", n: "Filtro MAC/IP/URL" },
      { p: "security/firewall", n: "Firewall" },
      { p: "security/parentalcontrol", n: "Control Parental" },
      { p: "security/certificates", n: "Certificados" },
      { p: "security/ipsecVPN", n: "VPN IPsec" },
      { p: "voip/sip", n: "SIP (VoIP)" },
      { p: "voip/phone", n: "Config. Teléfono" },
      { p: "voip/callrule", n: "Reglas de Llamada" },
      { p: "systemMonitoring/log", n: "Logs del Sistema" },
      { p: "systemMonitoring/trafficStatus", n: "Estado Tráfico" },
      { p: "systemMonitoring/hpna", n: "HPNA" },
      { p: "maintenance/logSetting", n: "Log Setting" },
      { p: "maintenance/remotemgmt", n: "Gestión Remota" },
      { p: "maintenance/disagnostic", n: "Diagnóstico" },
      { p: "maintenance/system", n: "Sistema" },
      { p: "maintenance/GPONPassword", n: "Clave GPON" },
      { p: "maintenance/userAccount", n: "Cuentas Usuario" },
      { p: "maintenance/backupRestore", n: "Backup / Reset" },
      { p: "maintenance/firewareUpgrade", n: "Actualizar Firmware" },
    ];

    let lastToastAt = 0;
    let injectedCount = 0;

    function attachHover(li, a) {
      li.onmouseover = function () {
        this.style.backgroundColor = "rgb(104,159,184)";
        a.style.color = "#fff";
      };
      li.onmouseout = function () {
        if (!this.classList.contains("selected")) {
          this.style.backgroundColor = "rgb(0,0,0)";
          a.style.color = "rgb(239,238,238)";
        } else {
          this.style.backgroundColor = "rgb(104,159,184)";
          a.style.color = "#fff";
        }
      };
    }

    function injectMenu() {
      const b = document.querySelector(".subItem");
      if (!b) return false; // menú base aún no cargado, se reintentará

      let addedThisPass = 0;

      r.forEach((x) => {
        const id = x.p.replace("/", "-");
        if (document.getElementById(id)) return; // ya existe, no duplicar

        let cat = x.p.split("/")[0];
        if (cat === "systemMonitoring") cat = "maintenance";

        let ul =
          document.querySelector(`ul[targetid="${cat}"]`) ||
          document.querySelector(`ul[targetid="maintenance"]`);
        if (!ul) return;

        const l = document.createElement("li");
        l.id = id;
        l.className = "subItem";
        l.style.cssText = "background-color:rgb(0,0,0);cursor:pointer;";

        const s = document.createElement("span");
        s.className = "arrow";
        s.innerHTML = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";

        const a = document.createElement("a");
        a.innerText = x.n;
        a.style.cssText = "color:rgb(239,238,238);font-size:12px;font-weight:400;";

        l.appendChild(s);
        l.appendChild(a);

        l.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          const o = b.id;
          b.id = id;
          b.click();
          b.id = o;

          document.querySelectorAll(".subItem").forEach((i) => {
            i.classList.remove("selected");
            i.style.backgroundColor = "rgb(0,0,0)";
            let ca = i.querySelector("a");
            if (ca) {
              ca.style.fontWeight = "400";
              ca.style.color = "rgb(239,238,238)";
            }
          });

          this.classList.add("selected");
          a.style.fontWeight = "700";
          a.style.color = "#fff";
          this.style.backgroundColor = "rgb(104,159,184)";
        };

        attachHover(l, a);

        const bot = ul.querySelector(".submenuBottom");
        if (bot) ul.insertBefore(l, bot);
        else ul.appendChild(l);

        ul.style.maxHeight = "450px";
        ul.style.overflowY = "auto";

        addedThisPass++;
      });

      if (addedThisPass > 0) {
        injectedCount += addedThisPass;
        const now = Date.now();
        // Evita saturar de toasts si el observer dispara varias veces seguidas
        if (now - lastToastAt > 1500) {
          showToast(`Menú avanzado inyectado (${injectedCount} ítems)`);
          lastToastAt = now;
        }
      }
      return true;
    }

    // Primer intento inmediato, y reintentos cortos por si el menú base
    // (naviView_partialLoad.cgi) todavía no ha terminado de cargar por AJAX.
    let attempts = 0;
    const bootTimer = setInterval(() => {
      attempts++;
      const ok = injectMenu();
      if (ok || attempts > 20) clearInterval(bootTimer); // ~10s máx de reintentos iniciales
    }, 500);

    // El router reconstruye el menú lateral por AJAX (naviView_partialLoad.cgi)
    // cada vez que cambias de sección, lo que borra nuestros <li> inyectados.
    // Observamos el contenedor del menú y reinyectamos cuando eso ocurra.
    const navContainer =
      document.querySelector("#naviView") ||
      document.querySelector(".naviView") ||
      document.body;

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(injectMenu, 150);
    });

    observer.observe(navContainer, { childList: true, subtree: true });

    // Respaldo adicional: reintento periódico por si el MutationObserver
    // no detecta el cambio (p.ej. si el nodo se reemplaza fuera del contenedor observado).
    setInterval(injectMenu, 3000);
  } else if (path.includes("logIn_mhs.cgi")) {
    showToast("Inicia sesión y entra a indexmain.cgi. El menú se inyectará automáticamente.");
  }
})();
