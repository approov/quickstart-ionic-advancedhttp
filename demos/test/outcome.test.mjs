// Tests for src/shapes/outcome.js in each demo. Run from demos with:
// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test test

import test from "node:test";
import assert from "node:assert/strict";
import { DEMOS, load } from "./demos.mjs";

for (const demo of DEMOS) {
    const o = await load(demo, "outcome.js");

    const errorBody = (code, reason, hint, requestId) =>
        JSON.stringify({ error: { stage: "approov", code, reason, hint, request_id: requestId } });

    test(`${demo}: pathOf drops the host, query and trailing slash`, () => {
        assert.equal(o.pathOf("https://shapes.approov.io/v3/shapes/"), "/v3/shapes");
        assert.equal(o.pathOf("https://shapes.approov.io/v1/shapes?x=1"), "/v1/shapes");
        assert.equal(o.pathOf("http://10.0.2.2:8077/v5/shapes"), "/v5/shapes");
        assert.equal(o.pathOf("https://shapes.approov.io"), "/");
    });

    test(`${demo}: hello 2xx is Connected, whatever the body`, () => {
        const r = o.fromResponse(true, 200, "Hello, World!", "abc");
        assert.equal(r.graphic, o.Graphic.HELLO);
        assert.equal(r.pill, "200");
        assert.equal(r.tone, o.Tone.OK);
        assert.equal(r.title, "Connected");
        assert.equal(r.body, "The app reached shapes.approov.io.");
        assert.equal(r.requestId, "abc");
        assert.equal(r.isShape, false);
    });

    test(`${demo}: a shape shows its name and the server's status`, () => {
        const body = JSON.stringify({ shape: "Circle", status: "Circle (approoved and api key valid)" });
        const r = o.fromResponse(false, 200, body, null);
        assert.equal(r.graphic, o.Graphic.CIRCLE);
        assert.equal(r.title, "Circle");
        assert.equal(r.body, "Circle (approoved and api key valid)");
        assert.equal(r.isShape, true);
        assert.equal(r.requestId, null);
        assert.equal(r.installSignature, null);
    });

    test(`${demo}: a v5 shape carries message_signature.install`, () => {
        const body = JSON.stringify({ shape: "Triangle", status: "ok", message_signature: { install: "valid" } });
        const r = o.fromResponse(false, 200, body, "id-1");
        assert.equal(r.graphic, o.Graphic.TRIANGLE);
        assert.equal(r.installSignature, "valid");
    });

    test(`${demo}: an unknown shape shows the value as sent`, () => {
        const r = o.fromResponse(false, 200, JSON.stringify({ shape: "Hexagon" }), null);
        assert.equal(r.graphic, o.Graphic.IDLE);
        assert.equal(r.title, "Hexagon");
        assert.equal(r.body, "Unknown shape");
        assert.equal(r.tone, o.Tone.OK);
    });

    test(`${demo}: a 4xx with an error object shows reason, code, hint and request ID`, () => {
        const body = errorBody("token_missing", "the request has no Approov-Token header", "Add the token.", "6e91b433-a320");
        const r = o.fromResponse(false, 400, body, "header-id");
        assert.equal(r.graphic, o.Graphic.REJECTED);
        assert.equal(r.pill, "400");
        assert.equal(r.tone, o.Tone.ERROR);
        assert.equal(r.code, "token_missing");
        assert.equal(r.title, "The request has no Approov-Token header");
        assert.equal(r.hint, "Add the token.");
        assert.equal(r.requestId, "6e91b433-a320");
        assert.equal(o.logLine("/v3/shapes", r), "Shapes GET /v3/shapes 400 token_missing 6e91b433-a320");
    });

    test(`${demo}: a 4xx without an error object uses status, else Request rejected`, () => {
        const withStatus = o.fromResponse(false, 401, JSON.stringify({ status: "invalid api key" }), null);
        assert.equal(withStatus.title, "invalid api key");
        assert.match(withStatus.hint, /^Check that the URL is https:\/\/shapes.approov.io/);
        const notJson = o.fromResponse(false, 403, "<html>Forbidden</html>", "req-9");
        assert.equal(notJson.title, "Request rejected");
        assert.equal(notJson.code, null);
        assert.equal(notJson.requestId, "req-9");
    });

    test(`${demo}: a 5xx is The server failed`, () => {
        const r = o.fromResponse(false, 502, "Bad gateway", null);
        assert.equal(r.title, "The server failed");
        assert.equal(r.hint, "Try again. If it keeps failing, send the request ID to Approov support.");
        assert.equal(o.logLine("/v1/shapes", r), "Shapes GET /v1/shapes 502 - -");
    });

    test(`${demo}: plugin responses read the body from data or error, and the request ID header in any case`, () => {
        const ok = o.fromPluginResponse(false, {
            status: 200, data: JSON.stringify({ shape: "Square", status: "s" }), headers: { "x-request-id": "r1" }
        });
        assert.equal(ok.title, "Square");
        assert.equal(ok.requestId, "r1");
        const rejected = o.fromPluginResponse(false, {
            status: 400, error: errorBody("api_key_invalid", "the API key is wrong", "Check the key.", null),
            headers: { "X-Request-ID": "r2" }
        });
        assert.equal(rejected.code, "api_key_invalid");
        assert.equal(rejected.requestId, "r2");
    });

    test(`${demo}: network failures are No response with the plugin's message`, () => {
        const r = o.fromPluginResponse(false, { status: -3, error: "Host could not be resolved: shapes.example" });
        assert.equal(r.graphic, o.Graphic.OFFLINE);
        assert.equal(r.pill, "No response");
        assert.equal(r.tone, o.Tone.NETWORK);
        assert.equal(r.title, "Couldn't reach the server");
        assert.equal(r.body, "Host could not be resolved: shapes.example");
        assert.equal(o.logLine("/v1/shapes", r), "Shapes GET /v1/shapes no-response - -");
    });

    test(`${demo}: the timeout says 15 seconds`, () => {
        const r = o.fromTimeout();
        assert.equal(r.pill, "No response");
        assert.equal(r.body, "The request timed out after 15 seconds.");
        assert.equal(o.TIMEOUT_MS, 15000);
    });

    test(`${demo}: an Approov rejection is Not sent with the ARC and reasons (Android message)`, () => {
        const message = "Approov header substitution for Api-Key: REJECTED: ARCABC123 Rooted device";
        const r = o.fromFailure(-1, message);
        assert.equal(r.pill, "Not sent");
        assert.equal(r.tone, o.Tone.ERROR);
        assert.equal(r.graphic, o.Graphic.REJECTED);
        assert.equal(r.title, "The device failed Approov's checks");
        assert.equal(r.body, message);
        assert.equal(r.hint, "ARC: ARCABC123. Rejection reasons: Rooted device. Send the ARC to Approov support to find out why.");
        assert.equal(o.logLine("/v1/shapes", r), "Shapes GET /v1/shapes not-sent - -");
    });

    test(`${demo}: an Approov rejection without reasons leaves them out (iOS message)`, () => {
        const r = o.fromFailure(-1, "Approov header substitution rejection ARCXYZ (null)");
        assert.equal(r.hint, "ARC: ARCXYZ. Send the ARC to Approov support to find out why.");
    });

    test(`${demo}: an Approov networking error is Not sent, network`, () => {
        const android = o.fromFailure(-1, "Approov token fetch for shapes.approov.io: NO_NETWORK");
        const ios = o.fromFailure(-1, "Approov token fetch network error: NoNetwork");
        [android, ios].forEach((r) => {
            assert.equal(r.pill, "Not sent");
            assert.equal(r.tone, o.Tone.NETWORK);
            assert.equal(r.graphic, o.Graphic.OFFLINE);
            assert.equal(r.title, "Approov couldn't reach its service");
            assert.equal(r.hint, "Check that the device is online, then try again.");
        });
    });

    test(`${demo}: any other Approov error is a set-up problem`, () => {
        const r = o.fromFailure(-1, "Approov token fetch for shapes.approov.io: BAD_URL");
        assert.equal(r.pill, "Not sent");
        assert.equal(r.title, "Approov isn't set up correctly");
        assert.match(r.hint, /config string/);
    });

    test(`${demo}: a TLS failure is the pinning state`, () => {
        const r = o.fromPluginResponse(false, { status: -2, error: "TLS connection could not be established: x" });
        assert.equal(r.pill, "Not sent");
        assert.equal(r.title, "The connection failed Approov's pinning check");
        assert.match(r.hint, /^A proxy such as Charles or mitmproxy/);
        assert.equal(r.requestId, null);
    });
}
