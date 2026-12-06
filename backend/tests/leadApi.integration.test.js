
require("dotenv").config();

const testDatabaseUrl =
    "postgresql://" +
    encodeURIComponent(process.env.DB_USER) +
    ":" +
    encodeURIComponent(process.env.DB_PASSWORD) +
    "@" +
    process.env.DB_HOST +
    ":" +
    process.env.DB_PORT +
    "/real_estate_platform_test";

process.env.DATABASE_URL = testDatabaseUrl;

const test = require("node:test");
const assert = require("node:assert/strict");
const { randomInt } = require("node:crypto");
const request = require("supertest");

const app = require("../server");
const prisma = require("../prismaClient");

// Store IDs so test data can be cleaned up.
const createdLeadIds = [];

test("Integration tests connect to the test database", async () => {
    const result = await prisma.$queryRaw`
        SELECT current_database() AS database_name
    `;

    assert.equal(
        result[0].database_name,
        "real_estate_platform_test"
    );
});

test("GET /api/leads rejects a non-numeric lead ID", async () => {
    const response = await request(app).get("/api/leads/abc");

    assert.equal(response.status, 400);
});

test("Complete lead API lifecycle", async () => {
    // Generate unique 10-digit phone numbers.
    const phoneA = String(randomInt(1000000000, 9999999999));
    const phoneB = String(randomInt(1000000000, 9999999999));

    // 1. CREATE LEAD A
    const createResponse = await request(app)
        .post("/api/leads")
        .send({
            name: "Integration Test Lead A",
            phone: phoneA,
            status: "New"
        });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.name, "Integration Test Lead A");
    assert.equal(createResponse.body.phone, phoneA);
    assert.equal(createResponse.body.status, "New");

    const leadAId = createResponse.body.id;
    createdLeadIds.push(leadAId);

    // 2. GET LEAD A
    const getResponse = await request(app)
        .get(`/api/leads/${leadAId}`);

    assert.equal(getResponse.status, 200);
    assert.equal(getResponse.body.id, leadAId);
    assert.equal(getResponse.body.name, "Integration Test Lead A");

    // 3. UPDATE LEAD A STATUS
    const updateResponse = await request(app)
        .put(`/api/leads/${leadAId}`)
        .send({
            status: "Follow-up"
        });

    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.status, "Follow-up");

    // 4. VERIFY AUDIT HISTORY
    const historyResponse = await request(app)
        .get(`/api/leads/${leadAId}`);

    assert.equal(historyResponse.status, 200);
    assert.equal(historyResponse.body.status, "Follow-up");

    assert.equal(
        historyResponse.body.lead_audit_logs.length,
        1
    );

    assert.equal(
        historyResponse.body.lead_audit_logs[0].old_status,
        "New"
    );

    assert.equal(
        historyResponse.body.lead_audit_logs[0].new_status,
        "Follow-up"
    );

    // 5. CREATE LEAD B FOR DELETE TEST
    const secondCreateResponse = await request(app)
        .post("/api/leads")
        .send({
            name: "Integration Test Lead B",
            phone: phoneB,
            status: "New"
        });

    assert.equal(secondCreateResponse.status, 201);

    const leadBId = secondCreateResponse.body.id;
    createdLeadIds.push(leadBId);

    // 6. DELETE LEAD B (no audit history)
    const deleteResponse = await request(app)
        .delete(`/api/leads/${leadBId}`);

    assert.equal(deleteResponse.status, 200);
    assert.equal(deleteResponse.body.lead.id, leadBId);
    assert.equal(
        deleteResponse.body.message,
        "Lead deleted successfully"
    );

    // 7. CONFIRM LEAD B NO LONGER EXISTS
    const deletedLeadResponse = await request(app)
        .get(`/api/leads/${leadBId}`);

    assert.equal(deletedLeadResponse.status, 404);
});

// Clean up test records, including audit records, after tests.
test.after(async () => {
    try {
        if (createdLeadIds.length > 0) {
            await prisma.lead_audit_logs.deleteMany({
                where: {
                    lead_id: {
                        in: createdLeadIds
                    }
                }
            });

            await prisma.leads.deleteMany({
                where: {
                    id: {
                        in: createdLeadIds
                    }
                }
            });
        }
    } finally {
        await prisma.$disconnect();
    }
});
