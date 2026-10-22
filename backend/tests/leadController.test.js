
const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

const controllerPath = path.resolve(
    __dirname,
    "../controllers/leadController.js"
);
const servicePath = path.resolve(
    __dirname,
    "../services/leadService.js"
);

const serviceMocks = {
    getLeads: null,
    getLeadById: null,
    createLead: null,
    updateLead: null,
    deleteLead: null
};

const defaultServiceMocks = {
    getLeads: async () => {
        throw new Error("Unexpected service call");
    },
    getLeadById: async () => {
        throw new Error("Unexpected service call");
    },
    createLead: async () => {
        throw new Error("Unexpected service call");
    },
    updateLead: async () => {
        throw new Error("Unexpected service call");
    },
    deleteLead: async () => {
        throw new Error("Unexpected service call");
    }
};

Object.assign(serviceMocks, defaultServiceMocks);

const originalLoad = Module._load;

Module._load = function (request, parent, isMain) {
    if (
        parent &&
        path.resolve(parent.filename) === controllerPath &&
        request === "../services/leadService"
    ) {
        return Object.fromEntries(
            Object.keys(defaultServiceMocks).map((name) => [
                name,
                (...args) =>
                    (serviceMocks[name] || defaultServiceMocks[name])(
                        ...args
                    )
            ])
        );
    }

    return originalLoad.call(this, request, parent, isMain);
};

let controller;

try {
    delete require.cache[controllerPath];
    controller = require(controllerPath);
} finally {
    Module._load = originalLoad;
}

const makeResponse = () => ({
    statusCode: null,
    body: null,

    status(code) {
        this.statusCode = code;
        return this;
    },

    json(body) {
        this.body = body;
        return this;
    }
});

test("GET lead rejects a non-numeric ID", async () => {
    const req = { params: { id: "abc" } };
    const res = makeResponse();

    await controller.getLeadById(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.equal(
        res.body.message,
        "Lead ID must be a positive integer."
    );
});

test("PUT lead rejects a non-numeric ID", async () => {
    const req = {
        params: { id: "abc" },
        body: { status: "Follow-up" }
    };
    const res = makeResponse();

    await controller.updateLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.equal(
        res.body.message,
        "Lead ID must be a positive integer."
    );
});

test("DELETE lead rejects a non-numeric ID", async () => {
    const req = { params: { id: "abc" } };
    const res = makeResponse();

    await controller.deleteLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.equal(
        res.body.message,
        "Lead ID must be a positive integer."
    );
});

test("POST lead rejects an invalid phone number", async () => {
    const req = {
        body: {
            name: "Test Lead",
            phone: "12345",
            status: "New"
        }
    };
    const res = makeResponse();

    await controller.createLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.equal(
        res.body.message,
        "Phone must be a 10-digit number"
    );
});

test("PUT lead rejects an empty update", async () => {
    const req = {
        params: { id: "1" },
        body: {}
    };
    const res = makeResponse();

    await controller.updateLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.equal(
        res.body.message,
        "At least one field is required to update"
    );
});


test("GET leads returns HTTP 200 with pagination data", async () => {
    const expectedResult = {
        data: [
            {
                id: 1,
                name: "Ram Sharma",
                phone: "9876543210",
                status: "New"
            }
        ],
        pagination: {
            page: 1,
            limit: 100,
            totalRecords: 1,
            totalPages: 1
        }
    };

    serviceMocks.getLeads = async () => expectedResult;

    const req = { query: {} };
    const res = makeResponse();

    await controller.getLeads(req, res, assert.fail);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, expectedResult);
});

test("POST lead returns HTTP 201 when creation succeeds", async () => {
    const expectedLead = {
        id: 100,
        name: "Test Lead",
        phone: "9876543210",
        status: "New"
    };

    serviceMocks.createLead = async () => expectedLead;

    const req = {
        body: {
            name: "Test Lead",
            phone: "9876543210",
            status: "New"
        }
    };
    const res = makeResponse();

    await controller.createLead(req, res, assert.fail);

    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, expectedLead);
});

test("GET missing lead returns HTTP 404", async () => {
    serviceMocks.getLeadById = async () => null;

    const req = { params: { id: "999999" } };
    const res = makeResponse();

    await controller.getLeadById(req, res, assert.fail);

    assert.equal(res.statusCode, 404);
    assert.equal(res.body.message, "Lead not found.");
});

test("GET leads forwards service errors to Express", async () => {
    const expectedError = new Error("Simulated service failure");
    let forwardedError;

    serviceMocks.getLeads = async () => {
        throw expectedError;
    };

    const req = { query: {} };
    const res = makeResponse();

    await controller.getLeads(req, res, (error) => {
        forwardedError = error;
    });

    assert.equal(forwardedError, expectedError);
    assert.equal(res.statusCode, null);
    assert.equal(res.body, null);
});


test("PUT lead returns HTTP 200 when update succeeds", async () => {
    const expectedLead = {
        id: 100,
        name: "Test Lead",
        phone: "9876543210",
        status: "Follow-up"
    };

    serviceMocks.updateLead = async (id, data) => {
        assert.equal(id, 100);
        assert.deepEqual(data, {
            name: undefined,
            phone: undefined,
            status: "Follow-up"
        });
        return expectedLead;
    };

    const req = {
        params: { id: "100" },
        body: { status: "Follow-up" }
    };
    const res = makeResponse();

    await controller.updateLead(req, res, assert.fail);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, expectedLead);
});

test("DELETE lead returns HTTP 200 when deletion succeeds", async () => {
    const deletedLead = {
        id: 100,
        name: "Test Lead",
        phone: "9876543210",
        status: "New"
    };

    serviceMocks.deleteLead = async (id) => {
        assert.equal(id, 100);
        return deletedLead;
    };

    const req = { params: { id: "100" } };
    const res = makeResponse();

    await controller.deleteLead(req, res, assert.fail);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, {
        message: "Lead deleted successfully",
        lead: deletedLead
    });
});


test("PUT missing lead returns HTTP 404", async () => {
    serviceMocks.updateLead = async () => null;

    const req = {
        params: { id: "999999" },
        body: { status: "Follow-up" }
    };

    const res = makeResponse();

    await controller.updateLead(req, res, assert.fail);

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, {
        message: "Lead not found."
    });
});


test("DELETE missing lead returns HTTP 404", async () => {
    serviceMocks.deleteLead = async () => null;

    const req = {
        params: { id: "999999" }
    };

    const res = makeResponse();

    await controller.deleteLead(req, res, assert.fail);

    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, {
        message: "Lead not found."
    });
});


test("POST lead rejects an invalid status", async () => {
    const req = {
        body: {
            name: "Test Lead",
            phone: "9876543210",
            status: "Pending"
        }
    };

    const res = makeResponse();

    await controller.createLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Invalid status."
    });
});


test("POST lead rejects a blank name", async () => {
    const req = {
        body: {
            name: "   ",
            phone: "9876543210",
            status: "New"
        }
    };

    const res = makeResponse();

    await controller.createLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Name cannot be empty"
    });
});


test("POST lead rejects a phone number with fewer than 10 digits", async () => {
    const req = {
        body: {
            name: "Test Lead",
            phone: "12345",
            status: "New"
        }
    };

    const res = makeResponse();

    await controller.createLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Phone must be a 10-digit number"
    });
});


test("PUT lead rejects an invalid status", async () => {
    const req = {
        params: { id: "100" },
        body: { status: "Pending" }
    };

    const res = makeResponse();

    await controller.updateLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Invalid status."
    });
});


test("PUT lead rejects a blank name", async () => {
    const req = {
        params: { id: "100" },
        body: { name: "   " }
    };

    const res = makeResponse();

    await controller.updateLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Name cannot be empty"
    });
});


test("PUT lead rejects an invalid phone number", async () => {
    const req = {
        params: { id: "100" },
        body: { phone: "12345" }
    };

    const res = makeResponse();

    await controller.updateLead(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Phone must be a 10-digit number"
    });
});


test("GET leads rejects a page number of zero", async () => {
    const req = {
        query: { page: "0" }
    };

    const res = makeResponse();

    await controller.getLeads(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Page must be a positive integer"
    });
});


test("GET leads rejects a limit greater than 100", async () => {
    const req = {
        query: { limit: "101" }
    };

    const res = makeResponse();

    await controller.getLeads(req, res, assert.fail);

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
        message: "Limit must be a positive integer or less than or equal to 100"
    });
});

test("GET leads forwards an invalid sort field error to Express", async () => {
    const expectedError = Object.assign(
        new Error("Invalid sort field."),
        { statusCode: 400 }
    );

    serviceMocks.getLeads = async () => {
        throw expectedError;
    };

    const req = {
        query: { sort: "invalidField" }
    };

    const res = makeResponse();
    let forwardedError;

    await controller.getLeads(req, res, (error) => {
        forwardedError = error;
    });

    assert.equal(forwardedError, expectedError);
});
