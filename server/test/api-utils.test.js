import assert from "node:assert/strict";
import test from "node:test";
import { pageOptions } from "../src/utils/api.js";
import { hashToken, randomToken } from "../src/utils/tokens.js";

test("pageOptions clamps pagination inputs", () => {
  assert.deepEqual(pageOptions({ page: "-2", limit: "300" }), { page: 1, limit: 50, skip: 0 });
  assert.deepEqual(pageOptions({ page: "3", limit: "5" }), { page: 3, limit: 5, skip: 10 });
});

test("token helpers generate opaque and hashed token material", () => {
  const token = randomToken();
  assert.equal(token.length, 64);
  assert.notEqual(hashToken(token), token);
  assert.equal(hashToken(token), hashToken(token));
});
