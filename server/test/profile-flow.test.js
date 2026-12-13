import assert from "node:assert/strict";
import test from "node:test";
import { createTestUser, requestJson } from "../test-support/helpers.js";

test("profile returns the authenticated account and persisted dashboard data", async (t) => {
  const account = await createTestUser(t);

  const initialProfile = await requestJson("/api/profile", { token: account.token });
  assert.equal(initialProfile.response.status, 200);
  assert.equal(initialProfile.data.user.name, "Integration Test User");
  assert.equal(initialProfile.data.user.email, account.email);

  const state = {
    applicationBoard: { "test-job": { title: "Test role", status: "Saved" } },
    learningProgress: { Python: 3 },
  };
  const save = await requestJson("/api/dashboard-state", {
    method: "PUT",
    token: account.token,
    body: state,
  });
  assert.equal(save.response.status, 200, save.data.message);
  assert.equal(save.data.saved, true);

  const reloadedProfile = await requestJson("/api/profile", { token: account.token });
  assert.equal(reloadedProfile.response.status, 200);
  assert.deepEqual(reloadedProfile.data.dashboardState.applicationBoard, state.applicationBoard);
  assert.deepEqual(reloadedProfile.data.dashboardState.learningProgress, state.learningProgress);
});

test("profile edits persist per account and reject invalid list values", async (t) => {
  const account = await createTestUser(t);
  const otherAccount = await createTestUser(t);
  const profileUpdate = {
    name: "Avery Smith",
    title: "Backend Engineer",
    headline: "Python engineer building reliable APIs",
    summary: "Experienced with Python, SQL, and production services.",
    targetRole: "Senior Backend Engineer",
    interests: ["Python", "Distributed systems"],
    portfolio: ["https://example.com/portfolio"],
  };

  const save = await requestJson("/api/profile", {
    method: "PUT",
    token: account.token,
    body: profileUpdate,
  });
  assert.equal(save.response.status, 200, save.data.message);

  const savedProfile = await requestJson("/api/profile", { token: account.token });
  assert.equal(savedProfile.data.user.name, profileUpdate.name);
  assert.equal(savedProfile.data.user.title, profileUpdate.title);
  assert.equal(savedProfile.data.resumeEditor.headline, profileUpdate.headline);
  assert.equal(savedProfile.data.resumeEditor.summary, profileUpdate.summary);
  assert.equal(savedProfile.data.resumeEditor.targetRole, profileUpdate.targetRole);
  assert.deepEqual(savedProfile.data.interests, profileUpdate.interests);
  assert.deepEqual(savedProfile.data.portfolio, profileUpdate.portfolio);

  const isolatedProfile = await requestJson("/api/profile", { token: otherAccount.token });
  assert.equal(isolatedProfile.data.user.name, "Integration Test User");
  assert.deepEqual(isolatedProfile.data.interests, []);

  const invalidSave = await requestJson("/api/profile", {
    method: "PUT",
    token: account.token,
    body: { interests: [{ injected: "value" }] },
  });
  assert.equal(invalidSave.response.status, 400);
});
