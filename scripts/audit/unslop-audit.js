/*
 * Browser-side unslop audit for the v5 governance rules (CLAUDE.md). Paste into a Playwright
 * page.evaluate (or DevTools) after the page has loaded and been scrolled once top to bottom.
 * Returns { failures: string[], metrics: {...} }. The static half of the rules runs at build time
 * in scripts/unslop-check.mjs; this half checks what only a rendered page can show.
 *
 *   const audit = await page.evaluate(fs.readFileSync("scripts/audit/unslop-audit.js", "utf8"));
 */
(async () => {
    const failures = [];
    const metrics = {};

    // Resolve any CSS colour (lab(), oklch(), rgb()) to sRGB through a 1x1 canvas.
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    const toRgb = (css) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = "#000";
        ctx.fillStyle = css;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return { r, g, b, a };
    };
    const hsl = ({ r, g, b }) => {
        const [R, G, B] = [r, g, b].map((v) => v / 255);
        const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
        const l = (max + min) / 2;
        const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        let h = 0;
        if (d) h = max === R ? 60 * (((G - B) / d) % 6) : max === G ? 60 * ((B - R) / d + 2) : 60 * ((R - G) / d + 4);
        return { h: (h + 360) % 360, s, l };
    };
    const COLOR_RE = /(?:rgba?|lab|lch|oklab|oklch|hsla?|color)\([^()]*(?:\([^()]*\)[^()]*)*\)|#[0-9a-f]{3,8}\b/gi;

    // 1. Banned hues (purple / indigo / violet / fuchsia / pink: 255-345deg with real saturation).
    const seen = new Map();
    for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none") continue;
        for (const prop of ["color", "background-color", "background-image", "border-top-color", "fill", "stroke"]) {
            for (const c of cs.getPropertyValue(prop).match(COLOR_RE) ?? []) {
                if (seen.has(c)) continue;
                const rgb = toRgb(c);
                const { h, s, l } = hsl(rgb);
                const bad = rgb.a > 20 && s > 0.25 && l > 0.12 && l < 0.92 && h >= 255 && h <= 345;
                seen.set(c, bad);
                if (bad) failures.push(`banned hue ${c} (h=${h.toFixed(0)}) on <${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 60)}"> ${prop}`);
            }
        }
    }
    metrics.coloursChecked = seen.size;

    // 2. Canvas: abyss #030712 or carbon #081020.
    const bg = toRgb(getComputedStyle(document.body).backgroundColor);
    metrics.bodyBg = `rgb(${bg.r},${bg.g},${bg.b})`;
    if (!["rgb(3,7,18)", "rgb(8,16,32)"].includes(metrics.bodyBg)) failures.push(`body background ${metrics.bodyBg} is not abyss/carbon`);

    // 3. Hero h1 at least 96px from 1280px up, and it fits its box.
    const h1 = document.querySelector("#act-hero h1");
    if (h1) {
        const fs = parseFloat(getComputedStyle(h1).fontSize);
        metrics.heroFontSize = fs;
        if (innerWidth >= 1280 && fs < 96) failures.push(`hero h1 ${fs}px < 96px`);
        // Only at rest: the hero dolly spreads the letters apart on purpose once scrolling starts.
        if (scrollY < 2 && h1.scrollWidth > h1.parentElement.clientWidth + 1) failures.push(`hero h1 overflows (${h1.scrollWidth} > ${h1.parentElement.clientWidth})`);
    }

    // 4. Telemetry uses tabular figures.
    const tele = [...document.querySelectorAll(".telemetry")];
    const notTabular = tele.filter((el) => !getComputedStyle(el).fontVariantNumeric.includes("tabular-nums"));
    metrics.telemetry = tele.length;
    if (notTabular.length) failures.push(`${notTabular.length} .telemetry elements without tabular-nums`);

    // 5. Carousels: the next card peeks by more than 15% of its width.
    metrics.carousels = [];
    for (const c of document.querySelectorAll("[aria-roledescription=carousel]")) {
        const slides = [...c.querySelectorAll("[aria-roledescription=slide]")];
        const vp = slides[0]?.parentElement?.parentElement?.getBoundingClientRect();
        if (!vp || slides.length < 2) continue;
        const coverflow = c.querySelector("[style*='rotateY']");
        const firstHidden = slides.find((s) => s.getBoundingClientRect().right > Math.min(vp.right, innerWidth) + 1);
        let peek = 1;
        if (firstHidden) {
            const r = firstHidden.getBoundingClientRect();
            peek = Math.max(0, Math.min(vp.right, innerWidth) - r.left) / r.width;
        }
        metrics.carousels.push({ label: c.getAttribute("aria-label"), slides: slides.length, peek: +peek.toFixed(3) });
        if (!coverflow && peek < 0.15) failures.push(`carousel "${c.getAttribute("aria-label")}" next-card peek ${(peek * 100).toFixed(1)}% < 15%`);
    }

    // 6. Pill clusters: 3+ rounded-full siblings that carry text.
    for (const parent of document.querySelectorAll("body *")) {
        const pills = [...parent.children].filter((k) => {
            const cs = getComputedStyle(k);
            return parseFloat(cs.borderTopLeftRadius) >= k.getBoundingClientRect().height / 2 - 1 && k.getBoundingClientRect().height > 12 && k.textContent.trim().length > 1 && cs.display !== "none";
        });
        if (pills.length >= 3) failures.push(`pill cluster (${pills.length}) under <${parent.tagName.toLowerCase()} class="${String(parent.className).slice(0, 60)}">`);
    }

    // 7. WebGL contexts: at most one canvas on the page.
    metrics.canvases = document.querySelectorAll("canvas").length;
    if (metrics.canvases > 1) failures.push(`${metrics.canvases} canvases on the page (max 1)`);

    // 8. LCP and CLS from buffered entries.
    const buffered = (type) =>
        new Promise((res) => {
            const out = [];
            try {
                const po = new PerformanceObserver((l) => out.push(...l.getEntries()));
                po.observe({ type, buffered: true });
                setTimeout(() => (po.disconnect(), res(out)), 200);
            } catch {
                res(out);
            }
        });
    const lcp = (await buffered("largest-contentful-paint")).at(-1);
    metrics.lcpMs = lcp ? Math.round(lcp.startTime) : null;
    metrics.lcpElement = lcp?.element ? `${lcp.element.tagName.toLowerCase()}.${String(lcp.element.className).slice(0, 40)}` : null;
    metrics.cls = +(await buffered("layout-shift")).filter((e) => !e.hadRecentInput).reduce((s, e) => s + e.value, 0).toFixed(4);

    return { failures, metrics };
})();
