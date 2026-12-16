// experience.js - boots correct 3D world + controls + Follow the signal

(function () {
  function boot() {
    if (typeof THREE === "undefined") {
      console.warn("THREE not ready yet, retrying...");
      setTimeout(boot, 50);
      return;
    }
    const dataEl = document.getElementById("project-data");
    if (!dataEl) {
      console.error("experience.js: #project-data missing");
      return;
    }
    let D = {};
    try {
      D = JSON.parse(dataEl.textContent);
    } catch (e) {
      console.error("experience.js: bad project-data JSON", e);
    }
    const $ = function (id) { return document.getElementById(id); };
    const worldKey = D.world || "voice";
    console.log("experience.js: world =", worldKey);

    // Sensor safety
    if (typeof window.Sensor === "undefined") {
      console.warn("Sensor missing – using stub");
      window.Sensor = {
        thr: 0.12, online: false, error: "Sensor.js not loaded",
        setMode: function () {},
        sim: function () {},
        mic: async function () {},
        camera: async function () {},
        reset: function () {},
        update: function () { return { level: 0, speaking: false, lotusOpen: false }; }
      };
    }
    const Sensor = window.Sensor;
    Sensor.thr = D.threshold || 0.12;
    try { Sensor.setMode(["taste","smell","sight","touch"].includes(worldKey) ? worldKey : "voice"); } catch (e) {}
    if ($("tm")) $("tm").style.left = (Sensor.thr * 100) + "%";

    const canvas = $("cv");
    if (!canvas) {
      console.error("experience.js: #cv canvas missing");
      return;
    }

    // Create world (each page only loads the world file it needs)
    const factories = {
      voice: window.createVoiceWorld,
      taste: window.createTasteWorld,
      smell: window.createSmellWorld,
      sight: window.createSightWorld,
      touch: window.createTouchWorld
    };
    // A known project type must never silently show a different world, so no fallback for those.
    const known = ["voice", "taste", "smell", "sight", "touch"];
    const make = known.includes(worldKey) ? factories[worldKey] : factories.voice;
    if (typeof make !== "function") {
      console.error("No world factory found for '" + worldKey + "'. Check the script tags in project_detail.html.");
      if ($("note")) $("note").textContent = "Error: the 3D file for '" + worldKey + "' did not load. Check that project_detail.html loads its world .js file BEFORE experience.js.";
      return;
    }
    const world = make(canvas);

    // Voice buttons
    document.querySelectorAll("[data-lv]").forEach(function (b) {
      b.onclick = function () {
        try { Sensor.sim(+b.dataset.lv, 2500); } catch (e) {}
        if ($("note")) $("note").textContent = b.dataset.note || "";
      };
    });

    // Taste buttons
    document.querySelectorAll("[data-ph]").forEach(function (b) {
      b.onclick = function () {
        const ph = +b.dataset.ph;
        if (b.hasAttribute("data-reset")) {
          try { Sensor.reset(); } catch (e) {}
          if ($("note")) $("note").textContent = b.dataset.note || "";
          return;
        }
        let strength = 0.08;
        if (ph < 3.5) strength = 0.85;
        else if (ph < 6.5) strength = 0.7;
        try { Sensor.sim(strength, 3500); } catch (e) {}
        if ($("note")) $("note").textContent = b.dataset.note || "";
      };
    });

    // Smell buttons
    document.querySelectorAll("[data-gas]").forEach(function (b) {
      b.onclick = function () {
        if (b.hasAttribute("data-reset")) {
          try { Sensor.reset(); } catch (e) {}
        } else {
          try { Sensor.sim(+b.dataset.gas, 4000); } catch (e) {}
        }
        if ($("note")) $("note").textContent = b.dataset.note || "";
      };
    });

    // Sight motion buttons
    document.querySelectorAll("[data-motion]").forEach(function (b) {
      b.onclick = function () {
        if (b.hasAttribute("data-reset")) {
          try { Sensor.reset(); } catch (e) {}
        } else {
          try { Sensor.sim(+b.dataset.motion, 3000); } catch (e) {}
        }
        if ($("note")) $("note").textContent = b.dataset.note || "";
      };
    });

    // Touch buttons (touch-me-not)
    document.querySelectorAll("[data-touch]").forEach(function (b) {
      b.onclick = function () {
        try { if (window.__touchFlower) window.__touchFlower(b.dataset.touch); } catch (e) {}
        try { Sensor.sim(0.85, 2200); } catch (e) {}
        if ($("note")) $("note").textContent = b.dataset.note || "";
      };
    });

    // Camera (Medusa / sight)
    const camBtn = $("b-cam");
    if (camBtn) {
      camBtn.onclick = async function () {
        try { await Sensor.camera(); } catch (e) { console.warn(e); }
        if ($("note")) {
          $("note").textContent = Sensor.online
            ? "Camera on. Move in front of the laptop — the snakes react to motion."
            : (Sensor.error || "Camera not available");
        }
      };
    }

    // Mic
    const micBtn = $("b-mic");
    if (micBtn) {
      micBtn.onclick = async function () {
        try { await Sensor.mic(); } catch (e) {}
        if ($("note")) {
          $("note").textContent = Sensor.online
            ? "Microphone on. Speak near your phone and watch the lotus."
            : (Sensor.error || "Mic not available");
        }
      };
    }

    // Follow the signal
    const ST = window.WORLD_STAGES || [];
    const box = $("stages");
    const det = $("sdetail");
    let timer = null;

    if (box) {
      if (!ST.length) {
        box.innerHTML = "<p style='color:#a1a1aa;padding:8px'>No stages loaded (WORLD_STAGES missing)</p>";
      } else {
        box.innerHTML = ST.map(function (s, i) {
          return '<button class="stg" data-i="' + i + '"><span class="ic">' + s.icon + '</span>' + s.name + '</button>';
        }).join("");
      }

      function pick(i) {
        if (!ST[i]) return;
        Array.prototype.forEach.call(box.children, function (b, j) {
          b.classList.toggle("on", j === i);
        });
        if (det) det.innerHTML = "<h3>" + (i + 1) + ". " + ST[i].name + "</h3><p>" + ST[i].text + "</p>";
      }

      box.onclick = function (e) {
        const b = e.target.closest("button");
        if (b) {
          clearInterval(timer);
          pick(+b.dataset.i);
        }
      };

      const playBtn = $("play");
      if (playBtn) {
        playBtn.onclick = function () {
          clearInterval(timer);
          let i = 0;
          pick(0);
          timer = setInterval(function () {
            i++;
            if (i >= ST.length) {
              clearInterval(timer);
              return;
            }
            pick(i);
            if (i === 3 || i === 4) {
              try { Sensor.sim(0.65, 2800); } catch (e) {}
            }
          }, 1600);
        };
      }

      if (ST.length) pick(0);
    }

    // Render loop
    let last = performance.now();
    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      let s = { level: 0, speaking: false, lotusOpen: false };
      try { s = Sensor.update() || s; } catch (e) {}

      try {
        world.update(s, now / 1000, dt);
      } catch (e) {
        console.error("world.update error", e);
      }

      if ($("mt")) $("mt").style.width = Math.round((s.level || 0) * 100) + "%";

      if (worldKey === "touch") {
        if ($("st")) {
          $("st").textContent = s.speaking ? "● TOUCH DETECTED" : "● NO TOUCH";
          $("st").classList.toggle("on", !!s.speaking);
        }
        if ($("lt")) {
          $("lt").textContent = "🌸 FLOWERS: " + (s.lotusOpen ? "SPINNING" : "STILL");
          $("lt").classList.toggle("on", !!s.lotusOpen);
        }
      } else if (worldKey === "sight") {
        if ($("st")) {
          $("st").textContent = s.speaking ? "● MOTION DETECTED" : "● STILL";
          $("st").classList.toggle("on", !!s.speaking);
        }
        if ($("lt")) {
          $("lt").textContent = "🐍 SNAKES: " + (s.lotusOpen ? "ACTIVE" : "CALM");
          $("lt").classList.toggle("on", !!s.lotusOpen);
        }
      } else if (worldKey === "taste") {
        if ($("st")) {
          $("st").textContent = s.speaking ? "● TASTE DETECTED" : "● NO TASTE";
          $("st").classList.toggle("on", !!s.speaking);
        }
        if ($("lt")) {
          $("lt").textContent = "🪴 PITCHER: " + (s.lotusOpen ? "CLOSED" : "OPEN");
          $("lt").classList.toggle("on", !!s.lotusOpen);
        }
      } else if (worldKey === "smell") {
        if ($("st")) {
          $("st").textContent = s.speaking ? "● GAS DETECTED" : "● CLEAN AIR";
          $("st").classList.toggle("on", !!s.speaking);
        }
        if ($("lt")) {
          $("lt").textContent = "🦋 BUTTERFLY: " + (s.lotusOpen ? "FLAPPING" : "RESTING");
          $("lt").classList.toggle("on", !!s.lotusOpen);
        }
      } else {
        if ($("st")) {
          $("st").textContent = s.speaking ? "● SPEECH HEARD" : "● QUIET";
          $("st").classList.toggle("on", !!s.speaking);
        }
        if ($("lt")) {
          $("lt").textContent = "🪷 LOTUS: " + (s.lotusOpen ? "OPEN" : "CLOSED");
          $("lt").classList.toggle("on", !!s.lotusOpen);
        }
      }
    }
    requestAnimationFrame(loop);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();