
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    validateCreateLead,
    validateUpdateLead
} = require("../validators/leadValidator");

// CREATE LEAD TESTS

test("valid lead data passes validation", () => {
    assert.equal(
        validateCreateLead({
            name: "Test Lead",
            phone: "9876543210",
            status: "New"
        }),
        null
    );
});

test("blank lead name is rejected", () => {
    assert.equal(
        validateCreateLead({
            name: "   ",
            phone: "9876543210",
            status: "New"
        }),
        "Name cannot be empty"
    );
});

test("invalid phone number is rejected", () => {
    assert.equal(
        validateCreateLead({
            name: "Test Lead",
            phone: "12345",
            status: "New"
        }),
        "Phone must be a 10-digit number"
    );
});

test("invalid status is rejected", () => {
    assert.equal(
        validateCreateLead({
            name: "Test Lead",
            phone: "9876543210",
            status: "Pending"
        }),
        "Invalid status."
    );
});

// UPDATE LEAD TESTS

test("valid partial update passes validation", () => {
    assert.equal(
        validateUpdateLead({
            status: "Follow-up"
        }),
        null
    );
});

test("empty update is rejected", () => {
    assert.equal(
        validateUpdateLead({}),
        "At least one field is required to update"
    );
});

test("null name is rejected", () => {
    assert.equal(
        validateUpdateLead({
            name: null
        }),
        "Name cannot be empty"
    );
});

test("invalid update phone is rejected", () => {
    assert.equal(
        validateUpdateLead({
            phone: "12345"
        }),
        "Phone must be a 10-digit number"
    );
});

test("invalid update status is rejected", () => {
    assert.equal(
        validateUpdateLead({
            status: "Pending"
        }),
        "Invalid status."
    );
});
