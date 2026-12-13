import assert from "node:assert/strict";
import test from "node:test";
import { createTestUser, requestJson } from "../test-support/helpers.js";

test("dashboard updates require authentication and preserve saved state", async (t) => {
  const account = await createTestUser(t);
  const update = {
    hiddenNotifications: ["test-notification"],
    analyzerHistory: [{ id: "test-analysis", score: 87 }],
  };

  const anonymousUpdate = await requestJson("/api/dashboard-state", {
    method: "PUT",
    body: update,
  });
  assert.equal(anonymousUpdate.response.status, 401);

  const authenticatedUpdate = await requestJson("/api/dashboard-state", {
    method: "PUT",
    token: account.token,
    body: update,
  });
  assert.equal(authenticatedUpdate.response.status, 200);

  const login = await requestJson("/api/auth/login", {
    method: "POST",
    body: { email: account.email, password: account.password },
  });
  assert.equal(login.response.status, 200);

  const persistedProfile = await requestJson("/api/profile", { token: login.data.token });
  assert.equal(persistedProfile.response.status, 200);
  assert.deepEqual(persistedProfile.data.dashboardState.hiddenNotifications, update.hiddenNotifications);
  assert.deepEqual(persistedProfile.data.dashboardState.analyzerHistory, update.analyzerHistory);
});
