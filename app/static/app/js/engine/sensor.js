// Generic demo sensor: voice / taste / smell / sight (webcam motion) / touch

const Sensor = (() => {
  let ctx, an, buf, raw = 0, hold = 0, hold2 = 0, simLv = 0, simEnd = 0;
  let video, c2d, prevFrame = null, motionScore = 0;

  const S = {
    level: 0,
    speaking: false,
    lotusOpen: false,
    online: false,
    thr: 0.12,
    error: "",
    mode: "voice"
  };

  S.sim = (lv, ms) => {
    simLv = lv;
    simEnd = performance.now() + (ms || 2500);
  };

  S.reset = () => {
    simLv = 0; simEnd = 0; hold = 0; hold2 = 0;
    S.level = 0; S.speaking = false; S.lotusOpen = false;
  };

  S.setMode = (mode) => {
    S.mode = mode || "voice";
  };

  S.mic = async () => {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(st).connect(an);
      buf = new Uint8Array(an.fftSize);
      S.online = true;
      S.error = "";
    } catch (e) {
      S.online = false;
      S.error = "Microphone is not available. Use the buttons instead.";
    }
  };

  S.camera = async () => {
    try {
      const st = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false
      });
      video = document.createElement("video");
      video.playsInline = true;
      video.muted = true;
      video.srcObject = st;
      await video.play();

      const w = 160, h = 120;
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      c2d = cv.getContext("2d", { willReadFrequently: true });
      prevFrame = null;
      motionScore = 0;

      S.online = true;
      S.error = "";
    } catch (e) {
      S.online = false;
      S.error = "Camera blocked or unavailable. Use the motion buttons instead.";
      console.warn(e);
    }
  };

  function sampleMotion() {
    if (!video || !c2d || video.readyState < 2) return 0;
    const w = c2d.canvas.width, h = c2d.canvas.height;
    c2d.drawImage(video, 0, 0, w, h);
    const frame = c2d.getImageData(0, 0, w, h).data;
    if (!prevFrame) {
      prevFrame = new Uint8ClampedArray(frame);
      return 0;
    }
    let diff = 0, count = 0;
    for (let i = 0; i < frame.length; i += 16) {
      const d = Math.abs(frame[i] - prevFrame[i]) +
                Math.abs(frame[i + 1] - prevFrame[i + 1]) +
                Math.abs(frame[i + 2] - prevFrame[i + 2]);
      if (d > 45) diff++;
      count++;
    }
    prevFrame.set(frame);
    return Math.min(1, (diff / count) * 4.5);
  }

  S.update = () => {
    const now = performance.now();
    let r = 0;

    if (S.mode === "voice" && an) {
      an.getByteTimeDomainData(buf);
      let s = 0;
      for (const v of buf) {
        const d = (v - 128) / 128;
        s += d * d;
      }
      r = Math.min(1, Math.sqrt(s / buf.length) * 5);
    }

    if (S.mode === "sight" && S.online && video) {
      motionScore = sampleMotion();
      r = Math.max(r, motionScore);
    }

    if (now < simEnd) {
      r = Math.max(r, simLv * (0.6 + 0.4 * Math.abs(Math.sin(now / 110))));
    }

    raw = r;
    S.level += (raw - S.level) * (raw > S.level ? 0.55 : 0.12);

    if (S.mode === "voice") {
      if (S.level > S.thr) hold = now + 400;
      S.speaking = now < hold;
      if (S.speaking) hold2 = now + 3000;
      S.lotusOpen = now < hold2;
    } else if (S.mode === "smell") {
      if (S.level > S.thr) hold = now + 500;
      S.speaking = now < hold;
      if (S.speaking) hold2 = now + 3500;
      S.lotusOpen = now < hold2;
    } else if (S.mode === "sight") {
      if (S.level > S.thr) hold = now + 500;
      S.speaking = now < hold;
      if (S.speaking) hold2 = now + 2500;
      S.lotusOpen = now < hold2;
    } else if (S.mode === "touch") {
      if (S.level > S.thr) hold = now + 400;
      S.speaking = now < hold;            // touch detected
      if (S.speaking) hold2 = now + 3500;
      S.lotusOpen = now < hold2;          // true = flowers spinning
    } else {
      if (S.level > S.thr) hold = now + 600;
      S.speaking = now < hold;
      if (S.speaking) hold2 = now + 4000;
      S.lotusOpen = now < hold2;
    }

    return S;
  };

  return S;
})();

window.Sensor = Sensor;