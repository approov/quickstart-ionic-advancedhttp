// The Shapes screen: header, protection meter, stage, result card and action
// bar, drawn with the DOM. The app component gives it the URLs and the
// functions that send and stop a request, so the Approov steps of the tutorial
// stay in the app component.
// The same file is in each demo (cap-angular, cap-react and cap-vue).

import { Graphic, Tone, pathOf } from "./outcome.js";
import { protectionLabel, protectionOf } from "./protection.js";
import { getState, startRequest, subscribe } from "./requests.js";

const COPY = {
    title: "Shapes",
    idleCaption: "Tap Get shape to call the API",
    loadingCaption: (path) => "Calling " + path + "…",
    meterLabel: "Protection",
    hintLabel: "What to check",
    hello: "Say hello",
    shape: "Get shape",
    copyLabel: "Copy request ID",
    copied: "Request ID copied"
};

const SVG = "http://www.w3.org/2000/svg";
const OUTLINE = '<rect class="sa-outline" x="12" y="12" width="136" height="136" rx="24"/>';
const TICK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.5 L5 9 L9.5 3.5"/></svg>';
const COPY_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/>' +
    '<path d="M10.5 3.5 V3 A1.5 1.5 0 0 0 9 1.5 H3 A1.5 1.5 0 0 0 1.5 3 V9 A1.5 1.5 0 0 0 3 10.5 H3.5"/></svg>';

// The stage graphics, drawn from the SVGs in the spec on a 160 grid
const GRAPHICS = {
    [Graphic.IDLE]: OUTLINE,
    [Graphic.HELLO]: '<circle class="sa-mark-ok" cx="80" cy="80" r="66" stroke-width="8"/>' +
        '<path class="sa-mark-ok" d="M52 82 L72 102 L110 62" stroke-width="10" stroke-linecap="round" ' +
        'stroke-linejoin="round"/>',
    [Graphic.CIRCLE]: '<circle class="sa-fill-circle" cx="80" cy="80" r="72"/>',
    [Graphic.SQUARE]: '<rect class="sa-fill-square" x="12" y="12" width="136" height="136" rx="24"/>',
    [Graphic.TRIANGLE]: '<path class="sa-fill-triangle" d="M80 18 L148 136 L12 136 Z" stroke-width="16" ' +
        'stroke-linejoin="round"/>',
    [Graphic.RECTANGLE]: '<rect class="sa-fill-rectangle" x="4" y="38" width="152" height="84" rx="18"/>',
    [Graphic.REJECTED]: OUTLINE + '<path class="sa-mark-error" d="M58 58 L102 102 M102 58 L58 102" ' +
        'stroke-width="10" stroke-linecap="round"/>',
    [Graphic.OFFLINE]: OUTLINE + '<path class="sa-mark-network" d="M80 50 L80 92" stroke-width="10" ' +
        'stroke-linecap="round"/><circle class="sa-mark-network" cx="80" cy="112" r="6" stroke="none"/>'
};

const SHAPE_GRAPHICS = [Graphic.CIRCLE, Graphic.SQUARE, Graphic.TRIANGLE, Graphic.RECTANGLE];

// Android 13 and later show their own confirmation when an app copies text,
// so there the toast is only announced to screen readers
function systemShowsCopy() {
    const android = /Android (\d+)/.exec(navigator.userAgent);
    return android !== null && parseInt(android[1], 10) >= 13;
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
        node.className = className;
    }
    if (text !== undefined && text !== null) {
        node.textContent = text;
    }
    return node;
}

// Light and dark follow the system setting. Returns a function that stops it.
function followTheme() {
    const query = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const apply = () => {
        document.documentElement.setAttribute("data-theme", query && query.matches ? "dark" : "light");
    };
    apply();
    if (query && query.addEventListener) {
        query.addEventListener("change", apply);
        return () => query.removeEventListener("change", apply);
    }
    if (query && query.addListener) {
        query.addListener(apply);
        return () => query.removeListener(apply);
    }
    return () => undefined;
}

// The stage graphic's accessible label
function graphicLabel(graphic, outcome) {
    if (SHAPE_GRAPHICS.indexOf(graphic) >= 0) {
        return outcome.title;
    }
    switch (graphic) {
        case Graphic.HELLO: return "Connected";
        case Graphic.REJECTED: return "Request rejected";
        case Graphic.OFFLINE: return "No response";
        default: return outcome && outcome.isShape ? outcome.title : "No shape yet";
    }
}

// Copies the full request ID. The web view's clipboard API needs a secure
// origin, so there is a fallback for older web views.
function writeClipboard(text) {
    const fallback = () => {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
            document.execCommand("copy");
        } catch (e) {
            // nothing more to try
        }
        document.body.removeChild(area);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(fallback);
    } else {
        fallback();
    }
}

// Builds the screen inside host and wires the buttons. options: subtitle,
// helloUrl, shapesUrl, send(url, done) and abort(requestId), as in
// requests.startRequest. Returns a function that removes the screen again.
// A request in flight carries on, and a screen mounted later shows it.
export function mountScreen(host, options) {
    const drawn = { graphic: null, outcome: null };
    let toastTimer = null;

    const screen = el("main", "sa-screen");

    const header = el("header", "sa-header");
    header.appendChild(el("h1", "sa-title", COPY.title));
    header.appendChild(el("p", "sa-subtitle", options.subtitle));
    const meter = el("div", "sa-prot");
    meter.setAttribute("role", "img");
    const meterTop = el("div", "sa-prot-top");
    meterTop.setAttribute("aria-hidden", "true");
    meterTop.appendChild(el("span", "sa-prot-label", COPY.meterLabel));
    const meterPath = el("span", "sa-prot-path");
    meterTop.appendChild(meterPath);
    const track = el("div", "sa-prot-track");
    track.setAttribute("aria-hidden", "true");
    const note = el("p", "sa-prot-note");
    note.setAttribute("aria-hidden", "true");
    meter.appendChild(meterTop);
    meter.appendChild(track);
    meter.appendChild(note);
    header.appendChild(meter);

    const stage = el("div", "sa-stage");
    let graphicNode = document.createElementNS(SVG, "svg");
    const caption = el("p", "sa-stage-caption");
    const toast = el("div", "sa-toast");
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    stage.appendChild(graphicNode);
    stage.appendChild(caption);
    stage.appendChild(toast);

    const card = el("section", "sa-card");
    card.setAttribute("role", "status");
    card.setAttribute("aria-live", "polite");
    card.hidden = true;

    const actions = el("div", "sa-actions");
    const helloButton = el("button", "sa-btn sa-btn-secondary", COPY.hello);
    helloButton.type = "button";
    const shapeButton = el("button", "sa-btn sa-btn-primary", COPY.shape);
    shapeButton.type = "button";
    actions.appendChild(helloButton);
    actions.appendChild(shapeButton);

    screen.appendChild(header);
    screen.appendChild(stage);
    screen.appendChild(card);
    screen.appendChild(actions);

    function drawMeter(state) {
        const path = pathOf(options.shapesUrl);
        const level = protectionOf(path, state.installSignature);
        meterPath.textContent = "GET " + path;
        meter.setAttribute("aria-label", level.sentence ?
            protectionLabel(level) + ". " + level.sentence :
            COPY.meterLabel + ": GET " + path);
        track.hidden = !level.sentence;
        note.hidden = !level.sentence;
        if (!level.sentence) {
            return;
        }
        const segments = [["API key", level.apiKey], ["Approov", level.approov], ["Signature", level.signature]];
        track.innerHTML = "";
        segments.forEach(([name, on]) => {
            const node = el("span", "sa-seg " + (on ? "sa-seg-on" : "sa-seg-off"));
            if (on) {
                node.innerHTML = TICK;
            }
            node.appendChild(document.createTextNode(name));
            track.appendChild(node);
        });
        note.textContent = level.sentence;
    }

    function drawStage(state) {
        const outcome = state.busy ? null : state.outcome;
        const graphic = outcome ? outcome.graphic : Graphic.IDLE;
        let text = null;
        if (state.busy) {
            text = COPY.loadingCaption(pathOf(state.busy === "hello" ? options.helloUrl : options.shapesUrl));
        } else if (!outcome) {
            text = COPY.idleCaption;
        }
        caption.hidden = text === null;
        caption.textContent = text || "";
        stage.classList.toggle("sa-stage-captioned", text !== null);

        const key = graphic + "|" + (outcome ? outcome.title : "");
        if (drawn.graphic === key) {
            return;
        }
        drawn.graphic = key;
        const svg = document.createElementNS(SVG, "svg");
        svg.setAttribute("viewBox", "0 0 160 160");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", graphicLabel(graphic, outcome));
        svg.innerHTML = GRAPHICS[graphic];
        if (SHAPE_GRAPHICS.indexOf(graphic) >= 0) {
            svg.setAttribute("class", "sa-enter");
        }
        stage.replaceChild(svg, graphicNode);
        graphicNode = svg;
    }

    function drawCard(state) {
        const outcome = state.outcome;
        if (!outcome) {
            card.hidden = true;
            return;
        }
        // the card stays as it is while the next request loads
        if (drawn.outcome === outcome) {
            return;
        }
        drawn.outcome = outcome;
        card.innerHTML = "";

        const meta = el("div", "sa-card-meta");
        const tone = outcome.tone === Tone.OK ? "ok" : outcome.tone === Tone.ERROR ? "error" : "network";
        meta.appendChild(el("span", "sa-pill sa-pill-" + tone, outcome.pill));
        if (outcome.code) {
            meta.appendChild(el("span", "sa-code", outcome.code));
        }
        card.appendChild(meta);
        card.appendChild(el("p", "sa-card-title", outcome.title));
        if (outcome.body) {
            card.appendChild(el("p", "sa-card-body", outcome.body));
        }
        if (outcome.hint) {
            const hint = el("div", "sa-hint");
            hint.appendChild(el("p", "sa-hint-label", COPY.hintLabel));
            hint.appendChild(el("p", "sa-hint-text", outcome.hint));
            card.appendChild(hint);
        }
        if (outcome.requestId) {
            const foot = el("div", "sa-card-foot");
            foot.appendChild(el("span", "sa-code", "Request " + outcome.requestId.slice(0, 8)));
            const copy = el("button", "sa-copy");
            copy.type = "button";
            copy.setAttribute("aria-label", COPY.copyLabel);
            copy.innerHTML = COPY_ICON;
            copy.onclick = () => copyRequestId(outcome.requestId);
            foot.appendChild(copy);
            card.appendChild(foot);
        }
        card.hidden = false;
        card.scrollTop = 0;
        card.classList.remove("sa-card-in");
        void card.offsetWidth;
        card.classList.add("sa-card-in");
    }

    function drawButtons(state) {
        [[helloButton, "hello"], [shapeButton, "shape"]].forEach(([button, kind]) => {
            let spinner = button.querySelector(".sa-spinner");
            const busy = state.busy === kind;
            if (busy && !spinner) {
                spinner = el("span", "sa-spinner");
                spinner.setAttribute("aria-hidden", "true");
                button.insertBefore(spinner, button.firstChild);
            } else if (!busy && spinner) {
                button.removeChild(spinner);
            }
            if (busy) {
                button.setAttribute("aria-busy", "true");
            } else {
                button.removeAttribute("aria-busy");
            }
        });
    }

    function draw(state) {
        drawMeter(state);
        drawStage(state);
        drawCard(state);
        drawButtons(state);
    }

    function showToast(text) {
        toast.textContent = text;
        if (systemShowsCopy()) {
            return;
        }
        toast.classList.add("sa-toast-on");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("sa-toast-on"), 2000);
    }

    function copyRequestId(id) {
        writeClipboard(id);
        console.log("Shapes request ID " + id);
        showToast(COPY.copied);
    }

    helloButton.onclick = () => startRequest("hello", options.helloUrl, options.send, options.abort);
    shapeButton.onclick = () => startRequest("shape", options.shapesUrl, options.send, options.abort);

    const stopTheme = followTheme();
    draw(getState());
    host.appendChild(screen);
    const stopDrawing = subscribe(draw);

    return () => {
        stopDrawing();
        stopTheme();
        clearTimeout(toastTimer);
        if (screen.parentNode) {
            screen.parentNode.removeChild(screen);
        }
    };
}
