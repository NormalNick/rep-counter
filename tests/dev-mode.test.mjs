import { test } from "node:test";
import assert from "node:assert/strict";
import "../dev-mode.js";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const { devModeOn } = globalThis;

test("?dev=1 turns developer mode on", () => {
  assert.equal(devModeOn("?dev=1", null), true);
});

test("?dev=0 turns it off, even when it was saved on", () => {
  assert.equal(devModeOn("?dev=0", "1"), false);
});

test("no parameter keeps the saved value", () => {
  assert.equal(devModeOn("", "1"), true);
  assert.equal(devModeOn("", "0"), false);
  assert.equal(devModeOn("", null), false);
});

test("any other value keeps the saved value", () => {
  assert.equal(devModeOn("?dev=yes", "1"), true);
  assert.equal(devModeOn("?x=1", null), false);
});

test("with storage blocked, ?dev=1 still turns developer mode on", () => {
  const classes = new Set();
  const blocked = () => { throw new Error("SecurityError"); };
  runInNewContext(readFileSync(new URL("../dev-mode.js", import.meta.url), "utf8"), {
    URLSearchParams, location: { search: "?dev=1" }, localStorage: { getItem: blocked, setItem: blocked },
    document: { documentElement: { classList: { toggle: (c, on) => on ? classes.add(c) : classes.delete(c) } } },
  });
  assert.ok(classes.has("dev"));
});
