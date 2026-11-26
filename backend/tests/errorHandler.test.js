const test = require("node:test");
const assert = require("node:assert/strict");
const errorHandler = require("../middleware/errorHandler");

test("duplicate phone errors return HTTP 409", () => {
    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };

    errorHandler(
        { code: "P2002", message: "Unique constraint failed" },
        {},
        response,
        () => assert.fail("next should not be called")
    );

    assert.equal(response.statusCode, 409);
    assert.deepEqual(response.body, {
        message: "A lead with this phone number already exists.",
    });
});