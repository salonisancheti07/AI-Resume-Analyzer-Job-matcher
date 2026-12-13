import assert from "node:assert/strict";
import test from "node:test";
import { apiBase, createTestUser, requestJson } from "../test-support/helpers.js";

test("signup, login, and protected profile access work end to end", async (t) => {
  const account = await createTestUser(t);

  const me = await requestJson("/api/auth/me", { token: account.token });
  assert.equal(me.response.status, 200);
  assert.equal(me.data.user.email, account.email);

  const login = await requestJson("/api/auth/login", {
    method: "POST",
    body: { email: account.email, password: account.password },
  });
  assert.equal(login.response.status, 200, login.data.message);
  assert.equal(login.data.user._id, account.user._id);

  const wrongPassword = await requestJson("/api/auth/login", {
    method: "POST",
    body: { email: account.email, password: "incorrect-password" },
  });
  assert.equal(wrongPassword.response.status, 401);

  const anonymousProfile = await fetch(`${apiBase}/api/profile`);
  assert.equal(anonymousProfile.status, 401);
});
