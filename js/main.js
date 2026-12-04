/* Asif Sahadh - v2
   One scroll loop drives everything: the hero's loss surface, parallax,
   the pinned Autograder race, the sideways project track and the HUD. */

(() => {
	"use strict";

	const $ = (s, c = document) => c.querySelector(s);
	const $$ = (s, c = document) => [...c.querySelectorAll(s)];
	const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const lerp = (a, b, t) => a + (b - a) * t;
	const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

	const root = document.documentElement;
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const finePointer = matchMedia("(pointer: fine)").matches;

	let vw = innerWidth;
	let vh = innerHeight;
	let pinned = false;

	/* Smooth scrolling ----------------------------------------------------- */

	let lenis = null;
	if (!reduce && window.Lenis) {
		lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
	}

	const scrollToTarget = el => {
		if (lenis) lenis.scrollTo(el, { duration: 1.6 });
		else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
	};

	$$('a[href^="#"]').forEach(a => {
		a.addEventListener("click", e => {
			const target = $(a.getAttribute("href"));
			if (!target) return;
			e.preventDefault();
			closeMenu();
			scrollToTarget(target);
		});
	});

	/* Menu ----------------------------------------------------------------- */

	const menuBtn = $(".bar__menu");
	const menu = $("#menu");

	function closeMenu() {
		if (!root.classList.contains("menu-open")) return;
		root.classList.remove("menu-open");
		menuBtn.setAttribute("aria-expanded", "false");
		menuBtn.textContent = "Menu";
		menu.setAttribute("aria-hidden", "true");
		if (lenis) lenis.start();
	}

	menuBtn.addEventListener("click", () => {
		if (root.classList.contains("menu-open")) return closeMenu();
		root.classList.add("menu-open");
		menuBtn.setAttribute("aria-expanded", "true");
		menuBtn.textContent = "Close";
		menu.setAttribute("aria-hidden", "false");
		if (lenis) lenis.stop();
	});

	addEventListener("keydown", e => e.key === "Escape" && closeMenu());

	/* Simplex noise (3D), seeded ------------------------------------------- */

	const noise3 = (() => {
		const grad = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
		const p = [...Array(256).keys()];
		let seed = 20251103;
		const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		for (let i = 255; i > 0; i--) {
			const j = Math.floor(rnd() * (i + 1));
			[p[i], p[j]] = [p[j], p[i]];
		}
		const perm = new Uint8Array(512);
		const pm12 = new Uint8Array(512);
		for (let i = 0; i < 512; i++) {
			perm[i] = p[i & 255];
			pm12[i] = perm[i] % 12;
		}
		const F3 = 1 / 3, G3 = 1 / 6;

		return (x, y, z) => {
			const s = (x + y + z) * F3;
			const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
			const t = (i + j + k) * G3;
			const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
			let i1, j1, k1, i2, j2, k2;
			if (x0 >= y0) {
				if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
				else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
				else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
			} else {
				if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
				else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
				else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
			}
			const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
			const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
			const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
			const ii = i & 255, jj = j & 255, kk = k & 255;
			let n = 0, tt, g;
			tt = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
			if (tt > 0) { g = pm12[ii + perm[jj + perm[kk]]] * 3; tt *= tt; n += tt * tt * (grad[g] * x0 + grad[g + 1] * y0 + grad[g + 2] * z0); }
			tt = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
			if (tt > 0) { g = pm12[ii + i1 + perm[jj + j1 + perm[kk + k1]]] * 3; tt *= tt; n += tt * tt * (grad[g] * x1 + grad[g + 1] * y1 + grad[g + 2] * z1); }
			tt = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
			if (tt > 0) { g = pm12[ii + i2 + perm[jj + j2 + perm[kk + k2]]] * 3; tt *= tt; n += tt * tt * (grad[g] * x2 + grad[g + 1] * y2 + grad[g + 2] * z2); }
			tt = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
			if (tt > 0) { g = pm12[ii + 1 + perm[jj + 1 + perm[kk + 1]]] * 3; tt *= tt; n += tt * tt * (grad[g] * x3 + grad[g + 1] * y3 + grad[g + 2] * z3); }
			return 32 * n;
		};
	})();

	/* Hero: a loss surface drawn as a topographic map ---------------------- */

	const field = (() => {
		const canvas = $(".hero__field");
		const ctx = canvas.getContext("2d");
		const mouse = { x: 0, y: 0, tx: 0, ty: 0, k: 0, tk: 0 };
		const LEVEL = 0.085;          // contour spacing
		const MAJOR = 5;              // every fifth line is an index contour
		const R2 = 2 * 130 * 130;     // cursor well radius
		// Marching squares: edge pairs per case (0 top, 1 right, 2 bottom, 3 left)
		const SEG = [[], [3, 2], [2, 1], [3, 1], [0, 1], [0, 3, 1, 2], [0, 2], [3, 0], [3, 0], [0, 2], [0, 1, 3, 2], [0, 1], [3, 1], [2, 1], [3, 2], []];

		let W = 0, H = 0, dpr = 1, cell = 14, cols = 0, rows = 0, vals = null, S = 0.002, span = 1;
		let time = 0;
		let intro = 0;            // 0 → 1 on load

		function resize() {
			dpr = Math.min(devicePixelRatio || 1, 1.75);
			W = canvas.clientWidth;
			H = canvas.clientHeight;
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			cell = W < 700 ? 15 : 13;
			cols = Math.ceil(W / cell) + 1;
			rows = Math.ceil(H / cell) + 1;
			vals = new Float32Array(cols * rows);
			span = Math.max(W, H);
			S = 2.6 / span;
		}

		function f(x, y) {
			const nx = x * S, ny = y * S;
			let v = noise3(nx, ny, time) * 0.6 + noise3(nx * 2.2 + 11.7, ny * 2.2 - 4.1, time * 1.5) * 0.2;
			// A broad basin low on the right shapes the map.
			const bx = (x - W * 0.7) / span, by = (y - H * 0.64) / span;
			v += (bx * bx + by * by) * 2.4 - 0.2;
			if (mouse.k > 0.002) {
				const dx = x - mouse.x, dy = y - mouse.y;
				v -= mouse.k * 0.55 * Math.exp(-(dx * dx + dy * dy) / R2);
			}
			return v;
		}

		function contours() {
			for (let j = 0; j < rows; j++) {
				for (let i = 0; i < cols; i++) vals[j * cols + i] = f(i * cell, j * cell);
			}
			const minor = new Path2D(), major = new Path2D();
			const px = (e, x0, y0, a, b, c, d, l) => {
				switch (e) {
					case 0: return [x0 + cell * (l - a) / (b - a), y0];
					case 1: return [x0 + cell, y0 + cell * (l - b) / (c - b)];
					case 2: return [x0 + cell * (l - d) / (c - d), y0 + cell];
					default: return [x0, y0 + cell * (l - a) / (d - a)];
				}
			};
			for (let j = 0; j < rows - 1; j++) {
				for (let i = 0; i < cols - 1; i++) {
					const a = vals[j * cols + i], b = vals[j * cols + i + 1];
					const c = vals[(j + 1) * cols + i + 1], d = vals[(j + 1) * cols + i];
					const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
					const x0 = i * cell, y0 = j * cell;
					for (let n = Math.ceil(lo / LEVEL); n * LEVEL < hi; n++) {
						const l = n * LEVEL;
						const kase = (a > l ? 8 : 0) | (b > l ? 4 : 0) | (c > l ? 2 : 0) | (d > l ? 1 : 0);
						const seg = SEG[kase];
						const path = n % MAJOR === 0 ? major : minor;
						for (let s = 0; s < seg.length; s += 2) {
							const p1 = px(seg[s], x0, y0, a, b, c, d, l);
							const p2 = px(seg[s + 1], x0, y0, a, b, c, d, l);
							path.moveTo(p1[0], p1[1]);
							path.lineTo(p2[0], p2[1]);
						}
					}
				}
			}
			ctx.lineWidth = 1;
			ctx.strokeStyle = "rgba(232, 227, 217, 0.085)";
			ctx.stroke(minor);
			ctx.strokeStyle = "rgba(232, 227, 217, 0.22)";
			ctx.stroke(major);
		}

		function draw(now) {
			time = now * 0.000035;
			intro = Math.min(1, intro + 0.012);
			mouse.x = lerp(mouse.x, mouse.tx, 0.12);
			mouse.y = lerp(mouse.y, mouse.ty, 0.12);
			mouse.k = lerp(mouse.k, mouse.tk, 0.06);

			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, W, H);
			ctx.globalAlpha = easeInOut(intro);
			contours();
			ctx.globalAlpha = 1;
		}

		if (finePointer) {
			const hero = $(".hero");
			hero.addEventListener("pointermove", e => {
				const r = canvas.getBoundingClientRect();
				mouse.tx = e.clientX - r.left;
				mouse.ty = e.clientY - r.top;
				if (mouse.tk === 0) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
				mouse.tk = 1;
			});
			hero.addEventListener("pointerleave", () => (mouse.tk = 0));
		}

		return { resize, draw, canvas };
	})();

	/* Words of the statement light up as it scrolls past ------------------- */

	const statement = $("[data-scrub]");
	const words = [];
	if (statement) {
		const text = statement.textContent.trim().split(/\s+/);
		statement.textContent = "";
		text.forEach((w, i) => {
			const span = document.createElement("span");
			span.className = "w";
			span.textContent = w;
			statement.append(span, i < text.length - 1 ? " " : "");
			words.push(span);
		});
	}
	let litWords = -1;
	const readParas = $$("[data-read]");

	/* Elements ------------------------------------------------------------- */

	const hero = $(".hero");
	const heroMasks = $$(".hero__name .mask");
	const drift = $("[data-drift]");
	const work = $(".work");
	const ag = $(".ag");
	const agPaper = $(".ag__paper");
	const race = $(".race");
	const elapsed = $("[data-elapsed]");
	const lanes = $$(".race__lane").map(el => ({
		el,
		total: Number(el.dataset.total),
		sheets: $$("li", el),
		done: $("[data-done]", el),
		status: $("[data-status]", el),
		last: -2,
	}));
	const steps = $$(".ag__steps li");
	const projects = $(".projects");
	const track = $("[data-track]");
	const cards = $$(".card");
	const count = $("[data-count]");
	const sections = $$("main > section");
	const navLinks = $$(".bar__nav a");
	const hudSection = $("[data-hud-section]");
	const hudStep = $("[data-hud-step]");
	const hudLoss = $("[data-hud-loss]");

	const HAND = 4.8 * 3600;     // 17,280 s by hand
	const fmt = s => {
		s = Math.round(s);
		const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
		return [h, m, r].map(v => String(v).padStart(2, "0")).join(":");
	};

	let trackDist = 0;
	let cardCentres = [];
	let cardW = 1;
	const cardNums = cards.map(c => $(".card__num", c));
	const cardHl = cards.map(() => -1);
	// Touch screens light the number in view; mouse devices light it on hover instead.
	const touch = matchMedia("(hover: none)").matches;
	// 0..1 glow for a card's number, eased, written only when it changes
	const light = (i, t) => {
		t = clamp(t);
		t = reduce ? (t > 0.5 ? 1 : 0) : t * t * (3 - 2 * t);
		const v = Math.round(t * 100) / 100;
		if (v !== cardHl[i]) { cardHl[i] = v; cardNums[i].style.setProperty("--hl", v); }
	};
	let currentSection = "";
	let lastCount = "";

	function layout() {
		vw = innerWidth;
		vh = innerHeight;
		pinned = !reduce && matchMedia("(min-width: 900px) and (min-height: 660px)").matches;
		root.classList.toggle("is-pinned", pinned);

		if (pinned) {
			track.style.transform = "";
			trackDist = Math.max(0, track.scrollWidth - vw);
			projects.style.height = `${trackDist + vh}px`;
			cardCentres = cards.map(c => c.offsetLeft + c.offsetWidth / 2);
			cardW = cards[0] ? cards[0].offsetWidth : 1;
		} else {
			projects.style.height = "";
			track.style.transform = "";
			trackDist = 0;
		}
		field.resize();
		if (lenis && lenis.resize) lenis.resize();
	}

	/* The loop ------------------------------------------------------------- */

	let lastY = -1;

	function update(now) {
		const y = scrollY;
		const moved = y !== lastY;
		lastY = y;

		// Hero
		const hp = clamp(y / vh);
		if (y < vh * 1.2) {
			field.draw(now);
			if (moved && !reduce) {
				field.canvas.style.transform = `scale(${1 + hp * 0.14})`;
				field.canvas.style.opacity = String(1 - hp * 0.85);
				if (heroMasks[0]) heroMasks[0].style.transform = `translate3d(${-hp * 16}vw, ${hp * 10}vh, 0)`;
				if (heroMasks[1]) heroMasks[1].style.transform = `translate3d(${hp * 12}vw, ${hp * 4}vh, 0)`;
			}
		}

		if (!moved && lastCount) return;

		// Statement
		if (words.length) {
			const r = statement.getBoundingClientRect();
			const p = reduce ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
			const lit = Math.round(p * words.length);
			if (lit !== litWords) {
				words.forEach((w, i) => w.classList.toggle("on", i < lit));
				litWords = lit;
			}
		}

		// About: paragraphs in the reading band are lit
		for (const el of readParas) {
			const r = el.getBoundingClientRect();
			el.classList.toggle("on", reduce || (r.top < vh * 0.78 && r.bottom > vh * 0.22));
		}

		// Experience: outlined names drift sideways
		if (drift && !reduce) {
			const r = work.getBoundingClientRect();
			if (r.bottom > 0 && r.top < vh) drift.style.transform = `translate3d(${-(vh - r.top) * 0.35}px, 0, 0)`;
		}

		// Autograder: two piles of 30 sheets graded side by side as time passes
		{
			let p;
			const r = ag.getBoundingClientRect();
			if (pinned) p = clamp(-r.top / (r.height - vh));
			else {
				// Clock starts once the Autograder lane (the lower one) is well on screen,
				// so both piles are visible while they are graded.
				const a = lanes[1].el.getBoundingClientRect();
				// ...and ends as the clock reaches the top bar, so the final time is still in view
				// on any phone height.
				const ck = elapsed.parentElement.getBoundingClientRect();
				const end = 72 + (a.top - ck.top);
				p = clamp((vh * 0.8 - a.top) / Math.max(150, vh * 0.8 - end));
			}
			if (reduce) p = 1;
			// Time runs slowly at first so Autograder's few minutes are visible,
			// then speeds up through the rest of the 4.8 hours.
			const q = clamp((p - 0.06) / 0.84);
			// Steeper on phones: the scroll is short there, so Autograder needs a bigger share of it.
			const T = HAND * Math.pow(q, pinned ? 2.4 : 4.5);
			elapsed.textContent = fmt(T);
			lanes.forEach(L => {
				const n = Math.min(30, Math.floor((30 * T) / L.total + 1e-9));
				const key = T > 0 ? n : -1;   // "not started" differs from "started, none done"
				if (key === L.last) return;
				L.last = key;
				L.sheets.forEach((li, i) => {
					li.classList.toggle("is-done", i < n);
					li.classList.toggle("is-active", i === n && T > 0);
				});
				L.done.textContent = n;
				L.el.classList.toggle("is-finished", n >= 30);
				L.status.textContent = n >= 30 ? L.status.dataset.finished : T > 0 ? "Grading…" : "Not started";
			});
			const active = p <= 0.02 ? -1 : Math.min(3, Math.floor(clamp(p / 0.86) * 4));
			steps.forEach((li, i) => {
				li.classList.toggle("is-active", i === active);
				li.classList.toggle("is-done", i < active);
			});
			if (!reduce && r.bottom > 0 && r.top < vh) {
				agPaper.style.transform = `translate3d(0, ${(pinned ? -p * 140 : r.top * 0.12)}px, 0)`;
			}
		}

		// Projects
		{
			const r = projects.getBoundingClientRect();
			if (r.bottom > 0 && r.top < vh) {
				if (pinned) {
					const p = clamp(-r.top / (r.height - vh));
					const x = -p * trackDist;
					track.style.transform = `translate3d(${x}px, 0, 0)`;
					let best = 0, bestD = Infinity;
					cardCentres.forEach((c, i) => {
						const sx = c + x;
						const d = Math.abs(sx - vw / 2);
						if (d < bestD) { bestD = d; best = i; }
						if (touch) light(i, 1 - d / (cardW * 0.85));
					});
					const label = String(best + 1).padStart(2, "0");
					if (label !== lastCount) count.textContent = lastCount = label;
				} else {
					if (touch) cards.forEach((c, i) => {
						const cr = c.getBoundingClientRect();
						light(i, 1 - Math.abs(cr.top + cr.height * 0.35 - vh / 2) / (vh * 0.42));
					});
					lastCount = lastCount || "01";
				}
			}
			if (!lastCount) lastCount = "01";
		}

		// HUD: one long descent from loss 1.0 to convergence at the footer
		const docP = clamp(y / Math.max(1, document.documentElement.scrollHeight - vh));
		const decay = (Math.exp(-6 * docP) - Math.exp(-6)) / (1 - Math.exp(-6));
		const ripple = 1 + 0.035 * Math.sin(y * 0.011) * (1 - docP);
		hudStep.textContent = String(Math.round(y / 6)).padStart(4, "0");
		hudLoss.textContent = (0.0007 + 0.9993 * decay * ripple).toFixed(4);

		// Bar and HUD switch to ink when they sit over the Autograder paper
		const agr = ag.getBoundingClientRect();
		root.classList.toggle("bar-light", agr.top <= 30 && agr.bottom > 30);
		root.classList.toggle("hud-light", agr.top <= vh - 30 && agr.bottom > vh - 30);

		let name = "Index", id = "top";
		for (const s of sections) {
			const r = s.getBoundingClientRect();
			if (r.top <= vh * 0.45 && r.bottom > vh * 0.45) { name = s.dataset.name; id = s.id; break; }
		}
		if (name !== currentSection) {
			currentSection = name;
			hudSection.textContent = name;
			navLinks.forEach(a => a.classList.toggle("is-current", a.getAttribute("href") === `#${id}`));
		}
	}

	function frame(now) {
		if (lenis) lenis.raf(now);
		update(now);
		requestAnimationFrame(frame);
	}

	/* Reveal on enter ------------------------------------------------------ */

	const countUp = el => {
		const to = Number(el.dataset.countTo), pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
		if (reduce) return;
		const t0 = performance.now(), dur = 1400;
		const step = now => {
			const k = clamp((now - t0) / dur);
			el.textContent = pre + Math.round(to * (1 - Math.pow(1 - k, 3))) + suf;
			if (k < 1) requestAnimationFrame(step);
		};
		el.textContent = pre + "0" + suf;
		requestAnimationFrame(step);
	};

	const io = new IntersectionObserver(entries => {
		entries.forEach(e => {
			if (e.isIntersecting) {
				e.target.classList.add("is-in");
				$$("[data-count-to]", e.target).forEach(countUp);
				io.unobserve(e.target);
			}
		});
	}, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
	$$("[data-reveal]").forEach(el => io.observe(el));

	/* Local time in the footer --------------------------------------------- */

	const timeEl = $("[data-local-time]");
	const tick = () => {
		timeEl.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }).format(new Date());
	};
	tick();
	setInterval(tick, 30000);

	/* Start ---------------------------------------------------------------- */

	let resizeTimer;
	addEventListener("resize", () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(() => { layout(); lastY = -1; }, 120);
	});

	layout();
	requestAnimationFrame(frame);

	const ready = () => {
		document.body.classList.remove("is-loading");
		layout();
	};
	Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))])
		.then(() => requestAnimationFrame(ready));
})();
