/* Co-Data: interactions.
   
*/
(() => {
  "use strict";


  /* 1. HELPERS ---------------------------------------------------------- */

  const $ = (id) => document.getElementById(id);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const clock12 = (date) =>
    date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

  const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

  /* A two-column row: muted label on the left, bold value on the right. */
  const rows = (list) =>
    list
      .map(([label, value]) => `<div class="meter"><span>${label}</span><span>${value}</span></div>`)
      .join("");

  /* A small seeded random number generator, so the same inputs give the same wheel. */
  function seededRandom(seed) {
    let s = seed | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }


  /* 2. STATE ------------------------------------------------------------ */

  const state = {
    visits: 1,
    startedAt: performance.now(), // when the visitor reached the start screen
    clockTimer: null,
    last: null,                   // the most recent reading
    profile: { name: "", wake: "07:30", first: "your messages", hours: 5 },
  };

  /* The page's own visit counter: the one thing it genuinely remembers. */
  try {
    const stored = parseInt(localStorage.getItem("codata_visits"), 10) || 0;
    state.visits = stored + 1;
    localStorage.setItem("codata_visits", String(state.visits));
  } catch (error) {
    /* Storage can be blocked (private mode). The page still works. */
  }

  $("date").textContent = new Date().toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const wakeLabel = () => {
    const [hours, minutes] = state.profile.wake.split(":").map(Number);
    return clock12(new Date(2000, 0, 1, hours, minutes));
  };


  /* 3. WRITING ----------------------------------------------------------
     All the words live here, so you can edit them without touching logic.
     `c` is the context for one reading (time, counts, answers, and so on). */

  const writing = {
    headlines: {
      quick: ["Today, you will buy before you think.", "Today, you act first and explain later."],
      medium: ["Today, you will almost buy something.", "Today, you will want what you already looked at."],
      slow: ["Today, you will compare everything and choose nothing.", "Today, you will read the reviews twice."],
    },

    topics: [
      "sleep",
      "focus",
      "why you can’t concentrate",
      "what to do with your twenties",
      "a stranger’s breakup",
    ],

    cart: (c) => [
      `The thing you looked at twice this week will find you again by ${c.later}.`,
      "You will leave something in your cart as a test. It will still be there.",
      "Something like the last thing you bought is about to appear in your feed. You will call it a coincidence.",
      "A bag, a pair of shoes or a candle. Which one is still undecided. You will think it was your idea.",
      `You will close a tab you meant to buy from. It will be back in your ads for ${c.days} days.`,
    ],

    reading: (c) => [
      `You will open ${c.articles} articles and finish one. It will be the one you didn’t plan to read.`,
      `You will read about ${c.topic} at an hour that proves why.`,
      `An article about ${c.topic} will find you before you go looking.`,
      `Your first tap each morning is ${c.first}, around ${c.wake}. That is on record.`,
    ],

    expects: [
      "You will open the same tab three times and close it twice.",
      "You will say you’re only checking one thing.",
      "You will scroll past the one thing you came for.",
    ],

    suggests: (c) => [
      "A glass of water, then a walk. The walk is unlikely.",
      "Text them back. You know who.",
      "An early night. Suggested every night.",
      `You wake at ${c.wake}. Tomorrow, your feed will be ready before you are.`,
      "The thing you were about to do anyway. This is called prediction.",
    ],

    /* Ask the algorithm: the first matching rule wins. */
    askRules: (c) => [
      [/text|message|reply|call|ghost/, [
        `Yes. You opened this at ${c.time}. You already know what you will do.`,
        `Not yet. You have visited ${c.visits} times and still haven’t decided.`,
      ]],
      [/buy|order|cart|shop|purchase|spend/, [
        `Wait until morning. At ${c.time} you are a worse shopper than you think.`,
        "Yes, but the question will be remembered.",
      ]],
      [/sleep|tired|bed|rest/, [
        `It is ${c.time}. Bed is suggested. Bed is suggested every night.`,
        `You said ${c.hours} hours of screen a day. Sleep is not a priority.`,
      ]],
      [/love|crush|date|relationship|\bex\b/, [
        `Hard to say. You waited ${c.secs} seconds before your first tap, and that is usually a no.`,
        "The tabs you keep closing say wait.",
      ]],
      [/job|work|exam|study|school|class/, [
        "Start small. Starting big has not worked before.",
        `Yes. At ${c.time}, you will do it tomorrow.`,
      ]],
    ],

    askFallback: [
      "You took a while to ask. The moment has passed.",
      "Probably. Worse questions have been asked at this hour.",
      "The answer is in the tabs you left open.",
    ],

    beliefReplies: {
      a: "You trusted a reading built from a few taps and the time of day. Nothing was looked up.",
      b: "That is how it works. A little trust is enough for a feed to start steering.",
      c: "And yet you kept reading. Doubt does not stop a feed from collecting what you do.",
    },
  };

  const NOTE_DEFAULT = "same for everyone. the more you visit, the surer it gets.";
  const NOTE_ADDED = "Added. Of course you did.";


  /* 4. PIXEL WHEEL ------------------------------------------------------
     A 15 x 15 grid of squares clipped to a circle. When `lit` is true the
     squares fade in from the centre outward (the CSS handles the fade). */

  function drawWheel(id, seed, lit) {
    const svg = $(id);
    const random = seededRandom(seed);
    let squares = "";

    svg.setAttribute("class", lit ? "w" : "w unlit");

    for (let col = 0; col < 15; col++) {
      for (let row = 0; row < 15; row++) {
        const distance = Math.hypot(col - 7, row - 7);
        if (distance > 7.4) continue;

        const opacity = lit ? 0.18 + random() * 0.82 : 0.06 + random() * 0.1;
        squares += `<rect x="${col * 20}" y="${row * 20}" width="17" height="17"
          data-d="${distance.toFixed(2)}" data-o="${opacity.toFixed(2)}"
          opacity="${lit ? 0 : opacity}"/>`;
      }
    }
    svg.innerHTML = squares;

    if (lit) {
      /* Two frames, so the browser paints opacity 0 before the fade starts. */
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          svg.querySelectorAll("rect").forEach((square) => {
            square.style.transitionDelay = `${square.dataset.d * 70}ms`;
            square.setAttribute("opacity", square.dataset.o);
          });
        })
      );
    }
  }

  drawWheel("wheel", 7, false);
  drawWheel("wheel2", 7, false);


  /* 5. SCREENS ---------------------------------------------------------- */

  function show(tab) {
    $$(".view").forEach((view) => (view.hidden = true));
    $(`v-${tab}`).hidden = false;

    $$(".tab").forEach((button) => {
      if (button.dataset.t === tab) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });

    document.querySelector(".screen").scrollTo(0, 0);

    if (tab === "chart") renderChart();
    if (tab === "you") renderYou();
  }

  function renderChart() {
    const last = state.last;

    if (!last) {
      $("cev").innerHTML = rows([["Status", "Empty. Take a reading first."]]);
      $("cmeters").innerHTML = "";
      return;
    }

    drawWheel("wheel2", last.seed, true);
    $("cev").innerHTML = rows([
      ["Arrived", last.time],
      ["Hesitated", plural(last.secs, "second")],
      ["Device", last.phone ? "Phone" : "Computer"],
      ["Visit", `No. ${last.visits}`],
      ["Filed under", last.filed],
    ]);
    $("cmeters").innerHTML = rows([
      ["Urge to buy", last.buy],
      ["Scroll risk", last.scroll],
      ["Alignment with your feed", `${last.align}%`],
    ]);
  }

  function renderYou() {
    const { name, first, hours } = state.profile;

    $("yev").innerHTML = rows([
      ["Name", name || "Not given"],
      ["Wakes at", wakeLabel()],
      ["Opens first", first],
      ["Visits", String(state.visits)],
    ]);

    const daysPerYear = Math.round((hours * 365) / 24);
    const wakingShare = Math.round((hours / 16) * 100);
    $("scr").textContent =
      `You said ${hours} hours a day. That’s ${daysPerYear} days a year, ` +
      `or ${wakingShare}% of your waking hours. Every one of them was recorded.`;
  }

  function tickClock(startedAt) {
    const total = Math.floor((performance.now() - startedAt) / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = String(total % 60).padStart(2, "0");
    $("clock").textContent = `You have been here ${minutes}:${seconds}`;
  }


  /* 6. THE READING ------------------------------------------------------ */

  function takeReading() {
    const now = new Date();
    const hour = now.getHours();
    const secs = Math.max(1, Math.round((performance.now() - state.startedAt) / 1000));
    const phone = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 600;

    const seed = hour * 60 + now.getMinutes() + secs * 31 + state.visits * 977;
    const random = seededRandom(seed);
    const pick = (list) => list[Math.floor(random() * list.length)];

    /* The facts every line can draw on. */
    const c = {
      time: clock12(now),
      later: new Date(now.getTime() + 3 * 3600000).toLocaleTimeString([], { hour: "numeric" }),
      secs,
      visits: state.visits,
      hours: state.profile.hours,
      first: state.profile.first,
      wake: wakeLabel(),
      topic: pick(writing.topics),
      articles: 3 + Math.floor(random() * 5),
      days: 3 + Math.floor(random() * 11),
    };

    /* How the page "files" this visitor. */
    const timeOfDay = hour < 5 ? "late-night" : hour < 12 ? "early" : hour < 18 ? "daytime" : "evening";
    const pace = secs <= 3 ? "quick-tapping" : secs <= 9 ? "hesitant" : "slow-reading";
    const loyalty = state.visits === 1 ? "first-time" : state.visits < 4 ? "returning" : "regular";
    const filed = `${timeOfDay}, ${pace}, ${loyalty}`;
    const lateNight = hour >= 22 || hour < 4;

    state.last = {
      seed,
      time: c.time,
      secs,
      phone,
      visits: state.visits,
      filed,
      buy: lateNight || secs <= 3 ? "High" : secs <= 9 ? "Moderate" : "Low",
      scroll: hour < 9 ? "Low until 10" : lateNight ? "Severe" : "Moderate",
      align: 60 + Math.floor(random() * 38),
    };

    /* Headline: the visitor's name goes first if they gave one. */
    const bank = secs <= 3 ? writing.headlines.quick : secs <= 9 ? writing.headlines.medium : writing.headlines.slow;
    const headline = pick(bank);
    const { name } = state.profile;
    $("head").textContent = name ? `${name}, ${lowerFirst(headline)}` : headline;

    $("ev").innerHTML = rows([
      ["Arrived", c.time],
      ["Hesitated", plural(secs, "second")],
      ["Device", phone ? "Phone" : "Computer"],
      ["Visit", `No. ${state.visits}`],
      ["Filed under", filed],
    ]);

    $("tl1").textContent = pick(writing.cart(c));
    $("tl2").textContent = pick(writing.reading(c));
    $("c1").textContent = pick(writing.expects);
    $("c2").textContent = pick(writing.suggests(c));
    $("c3").textContent = capitalise(c.topic);

    /* The prediction gets surer with every visit. */
    const confidence = Math.min(97, 66 + state.visits * 5 + Math.floor(random() * 6));
    $("pred").innerHTML = rows([
      ["Likely purchase", "Balenciaga Le City bag"],
      ["Confidence", `${confidence}%`],
      ["Based on", `3 videos watched, 3 articles read, ${plural(secs, "second")} of hesitation`],
    ]);

    resetReadingControls();
    $("s1").hidden = true;
    $("s2").hidden = false;
    $("ans").textContent = "";
    $("q").value = "";

    const clockStart = performance.now();
    tickClock(clockStart);
    clearInterval(state.clockTimer);
    state.clockTimer = setInterval(() => tickClock(clockStart), 1000);

    drawWheel("wheel", seed, true);
  }

  function resetReadingControls() {
    $("refl").textContent = "";
    $$(".rc").forEach((button) => button.setAttribute("aria-pressed", "false"));
    $$(".plus").forEach((button) => {
      button.setAttribute("aria-pressed", "false");
      button.textContent = "+";
    });
    $("note").textContent = NOTE_DEFAULT;
  }


  /* 7. ASK THE ALGORITHM ------------------------------------------------ */

  function answerQuestion() {
    const question = $("q").value.trim().toLowerCase();

    if (!question) {
      $("ans").textContent = "Ask it something first.";
      return;
    }

    const c = {
      time: clock12(new Date()),
      secs: Math.max(1, Math.round((performance.now() - state.startedAt) / 1000)),
      visits: state.visits,
      hours: state.profile.hours,
    };

    const match = writing.askRules(c).find(([pattern]) => pattern.test(question));
    const lines = match ? match[1] : writing.askFallback;
    const line = lines[(question.length + state.visits) % lines.length];

    $("ans").textContent = `${line} (Based on ${c.time} and visit ${state.visits}.)`;
  }


  /* 8. EVENTS ----------------------------------------------------------- */

  /* Tracking prompt */
  $("allow").addEventListener("click", () => {
    $("gate").hidden = true;
    $("s0").hidden = false;
    $("tabs").hidden = true;
  });

  $("deny").addEventListener("click", () => {
    $("ask").hidden = true;
    $("nope").hidden = false;
  });

  $("retry").addEventListener("click", () => {
    $("nope").hidden = true;
    $("ask").hidden = false;
  });

  /* Sign-up: one chip at a time is selected */
  $$(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      $$(".chip").forEach((other) => other.setAttribute("aria-pressed", "false"));
      chip.setAttribute("aria-pressed", "true");
      state.profile.first = chip.dataset.v;
    });
  });

  $("start").addEventListener("click", () => {
    const profile = state.profile;
    profile.name = $("nm").value.trim();
    profile.wake = $("wk").value || "07:30";
    profile.hours = Math.max(1, Math.min(16, parseInt($("hrs").value, 10) || 5));

    if (profile.name) {
      $("h1t").textContent = `${profile.name}, the algorithm has something to say about your day.`;
    }

    $("s0").hidden = true;
    $("tabs").hidden = false;
    show("today");
    state.startedAt = performance.now();
  });

  /* Tabs */
  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => show(tab.dataset.t));
  });

  /* Reading */
  $("go").addEventListener("click", takeReading);

  $$(".plus").forEach((button) => {
    button.addEventListener("click", () => {
      const added = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(added));
      button.textContent = added ? "✓" : "+";
      if (button.id === "plus") $("note").textContent = added ? NOTE_ADDED : NOTE_DEFAULT;
    });
  });

  $$(".rc").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".rc").forEach((other) => other.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      $("refl").textContent = writing.beliefReplies[button.dataset.r];
    });
  });

  /* Ask */
  $("askBtn").addEventListener("click", answerQuestion);
  $("q").addEventListener("keydown", (event) => {
    if (event.key === "Enter") answerQuestion();
  });

  /* Start over: back to the tracking prompt */
  $("again").addEventListener("click", () => {
    clearInterval(state.clockTimer);
    state.last = null;
    $("tabs").hidden = true;

    $$(".view").forEach((view) => (view.hidden = true));
    $("v-today").hidden = false;
    $("s2").hidden = true;
    $("s1").hidden = false;
    drawWheel("wheel", 7, false);
    drawWheel("wheel2", 7, false);

    $("gate").hidden = false;
    $("ask").hidden = false;
    $("nope").hidden = true;
  });
})();