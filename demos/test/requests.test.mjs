// Tests for src/shapes/requests.js in each demo. Run from demos with:
// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test test

import test from "node:test";
import assert from "node:assert/strict";
import { DEMOS, load } from "./demos.mjs";

// Fake timers for every test, so no real 15 second timer keeps Node waiting
test.mock.timers.enable({ apis: ["setTimeout"] });

for (const demo of DEMOS) {
    const requests = await load(demo, "requests.js");

    const SHAPES_URL = "https://shapes.approov.io/v3/shapes";

    // A stand-in for the plugin: keeps each request so the test can answer it
    const fakePlugin = () => {
        const sent = [];
        const aborted = [];
        return {
            sent,
            aborted,
            send: (url, done) => {
                sent.push({ url, done });
                return sent.length;
            },
            abort: (id) => aborted.push(id)
        };
    };

    test(`${demo}: a result arrives, is logged and clears busy`, () => {
        const lines = [];
        requests.reset((line) => lines.push(line));
        const plugin = fakePlugin();
        assert.equal(requests.startRequest("shape", SHAPES_URL, plugin.send, plugin.abort), true);
        assert.equal(requests.getState().busy, "shape");
        plugin.sent[0].done({ status: 200, data: JSON.stringify({ shape: "Circle", status: "ok" }), headers: { "x-request-id": "abc" } });
        const state = requests.getState();
        assert.equal(state.busy, null);
        assert.equal(state.outcome.title, "Circle");
        assert.deepEqual(lines, ["Shapes GET /v3/shapes 200 - abc"]);
    });

    test(`${demo}: taps while a request is in flight are ignored`, () => {
        requests.reset(() => {});
        const plugin = fakePlugin();
        assert.equal(requests.startRequest("shape", SHAPES_URL, plugin.send, plugin.abort), true);
        assert.equal(requests.startRequest("hello", "https://shapes.approov.io/hello", plugin.send, plugin.abort), false);
        assert.equal(requests.startRequest("shape", SHAPES_URL, plugin.send, plugin.abort), false);
        assert.equal(plugin.sent.length, 1);
        plugin.sent[0].done({ status: -3, error: "Host could not be resolved" });
        assert.equal(requests.startRequest("hello", "https://shapes.approov.io/hello", plugin.send, plugin.abort), true);
        assert.equal(plugin.sent.length, 2);
    });

    test(`${demo}: after 15 seconds the request is aborted and shows the timeout`, () => {
        const lines = [];
        requests.reset((line) => lines.push(line));
        const plugin = fakePlugin();
        requests.startRequest("shape", SHAPES_URL, plugin.send, plugin.abort);
        test.mock.timers.tick(14999);
        assert.equal(requests.getState().busy, "shape");
        test.mock.timers.tick(1);
        const state = requests.getState();
        assert.equal(state.busy, null);
        assert.equal(state.outcome.body, "The request timed out after 15 seconds.");
        assert.deepEqual(plugin.aborted, [1]);
        // the late answer, for example the plugin's "aborted" failure, changes nothing
        plugin.sent[0].done({ status: -8, error: "Request was aborted" });
        assert.equal(requests.getState().outcome.body, "The request timed out after 15 seconds.");
        assert.deepEqual(lines, ["Shapes GET /v3/shapes no-response - -"]);
    });

    test(`${demo}: a result before the timeout cancels the timer`, () => {
        requests.reset(() => {});
        const plugin = fakePlugin();
        requests.startRequest("hello", "https://shapes.approov.io/hello", plugin.send, plugin.abort);
        test.mock.timers.tick(5000);
        plugin.sent[0].done({ status: 200, data: "Hello" });
        test.mock.timers.tick(20000);
        assert.equal(requests.getState().outcome.title, "Connected");
        assert.deepEqual(plugin.aborted, []);
    });

    test(`${demo}: only a shape response changes the install signature`, () => {
        requests.reset(() => {});
        const plugin = fakePlugin();
        requests.startRequest("shape", SHAPES_URL, plugin.send, plugin.abort);
        plugin.sent[0].done({ status: 200, data: JSON.stringify({ shape: "Square", message_signature: { install: "valid" } }) });
        assert.equal(requests.getState().installSignature, "valid");
        requests.startRequest("shape", SHAPES_URL, plugin.send, plugin.abort);
        plugin.sent[1].done({ status: 400, error: JSON.stringify({ error: { code: "signature_invalid" } }) });
        assert.equal(requests.getState().installSignature, "valid");
        requests.startRequest("hello", "https://shapes.approov.io/hello", plugin.send, plugin.abort);
        plugin.sent[2].done({ status: 200, data: "Hello" });
        assert.equal(requests.getState().installSignature, "valid");
    });

    test(`${demo}: a listener that subscribes later sees the request in flight and its result`, () => {
        requests.reset(() => {});
        const plugin = fakePlugin();
        requests.startRequest("shape", SHAPES_URL, plugin.send, plugin.abort);
        // a screen drawn again mid-request reads the state, then subscribes
        assert.equal(requests.getState().busy, "shape");
        const seen = [];
        const stop = requests.subscribe((state) => seen.push(state.outcome && state.outcome.title));
        plugin.sent[0].done({ status: 200, data: JSON.stringify({ shape: "Rectangle" }) });
        assert.deepEqual(seen, ["Rectangle"]);
        stop();
    });

    test(`${demo}: a send that throws shows No response`, () => {
        requests.reset(() => {});
        requests.startRequest("shape", SHAPES_URL, () => { throw new Error("plugin missing"); }, () => {});
        const state = requests.getState();
        assert.equal(state.busy, null);
        assert.equal(state.outcome.pill, "No response");
        assert.equal(state.outcome.body, "plugin missing");
    });
}
