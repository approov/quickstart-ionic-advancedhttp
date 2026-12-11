// The three demos share the files in src/shapes. The tests run each copy.

import { readFileSync } from "node:fs";

export const DEMOS = ["cap-angular", "cap-react", "cap-vue"];

const folder = (demo) => new URL(`../${demo}/src/shapes/`, import.meta.url);

// Imports src/shapes/<file> of one demo
export function load(demo, file) {
    return import(new URL(file, folder(demo)).href);
}

// The text of src/shapes/<file> of one demo
export function read(demo, file) {
    return readFileSync(new URL(file, folder(demo)), "utf8");
}
