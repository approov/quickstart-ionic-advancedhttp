// The files in src/shapes must be the same in every demo. Run from demos with:
// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test test

import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { DEMOS, read } from "./demos.mjs";

const files = readdirSync(new URL("../cap-angular/src/shapes/", import.meta.url)).sort();

test("every demo has the same src/shapes files", () => {
    for (const demo of DEMOS) {
        const theirs = readdirSync(new URL(`../${demo}/src/shapes/`, import.meta.url)).sort();
        assert.deepEqual(theirs, files, demo);
        for (const file of files) {
            assert.equal(read(demo, file), read("cap-angular", file), `${demo}/src/shapes/${file}`);
        }
    }
});
