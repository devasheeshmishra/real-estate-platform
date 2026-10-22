const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../server");

test("GET /api/leads rejects a non-numeric lead ID", async () => {
    const response = await request(app)
    .get("/api/leads/abc");

    assert.equal(response.status, 400);
});