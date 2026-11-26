const prisma = require("../prismaClient");

const getLeads = async ({
    status,
    search,
    page = 1,
    limit = 100,
    sort = "created_at",
    order = "desc"
}) => {
    const allowedSortFields = ["id", "name", "status", "created_at"];
    const allowedSortOrders = ["asc", "desc"];

    if (!allowedSortFields.includes(sort)) {
        const error = new Error("Invalid sort field.");
        error.statusCode = 400;
        throw error;
    }

    if (!allowedSortOrders.includes(order)) {
        const error = new Error("Invalid sort order.");
        error.statusCode = 400;
        throw error;
    }

    const skip = (page - 1) * limit;

    const orderBy = [{ [sort]: order }];
    if (sort !== "id") {
        orderBy.push({ id: "desc" });
    }

    const where = {};

    // Status filter
    if (status) {
        where.status = {
            equals: status,
            mode: "insensitive"
        };
    }

    // Name / phone search
    if (search) {
        where.OR = [
            {
                name: {
                    contains: search,
                    mode: "insensitive"
                }
            },
            {
                phone: {
                    contains: search
                }
            }
        ];
    }

    const [data, totalRecords] = await Promise.all([
        prisma.leads.findMany({
            where,
            skip,
            take: limit,
            orderBy
        }),
        prisma.leads.count({
            where
        })
    ]);

    const totalPages = Math.ceil(totalRecords / limit);

    return {
        data,
        pagination: {
            page,
            limit,
            totalRecords,
            totalPages
        }
    };
};

const getLeadById = async (id) => {
    return prisma.leads.findUnique({
        where: {
            id
        },
        include: {
            lead_audit_logs: {
                orderBy: {
                    id: "desc"
                },
                select: {
                    id: true,
                    action: true,
                    old_status: true,
                    new_status: true,
                    created_at: true
                }
            }
        }
    });
};

const createLead = async ({ name, phone, status }) => {
    return prisma.leads.create({
        data: {
            name,
            phone,
            status
        }
    });
};

const updateLead = async (id, { name, phone, status }) => {
    return prisma.$transaction(async (tx) => {

        // Get the existing lead
        const existingLead = await tx.leads.findUnique({
            where: {
                id
            }
        });

        // Lead not found
        if (!existingLead) {
            return null;
        }

        // Update the lead
        const updatedLead = await tx.leads.update({
            where: {
                id
            },
            data: {
                ...(name !== undefined && { name }),
                ...(phone !== undefined && { phone }),
                ...(status !== undefined && { status })
            }
        });

        // Create audit record only when status changes
        if (
            status !== undefined &&
            status !== existingLead.status
        ) {
            await tx.lead_audit_logs.create({
                data: {
                    lead_id: id,
                    action: "STATUS_CHANGED",
                    old_status: existingLead.status,
                    new_status: updatedLead.status
                }
            });
        }
        return updatedLead;
    });
};

const deleteLead = async (id) => {
    try {
        return await prisma.leads.delete({
            where: {
                id
            }
        });
    } catch (error) {
        if (error.code === "P2025") {
            return null;
        }
        throw error;
    }
};

// ========================================
// GET LEAD STATISTICS
// ========================================
const getLeadStatistics = async () => {
    const [totalLeads, statusGroups] = await Promise.all([
        prisma.leads.count(),

        prisma.leads.groupBy({
            by: ["status"],
            _count: {
                status: true
            }
        })
    ]);

    // Default counts
    const statusCounts = {
        New: 0,
        "Follow-up": 0,
        Converted: 0,
        Lost: 0
    };

    // Update counts from database
    statusGroups.forEach((group) => {
        statusCounts[group.status] = group._count.status;
    });

    return {
        totalLeads,
        statusCounts
    };
};

module.exports = {
    getLeads,
    getLeadById,
    createLead,
    updateLead,
    deleteLead,
    getLeadStatistics
};