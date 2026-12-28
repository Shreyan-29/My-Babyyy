/**
 * ============================================================================
 *  LETTER_CONFIG — Edit all letter text, photo & audio timestamp settings here!
 * ============================================================================
 */
const LETTER_CONFIG = {
  // --- Envelope & Prompts ---
  envelopePrompt: "I wrote something for you... ♡",
  envelopeActionText: "Open me ♡",
  sealPrompt: "Click on the seal to read →",

  // --- Stationery Header ---
  dateText: "Written with all my heart",
  greetingPrefix: "Dear",
  recipientName: "Babyyy",

  // Short line glimpsed on the peeking letter in View 2
  peekingPreview: "If I could pause time for a moment, I would stay right here...",

  // --- Letter Body (add, edit, or remove paragraphs as you like) ---
  paragraphs: [
    "If I could pause time for just a quiet little moment, I would keep it right here — in the softness of knowing you are in my life.",
    "You have a gentle way of turning ordinary days into memories worth keeping. The sound of your laugh, the warmth in your words, and the simple comfort of your presence mean more to me than I usually manage to say out loud.",
    "Whenever the world feels loud or hurried, thinking of you feels like stepping under a soft pastel sky — calm, safe, and quietly bright. Thank you for being exactly who you are, for every little kindness, and for every moment we have shared.",
    "I hope this little note makes you smile today, even just for a second, and reminds you how deeply you are cherished and appreciated. I loveeeeeeeeeeeeeeee u soooooooooooooooo muchhhhhhhhhhh babbyyyyyyy. Thank u babyyyy for existing in my life."
  ],

  // --- Keepsake Memory Photo (displayed as a taped Polaroid inside View 3) ---
  memoryPhoto: "memory.jpg.jpeg",                 // Exact image filename beside index.html (set "" to hide)
  memoryCaption: "One of my favorite memories ♡", // Handwritten caption under the Polaroid photo
  memoryAlt: "A favorite memory together",

  // --- Sign-Off ---
  signOff: "Always yours,",
  senderName: "Your Motttuuuu",
  postscript: "P.S. Hit replay anytime you want to open this again. ♡",
  replayLabel: "Replay",

  // --- Reveal Pacing ---
  lineRevealDelayMs: 360, // Milliseconds between each line fading in

  // --- Timestamped Audio Settings ---
  audioSrc: "song.mp3",   // Local audio file path (placed beside index.html)
  audioStartTime: 32,     // Start timestamp in seconds (e.g., 32 = 0:32)
  audioEndTime: 95,       // Optional end timestamp in seconds (e.g., 95 = 1:35), or null to play to the end
  loopSegment: true,      // true = loop back to audioStartTime at audioEndTime; false = stop & fade out
  volume: 0.6,            // Target playback volume (0.0 to 1.0)
  fadeInDuration: 1.8     // Gentle fade-in duration in seconds
};

/* ============================================================================
 *  Application Logic (No need to edit below unless customizing behavior)
 * ============================================================================ */
(() => {
  "use strict";

  // DOM References
  const appStage = document.getElementById("app");
  const envelopeView = document.getElementById("envelopeView");
  const letterView = document.getElementById("letterView");
  const envelopeWrapper = document.getElementById("envelopeWrapper");
  const waxSeal = document.getElementById("waxSeal");
  const replayButton = document.getElementById("replayButton");
  const audioToggle = document.getElementById("audioToggle");
  const bgMusic = document.getElementById("bgMusic");
  const letterScrollArea = document.getElementById("letterScrollArea");
  const memoryFigure = document.getElementById("memoryFigure");
  const memoryPhotoBtn = document.getElementById("memoryPhotoBtn");
  const memoryImg = document.getElementById("memoryImg");
  const memoryCaption = document.getElementById("memoryCaption");
  const photoLightbox = document.getElementById("photoLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");
  const ambientHearts = document.getElementById("ambientHearts");
  const ambientSparkles = document.getElementById("ambientSparkles");
  const particleLayer = document.getElementById("particleLayer");

  // State
  let currentView = "closed"; // 'closed' | 'peeking' | 'reading'
  let revealTimers = [];
  let fadeRafId = null;
  let isMuted = false;
  let audioInitialized = false;
  let audioStarted = false;
  let isHandlingSegmentEnd = false;
  let pendingSeekOnMetadata = false;
  let userHasScrolledLetter = false;

  // --------------------------------------------------------------------------
  // 1. Populate Content from LETTER_CONFIG
  // --------------------------------------------------------------------------
  function populateContent() {
    document.getElementById("envelopePrompt").textContent = LETTER_CONFIG.envelopePrompt;
    document.getElementById("envelopeActionText").textContent = LETTER_CONFIG.envelopeActionText;
    document.getElementById("sealPrompt").textContent = LETTER_CONFIG.sealPrompt;

    const fullGreeting = `${LETTER_CONFIG.greetingPrefix} ${LETTER_CONFIG.recipientName},`.trim();
    document.getElementById("peekGreeting").textContent = fullGreeting;
    document.getElementById("peekTeaser").textContent =
      LETTER_CONFIG.peekingPreview || (LETTER_CONFIG.paragraphs[0] ?? "");

    const dateEl = document.getElementById("letterDate");
    dateEl.textContent = LETTER_CONFIG.dateText || "";
    dateEl.style.display = LETTER_CONFIG.dateText ? "" : "none";

    document.getElementById("letterGreeting").textContent = fullGreeting;

    const bodyEl = document.getElementById("letterBody");
    bodyEl.innerHTML = "";
    LETTER_CONFIG.paragraphs.forEach((text) => {
      const p = document.createElement("p");
      p.className = "letter-paragraph letter-line";
      p.textContent = text;
      bodyEl.appendChild(p);
    });

    document.getElementById("letterSignOff").textContent = LETTER_CONFIG.signOff || "";
    document.getElementById("letterSender").textContent = LETTER_CONFIG.senderName || "";

    const psEl = document.getElementById("letterPostscript");
    psEl.textContent = LETTER_CONFIG.postscript || "";
    psEl.style.display = LETTER_CONFIG.postscript ? "" : "none";

    document.getElementById("replayLabel").textContent = LETTER_CONFIG.replayLabel || "Replay";

    // Keepsake Polaroid photo inside View 3
    if (LETTER_CONFIG.memoryPhoto) {
      memoryFigure.style.display = "";
      memoryImg.src = LETTER_CONFIG.memoryPhoto;
      memoryImg.alt = LETTER_CONFIG.memoryAlt || "Memory photo";
      memoryCaption.textContent = LETTER_CONFIG.memoryCaption || "";
      memoryCaption.style.display = LETTER_CONFIG.memoryCaption ? "" : "none";
      lightboxImg.src = LETTER_CONFIG.memoryPhoto;
      lightboxImg.alt = LETTER_CONFIG.memoryAlt || "Memory photo";
      lightboxCaption.textContent = LETTER_CONFIG.memoryCaption || "";
      lightboxCaption.style.display = LETTER_CONFIG.memoryCaption ? "" : "none";
    } else {
      memoryFigure.style.display = "none";
    }
  }

  // --------------------------------------------------------------------------
  // 2. Ambient Drifting Watercolor Hearts & Soft Sparkles
  // --------------------------------------------------------------------------
  function createAmbientBackground() {
    const heartCount = window.innerWidth < 600 ? 12 : 18;
    const tones = [
      ["#f9cbd6", "#ec9fb2"],
      ["#f7d9e0", "#e6a6b6"],
      ["#fce2e8", "#f0b4c3"],
      ["#f5c1cd", "#de8fa3"]
    ];

    for (let i = 0; i < heartCount; i++) {
      const holder = document.createElement("div");
      holder.className = "watercolor-heart";

      const size = 24 + Math.random() * 54;
      const left = Math.random() * 100;
      const dur = 18 + Math.random() * 20;
      const delay = -Math.random() * dur;
      const driftX = (Math.random() - 0.5) * 90;
      const blur = 0.3 + Math.random() * 1.4;
      const alpha = 0.14 + Math.random() * 0.22;
      const [c1, c2] = tones[i % tones.length];
      const gradId = `wc-heart-${i}`;

      holder.style.width = `${size}px`;
      holder.style.height = `${size}px`;
      holder.style.left = `${left}%`;
      holder.style.setProperty("--dur", `${dur.toFixed(1)}s`);
      holder.style.setProperty("--delay", `${delay.toFixed(1)}s`);
      holder.style.setProperty("--drift-x", `${driftX.toFixed(0)}px`);
      holder.style.setProperty("--blur", `${blur.toFixed(2)}px`);
      holder.style.setProperty("--alpha", alpha.toFixed(2));
      holder.style.setProperty("--rot-start", `${(-16 + Math.random() * 14).toFixed(0)}deg`);
      holder.style.setProperty("--rot-mid", `${(4 + Math.random() * 16).toFixed(0)}deg`);
      holder.style.setProperty("--rot-end", `${(-18 + Math.random() * 20).toFixed(0)}deg`);

      holder.innerHTML = `
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <defs>
            <radialGradient id="${gradId}" cx="38%" cy="32%" r="72%">
              <stop offset="0%" stop-color="${c1}" stop-opacity="0.95" />
              <stop offset="68%" stop-color="${c2}" stop-opacity="0.72" />
              <stop offset="100%" stop-color="${c2}" stop-opacity="0.18" />
            </radialGradient>
          </defs>
          <path
            d="M32 54 C32 54 10 40.5 10 24.5 C10 16.5 16.2 11 23.2 11 C27.6 11 30.6 13.5 32 16.6 C33.4 13.5 36.4 11 40.8 11 C47.8 11 54 16.5 54 24.5 C54 40.5 32 54 32 54 Z"
            fill="url(#${gradId})"
          />
        </svg>
      `;

      ambientHearts.appendChild(holder);
    }

    // Fill the entire sky with cute little floating & twinkling hearts
    const miniCount = window.innerWidth < 600 ? 34 : 58;
    const miniColors = [
      "#f29cb3", "#f6b8c8", "#e57896", "#f8c7d4",
      "#ec8da7", "#f9c5be", "#fff0f3", "#f2cf84",
      "#e88fa8", "#f4adc0"
    ];

    // Stratified jittered grid so hearts cover every corner evenly without clumping
    const cols = window.innerWidth < 600 ? 6 : 10;
    const rows = Math.ceil(miniCount / cols);

    for (let i = 0; i < miniCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cellW = 100 / cols;
      const cellH = 100 / rows;
      const left = col * cellW + 1.5 + Math.random() * Math.max(1, cellW - 3);
      const top = row * cellH + 1.5 + Math.random() * Math.max(1, cellH - 3);

      const mini = document.createElement("div");
      mini.className = "mini-bg-heart";

      const isOutline = i % 4 === 0;
      const size = 10 + Math.random() * 15;
      const color = miniColors[Math.floor(Math.random() * miniColors.length)];
      const alphaLow = 0.22 + Math.random() * 0.2;
      const alphaHigh = Math.min(0.76, alphaLow + 0.26 + Math.random() * 0.14);
      const dur = 5.5 + Math.random() * 6.5;
      const delay = -Math.random() * dur;

      mini.style.left = `${left.toFixed(2)}%`;
      mini.style.top = `${top.toFixed(2)}%`;
      mini.style.width = `${size.toFixed(1)}px`;
      mini.style.height = `${size.toFixed(1)}px`;
      mini.style.setProperty("--mh-dur", `${dur.toFixed(2)}s`);
      mini.style.setProperty("--mh-delay", `${delay.toFixed(2)}s`);
      mini.style.setProperty("--mh-dx", `${((Math.random() - 0.5) * 26).toFixed(1)}px`);
      mini.style.setProperty("--mh-dy", `${(-8 - Math.random() * 14).toFixed(1)}px`);
      mini.style.setProperty("--mh-dy2", `${(-16 - Math.random() * 20).toFixed(1)}px`);
      mini.style.setProperty("--mh-rot-a", `${(-22 + Math.random() * 18).toFixed(0)}deg`);
      mini.style.setProperty("--mh-rot-b", `${(4 + Math.random() * 20).toFixed(0)}deg`);
      mini.style.setProperty("--mh-rot-c", `${(-18 + Math.random() * 20).toFixed(0)}deg`);
      mini.style.setProperty("--mh-alpha-low", alphaLow.toFixed(2));
      mini.style.setProperty("--mh-alpha-high", alphaHigh.toFixed(2));

      if (isOutline) {
        mini.innerHTML = `<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 27 C16 27 4 19.2 4 10.6 C4 6.6 7.2 3.5 11 3.5 C13.3 3.5 15 4.8 16 6.7 C17 4.8 18.7 3.5 21 3.5 C24.8 3.5 28 6.6 28 10.6 C28 19.2 16 27 16 27 Z" fill="none" stroke="${color}" stroke-width="2.1" stroke-linejoin="round" /></svg>`;
      } else {
        mini.innerHTML = `<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 27 C16 27 4 19.2 4 10.6 C4 6.6 7.2 3.5 11 3.5 C13.3 3.5 15 4.8 16 6.7 C17 4.8 18.7 3.5 21 3.5 C24.8 3.5 28 6.6 28 10.6 C28 19.2 16 27 16 27 Z" fill="${color}" /></svg>`;
      }

      ambientHearts.appendChild(mini);
    }

    // Subtle soft stars / sparkles scattered gently across the sky
    const sparkleCount = window.innerWidth < 600 ? 10 : 18;
    const glyphs = ["✦", "✧", "⋆"];
    for (let i = 0; i < sparkleCount; i++) {
      const sp = document.createElement("span");
      sp.className = "sky-sparkle";
      sp.textContent = glyphs[i % glyphs.length];
      sp.style.left = `${4 + Math.random() * 92}%`;
      sp.style.top = `${5 + Math.random() * 88}%`;
      sp.style.fontSize = `${0.65 + Math.random() * 0.7}rem`;
      sp.style.setProperty("--twinkle-dur", `${3.2 + Math.random() * 3.8}s`);
      sp.style.setProperty("--twinkle-delay", `${(-Math.random() * 5).toFixed(2)}s`);
      ambientSparkles.appendChild(sp);
    }
  }

  // --------------------------------------------------------------------------
  // 3. Floating Heart Particle Burst (on Clicks / Transitions)
  // --------------------------------------------------------------------------
  function spawnHeartBurst(originX, originY, count = 14) {
    const colors = ["#e46b87", "#f29ab0", "#b82d46", "#f4c76b", "#f7b2c4"];
    const glyphs = ["♥", "♡", "♥", "♡", "✦"];

    for (let i = 0; i < count; i++) {
      const particle = document.createElement("span");
      particle.className = "burst-heart";
      particle.textContent = glyphs[i % glyphs.length];

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 48 + Math.random() * 96;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 42 - Math.random() * 34;
      const dur = 0.95 + Math.random() * 0.65;
      const size = 13 + Math.random() * 14;
      const rot = (Math.random() - 0.5) * 52;

      particle.style.left = `${originX}px`;
      particle.style.top = `${originY}px`;
      particle.style.fontSize = `${size}px`;
      particle.style.color = colors[i % colors.length];
      particle.style.setProperty("--tx", `${tx.toFixed(1)}px`);
      particle.style.setProperty("--ty", `${ty.toFixed(1)}px`);
      particle.style.setProperty("--p-dur", `${dur.toFixed(2)}s`);
      particle.style.setProperty("--s-end", (0.7 + Math.random() * 0.65).toFixed(2));
      particle.style.setProperty("--r-end", `${rot.toFixed(0)}deg`);

      particle.addEventListener("animationend", () => particle.remove(), { once: true });
      particleLayer.appendChild(particle);
    }
  }

  function getElementCenter(el) {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  // --------------------------------------------------------------------------
  // 4. Timestamped Audio Engine (Fade-in, Start/End Segment, Loop, Mute Toggle)
  // --------------------------------------------------------------------------
  function initAudio() {
    if (audioInitialized || !LETTER_CONFIG.audioSrc) return;
    audioInitialized = true;

    bgMusic.src = LETTER_CONFIG.audioSrc;
    bgMusic.volume = 0;
    bgMusic.muted = isMuted;

    bgMusic.addEventListener("loadedmetadata", () => {
      if (pendingSeekOnMetadata) {
        applyStartTimestamp();
        pendingSeekOnMetadata = false;
      }
    });

    bgMusic.addEventListener("timeupdate", handleAudioTimeUpdate);
    bgMusic.addEventListener("ended", handleAudioEnded);
    bgMusic.addEventListener("play", updateAudioButtonState);
    bgMusic.addEventListener("pause", updateAudioButtonState);
    bgMusic.addEventListener("error", () => {
      updateAudioButtonState();
    });
  }

  function getSafeStartTime() {
    const requested = Number(LETTER_CONFIG.audioStartTime) || 0;
    if (Number.isFinite(bgMusic.duration) && bgMusic.duration > 0) {
      return Math.min(Math.max(0, requested), Math.max(0, bgMusic.duration - 0.5));
    }
    return Math.max(0, requested);
  }

  function applyStartTimestamp() {
    try {
      bgMusic.currentTime = getSafeStartTime();
    } catch (_) {
      pendingSeekOnMetadata = true;
    }
  }

  function cancelVolumeFade() {
    if (fadeRafId !== null) {
      cancelAnimationFrame(fadeRafId);
      fadeRafId = null;
    }
  }

  function fadeVolumeTo(targetVolume, durationSec, onComplete) {
    cancelVolumeFade();
    const clampedTarget = Math.min(1, Math.max(0, targetVolume));
    const startVol = bgMusic.volume;
    const durationMs = Math.max(80, (durationSec || 1) * 1000);
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 2.2);
      bgMusic.volume = Math.min(1, Math.max(0, startVol + (clampedTarget - startVol) * eased));

      if (progress < 1) {
        fadeRafId = requestAnimationFrame(step);
      } else {
        fadeRafId = null;
        if (onComplete) onComplete();
      }
    }

    fadeRafId = requestAnimationFrame(step);
  }

  function startAudioSegment() {
    if (!LETTER_CONFIG.audioSrc) return;
    initAudio();
    isHandlingSegmentEnd = false;

    if (bgMusic.readyState >= 1) {
      applyStartTimestamp();
    } else {
      pendingSeekOnMetadata = true;
    }

    bgMusic.muted = isMuted;
    bgMusic.volume = 0;

    const playPromise = bgMusic.play();
    audioStarted = true;
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          if (pendingSeekOnMetadata && bgMusic.readyState >= 1) {
            applyStartTimestamp();
            pendingSeekOnMetadata = false;
          }
          if (!isMuted) {
            fadeVolumeTo(LETTER_CONFIG.volume ?? 0.6, LETTER_CONFIG.fadeInDuration ?? 1.8);
          }
          updateAudioButtonState();
        })
        .catch(() => {
          updateAudioButtonState();
        });
    }
  }

  function handleAudioTimeUpdate() {
    if (isHandlingSegmentEnd || bgMusic.paused) return;

    const endTime = LETTER_CONFIG.audioEndTime;
    if (endTime !== null && Number.isFinite(Number(endTime)) && bgMusic.currentTime >= Number(endTime)) {
      isHandlingSegmentEnd = true;

      if (LETTER_CONFIG.loopSegment) {
        fadeVolumeTo(0, 0.25, () => {
          applyStartTimestamp();
          isHandlingSegmentEnd = false;
          if (!isMuted && !bgMusic.paused) {
            fadeVolumeTo(LETTER_CONFIG.volume ?? 0.6, 0.85);
          }
        });
      } else {
        fadeVolumeTo(0, 0.8, () => {
          bgMusic.pause();
          isHandlingSegmentEnd = false;
        });
      }
    }
  }

  function handleAudioEnded() {
    if (LETTER_CONFIG.loopSegment && LETTER_CONFIG.audioEndTime === null) {
      applyStartTimestamp();
      bgMusic.play().catch(() => {});
    }
    updateAudioButtonState();
  }

  function stopAndResetAudio() {
    cancelVolumeFade();
    isHandlingSegmentEnd = false;
    if (!bgMusic.paused) {
      fadeVolumeTo(0, 0.55, () => {
        bgMusic.pause();
        if (bgMusic.readyState >= 1) applyStartTimestamp();
        updateAudioButtonState();
      });
    } else if (audioInitialized && bgMusic.readyState >= 1) {
      applyStartTimestamp();
    }
    audioStarted = false;
    updateAudioButtonState();
  }

  function updateAudioButtonState() {
    const isPlaying = !bgMusic.paused && !bgMusic.ended;
    audioToggle.classList.toggle("is-muted", isMuted);
    audioToggle.classList.toggle("is-playing", isPlaying);
    audioToggle.setAttribute("aria-pressed", String(isMuted));
    audioToggle.setAttribute("aria-label", isMuted ? "Unmute background music" : "Mute background music");
  }

  audioToggle.addEventListener("click", () => {
    isMuted = !isMuted;
    bgMusic.muted = isMuted;

    if (!isMuted && audioStarted && bgMusic.paused && currentView !== "closed") {
      bgMusic.play().catch(() => {});
      fadeVolumeTo(LETTER_CONFIG.volume ?? 0.6, 0.8);
    } else if (!isMuted && !bgMusic.paused) {
      fadeVolumeTo(LETTER_CONFIG.volume ?? 0.6, 0.45);
    } else if (isMuted) {
      cancelVolumeFade();
    }

    updateAudioButtonState();
  });

  // --------------------------------------------------------------------------
  // 5. Interactive View Transitions (Closed -> Peeking -> Reading -> Replay)
  // --------------------------------------------------------------------------
  function clearRevealTimers() {
    revealTimers.forEach((id) => clearTimeout(id));
    revealTimers = [];
  }

  function resetLetterLines() {
    clearRevealTimers();
    userHasScrolledLetter = false;
    const lines = letterView.querySelectorAll(".letter-line");
    lines.forEach((line) => line.classList.remove("is-visible"));
    if (letterScrollArea) letterScrollArea.scrollTop = 0;
  }

  function revealLetterLinesSequentially() {
    clearRevealTimers();
    userHasScrolledLetter = false;
    const lines = Array.from(letterView.querySelectorAll(".letter-line"));
    const stepDelay = Math.max(120, Number(LETTER_CONFIG.lineRevealDelayMs) || 360);
    const initialDelay = 380;

    lines.forEach((line, index) => {
      const id = setTimeout(() => {
        line.classList.add("is-visible");
        if (!userHasScrolledLetter && letterScrollArea) {
          const lineBottom = line.offsetTop + line.offsetHeight + 48;
          const visibleBottom = letterScrollArea.scrollTop + letterScrollArea.clientHeight;
          if (lineBottom > visibleBottom) {
            letterScrollArea.scrollTo({
              top: lineBottom - letterScrollArea.clientHeight,
              behavior: "smooth"
            });
          }
        }
      }, initialDelay + index * stepDelay);
      revealTimers.push(id);
    });
  }

  function setView(nextView) {
    currentView = nextView;
    appStage.dataset.view = nextView;

    if (nextView === "closed") {
      envelopeView.classList.add("is-active");
      envelopeView.setAttribute("aria-hidden", "false");
      letterView.classList.remove("is-active");
      letterView.setAttribute("aria-hidden", "true");
      envelopeWrapper.setAttribute("tabindex", "0");
      waxSeal.setAttribute("tabindex", "-1");
      resetLetterLines();
    } else if (nextView === "peeking") {
      envelopeView.classList.add("is-active");
      envelopeView.setAttribute("aria-hidden", "false");
      letterView.classList.remove("is-active");
      letterView.setAttribute("aria-hidden", "true");
      envelopeWrapper.setAttribute("tabindex", "-1");
      waxSeal.setAttribute("tabindex", "0");
      setTimeout(() => {
        if (currentView === "peeking") waxSeal.focus({ preventScroll: true });
      }, 650);
    } else if (nextView === "reading") {
      envelopeView.classList.remove("is-active");
      envelopeView.setAttribute("aria-hidden", "true");
      letterView.classList.add("is-active");
      letterView.setAttribute("aria-hidden", "false");
      envelopeWrapper.setAttribute("tabindex", "-1");
      waxSeal.setAttribute("tabindex", "-1");
      revealLetterLinesSequentially();
    }
  }

  // View 1 -> View 2: Open envelope & start background music
  function handleOpenEnvelope(event) {
    if (currentView !== "closed") return;

    const pt =
      event && typeof event.clientX === "number" && (event.clientX !== 0 || event.clientY !== 0)
        ? { x: event.clientX, y: event.clientY }
        : getElementCenter(waxSeal);

    spawnHeartBurst(pt.x, pt.y, 16);
    startAudioSegment();
    setView("peeking");
  }

  // View 2 -> View 3: Click wax seal to pull out & read full letter
  function handleOpenLetter(event) {
    if (currentView !== "peeking") return;
    if (event) event.stopPropagation();

    const pt = getElementCenter(waxSeal);
    spawnHeartBurst(pt.x, pt.y, 20);
    setView("reading");
  }

  // View 3 -> View 1: Fold & reset cleanly to closed envelope
  function handleReplay() {
    if (currentView !== "reading") return;
    const pt = getElementCenter(replayButton);
    spawnHeartBurst(pt.x, pt.y, 12);
    stopAndResetAudio();
    setView("closed");
    setTimeout(() => {
      if (currentView === "closed") envelopeWrapper.focus({ preventScroll: true });
    }, 760);
  }

  // Event Listeners
  envelopeWrapper.addEventListener("click", handleOpenEnvelope);
  envelopeWrapper.addEventListener("keydown", (e) => {
    if (currentView === "closed" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      handleOpenEnvelope(e);
    }
  });

  waxSeal.addEventListener("click", handleOpenLetter);
  waxSeal.addEventListener("keydown", (e) => {
    if (currentView === "peeking" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      handleOpenLetter(e);
    }
  });

  replayButton.addEventListener("click", handleReplay);

  // Stop gentle auto-scroll if the reader scrolls manually
  ["wheel", "touchmove"].forEach((evt) => {
    letterScrollArea.addEventListener(evt, () => {
      userHasScrolledLetter = true;
    }, { passive: true });
  });

  // Subtle photo lightbox open/close handlers
  function openLightbox() {
    if (!LETTER_CONFIG.memoryPhoto) return;
    const pt = getElementCenter(memoryPhotoBtn);
    spawnHeartBurst(pt.x, pt.y, 12);
    photoLightbox.classList.add("is-open");
    photoLightbox.setAttribute("aria-hidden", "false");
    lightboxClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    photoLightbox.classList.remove("is-open");
    photoLightbox.setAttribute("aria-hidden", "true");
    if (currentView === "reading") memoryPhotoBtn.focus({ preventScroll: true });
  }

  memoryPhotoBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openLightbox();
  });

  lightboxClose.addEventListener("click", closeLightbox);
  photoLightbox.addEventListener("click", (e) => {
    if (e.target === photoLightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && photoLightbox.classList.contains("is-open")) {
      closeLightbox();
    }
  });

  // Delicate subtle heart spark on soft taps inside the stationery card background
  document.getElementById("letterCard").addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    spawnHeartBurst(e.clientX, e.clientY, 5);
  });

  // Boot
  populateContent();
  createAmbientBackground();
  initAudio();
  updateAudioButtonState();
})();
