const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");


const mockPrisma = {
    lastFindManyArgs: null,
    lastCountArgs: null,
    lastFindUniqueArgs: null,
    lastCreateArgs: null,
    lastUpdateArgs: null,
    existingLead: null,
    lastAuditLogCreateArgs: null,
    lastDeleteArgs: null,

    leads: {
        findMany: async (args) => {
            mockPrisma.lastFindManyArgs = args;
            return [];
        },

        count: async (args) => {
            mockPrisma.lastCountArgs = args;
            return 25;
        },

        findUnique: async (args) => {
            mockPrisma.lastFindUniqueArgs = args;

            if (args.where.id !== undefined && mockPrisma.existingLead) {
                return mockPrisma.existingLead;
            }

            return mockPrisma.findUniqueResult;
        },
        create: async (args) => {
            mockPrisma.lastCreateArgs = args;
            return { id: 100, ...args.data };
        },

        update: async (args) => {
            mockPrisma.lastUpdateArgs = args;
            return { id: args.where.id, ...args.data };
        },
        delete: async (args) => {
            mockPrisma.lastDeleteArgs = args;
            return { id: args.where.id };
        },
    },
    lead_audit_logs: {
        create: async (args) => {
            mockPrisma.lastAuditLogCreateArgs = args;
            return { id: 200, ...args.data };
        },
    },
    $transaction: async (callback) => callback(mockPrisma),
};

const originalLoad = Module._load;
const prismaClientPath = require.resolve("../prismaClient");

Module._load = function (request, parent, isMain) {
    if (
        parent &&
        parent.filename === require.resolve("../services/leadService") &&
        request === "../prismaClient"
    ) {
        return mockPrisma;
    }

    return originalLoad.call(this, request, parent, isMain);
};

let leadService;

try {
    leadService = require("../services/leadService");
} finally {
    Module._load = originalLoad;
}

test("getLeads rejects an invalid sort field", async () => {
    await assert.rejects(
        leadService.getLeads({ sort: "invalidField" }),
        (error) => {
            assert.equal(error.message, "Invalid sort field.");
            assert.equal(error.statusCode, 400);
            return true;
        }
    );
});

test("getLeads rejects an invalid sort order", async () => {
    await assert.rejects(
        leadService.getLeads({ order: "invalid" }),
        (error) => {
            assert.equal(error.message, "Invalid sort order.");
            assert.equal(error.statusCode, 400);
            return true;
        }
    );
});

test("getLeads builds the correct filters, sorting, and pagination query", async () => {
    await leadService.getLeads({
        status: "Follow-up",
        search: "Rahul",
        page: 2,
        limit: 10,
        sort: "name",
        order: "desc",
    });

    assert.deepEqual(mockPrisma.lastFindManyArgs, {
        where: {
            status: {
                equals: "Follow-up",
                mode: "insensitive",
            },
            OR: [
                {
                    name: {
                        contains: "Rahul",
                        mode: "insensitive",
                    },
                },
                {
                    phone: {
                        contains: "Rahul",
                    },
                },
            ],
        },
        skip: 10,
        take: 10,
        orderBy: [
            { name: "desc" },
            { id: "desc" }
        ],
    });

    assert.deepEqual(mockPrisma.lastCountArgs, {
        where: mockPrisma.lastFindManyArgs.where,
    });
});

test("getLeads returns correct pagination metadata", async () => {
    const result = await leadService.getLeads({
        page: 2,
        limit: 10,
    });

    assert.deepEqual(result, {
        data: [],
        pagination: {
            page: 2,
            limit: 10,
            totalRecords: 25,
            totalPages: 3,
        },
    });
});

test("getLeads uses the correct default options", async () => {
    await leadService.getLeads({});

    assert.deepEqual(mockPrisma.lastFindManyArgs, {
        where: {},
        skip: 0,
        take: 100,
        orderBy: [
            {
                created_at: "desc"
            },
            {
                id: "desc"
            }
        ],
    });

    assert.deepEqual(mockPrisma.lastCountArgs, {
        where: {},
    });
});

test("getLeadById queries by ID and includes ordered audit history", async () => {
    await leadService.getLeadById(7);

    assert.deepEqual(mockPrisma.lastFindUniqueArgs, {
        where: { id: 7 },
        include: {
            lead_audit_logs: {
                orderBy: { id: "desc" },
                select: {
                    id: true,
                    action: true,
                    old_status: true,
                    new_status: true,
                    created_at: true,
                },
            },
        },
    });
});

test("getLeadById returns null when the lead does not exist", async () => {
    mockPrisma.findUniqueResult = null;

    const result = await leadService.getLeadById(999999);

    assert.equal(result, null);
});

test("createLead sends the correct data to Prisma", async () => {
    const leadData = {
        name: "Amit Verma",
        phone: "9876543210",
        status: "New",
    };

    const result = await leadService.createLead(leadData);

    assert.deepEqual(mockPrisma.lastCreateArgs, {
        data: leadData,
    });

    assert.deepEqual(result, {
        id: 100,
        ...leadData,
    });
});

test("updateLead sends the correct ID and data to Prisma", async () => {
    mockPrisma.existingLead = {
        id: 7,
        name: "Amit Verma",
        phone: "9876543210",
        status: "New",
    };

    const result = await leadService.updateLead(7, {
        status: "Follow-up",
    });

    assert.deepEqual(mockPrisma.lastUpdateArgs, {
        where: { id: 7 },
        data: { status: "Follow-up" },
    });

    assert.deepEqual(mockPrisma.lastAuditLogCreateArgs, {
        data: {
            lead_id: 7,
            action: "STATUS_CHANGED",
            old_status: "New",
            new_status: "Follow-up",
        },
    });
    assert.equal(result.id, 7);
    assert.equal(result.status, "Follow-up");

    mockPrisma.existingLead = null;
});


test("updateLead does not create an audit log when status is unchanged", async () => {
    const originalFindUnique = mockPrisma.leads.findUnique;
    const originalUpdate = mockPrisma.leads.update;
    const originalAuditCreate = mockPrisma.lead_audit_logs.create;

    try {
        mockPrisma.leads.findUnique = async () => ({
            id: 1,
            name: "Original Name",
            phone: "9876543210",
            status: "New"
        });

        mockPrisma.leads.update = async (args) => ({
            id: args.where.id,
            name: "Original Name",
            phone: "9876543210",
            status: "New",
            ...args.data
        });

        let auditLogCreated = false;

        mockPrisma.lead_audit_logs.create = async () => {
            auditLogCreated = true;
        };

        const result = await leadService.updateLead(1, {
            name: "Updated Name"
        });

        assert.equal(result.name, "Updated Name");
        assert.equal(result.status, "New");
        assert.equal(auditLogCreated, false);
    } finally {
        mockPrisma.leads.findUnique = originalFindUnique;
        mockPrisma.leads.update = originalUpdate;
        mockPrisma.lead_audit_logs.create = originalAuditCreate;
    }
});


test("updateLead returns null when the lead does not exist", async () => {
    mockPrisma.existingLead = null;
    mockPrisma.findUniqueResult = null;
    mockPrisma.lastUpdateArgs = null;

    const result = await leadService.updateLead(999999, {
        status: "Follow-up",
    });

    assert.equal(result, null);
    assert.equal(mockPrisma.lastUpdateArgs, null);
});

test("deleteLead sends the correct ID to Prisma", async () => {
    const result = await leadService.deleteLead(7);

    assert.deepEqual(mockPrisma.lastDeleteArgs, {
        where: { id: 7 },
    });

    assert.deepEqual(result, {
        id: 7,
    });
});

test("deleteLead returns null when the lead does not exist", async () => {
    const originalDelete = mockPrisma.leads.delete;

    try {
        mockPrisma.leads.delete = async () => {
            const error = new Error("Record not found");
            error.code = "P2025";
            throw error;
        };

        const result = await leadService.deleteLead(999999);

        assert.equal(result, null);
    } finally {
        mockPrisma.leads.delete = originalDelete;
    }
});


test("updateLead creates an audit log when status changes", async () => {
    const originalFindUnique = mockPrisma.leads.findUnique;
    const originalUpdate = mockPrisma.leads.update;
    const originalAuditCreate = mockPrisma.lead_audit_logs.create;

    try {
        mockPrisma.leads.findUnique = async () => ({
            id: 1,
            name: "Test Lead",
            phone: "9876543210",
            status: "New"
        });

        mockPrisma.leads.update = async (args) => ({
            id: args.where.id,
            name: "Test Lead",
            phone: "9876543210",
            status: args.data.status
        });

        let auditLogData = null;

        mockPrisma.lead_audit_logs.create = async (args) => {
            auditLogData = args.data;
            return { id: 200, ...args.data };
        };

        await leadService.updateLead(1, {
            status: "Follow-up"
        });

        assert.deepEqual(auditLogData, {
            lead_id: 1,
            action: "STATUS_CHANGED",
            old_status: "New",
            new_status: "Follow-up"
        });
    } finally {
        mockPrisma.leads.findUnique = originalFindUnique;
        mockPrisma.leads.update = originalUpdate;
        mockPrisma.lead_audit_logs.create = originalAuditCreate;
    }
});

test("getLeads does not add a duplicate ID tie-breaker when sorting by ID", async () => {
    await leadService.getLeads({ sort: "id", order: "asc" });

    assert.deepEqual(mockPrisma.lastFindManyArgs.orderBy, [
        { id: "asc" },
    ]);
});