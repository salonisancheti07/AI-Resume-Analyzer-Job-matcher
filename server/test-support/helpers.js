import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { User } from "../src/models/User.js";

dotenv.config({ path: ".env" });

export const apiBase = process.env.TEST_API_BASE_URL || "http://127.0.0.1:5000";

export async function requestJson(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";

  const response = await fetch(`${apiBase}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { response, data: await response.json() };
}

export async function createTestUser(testContext) {
  const id = randomUUID();
  const email = `audit-${id}@example.invalid`;
  const password = `Audit-${id}!9`;

  testContext.after(async () => {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is required to clean up integration test data");
    }
    await mongoose.connect(process.env.MONGODB_URI);
    await User.deleteOne({ email });
    await mongoose.disconnect();
  });

  const { response, data } = await requestJson("/api/auth/signup", {
    method: "POST",
    body: { name: "Integration Test User", email, password },
  });
  assert.equal(response.status, 200, data.message);
  assert.ok(data.token);
  return { email, password, token: data.token, user: data.user };
}
