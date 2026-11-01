const {
    validateCreateLead,
    validateUpdateLead
} = require("../validators/leadValidator");

const {
    getLeads: getLeadsFromService,
    getLeadById: getLeadByIdService,
    createLead: createLeadService,
    updateLead: updateLeadService,
    deleteLead: deleteLeadService,
    getLeadStatistics: getLeadStatisticsService
} = require("../services/leadService");

// ========================================
// GET ALL LEADS
// ========================================
const getLeads = async (req, res, next) => {
    try {
        const {
            status,
            search,
            sort,
            order,
            page = "1",
            limit = "100"
        } = req.query;

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        // Pagination validation
        if (!Number.isInteger(pageNumber) || pageNumber <= 0) {
            return res.status(400).json({
                message: "Page must be a positive integer"
            });
        }

        if (
            !Number.isInteger(limitNumber) ||
            limitNumber <= 0 ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                message:
                    "Limit must be a positive integer or less than or equal to 100"
            });
        }

        const result = await getLeadsFromService({
            status,
            search,
            sort,
            order,
            page: pageNumber,
            limit: limitNumber
        });

        res.status(200).json(result);

    } catch (error) {
        next(error);
    }
};

// ========================================
// GET SINGLE LEAD
// ========================================
const getLeadById = async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Lead ID must be a positive integer."
            });
        }

        const lead = await getLeadByIdService(id);

        if (!lead) {
            return res.status(404).json({
                message: "Lead not found."
            })
        }

        res.status(200).json(lead);
    } catch (error) {
        next(error);
    }
};

// ========================================
// CREATE NEW LEAD
// ========================================

const createLead = async (req, res, next) => {
    try {
        const { name, phone, status } = req.body || {};

        const validationError = validateCreateLead({
            name,
            phone,
            status
        });

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const lead = await createLeadService({
            name,
            phone,
            status
        });

        res.status(201).json(lead);

    } catch (error) {
        next(error);
    }
};

// ========================================
// UPDATE LEAD
// ========================================

const updateLead = async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Lead ID must be a positive integer."
            });
        }

        const { name, phone, status } = req.body || {};

        const validationError = validateUpdateLead({
            name,
            phone,
            status
        });

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const lead = await updateLeadService(id, {
            name,
            phone,
            status
        });

        if (!lead) {
            return res.status(404).json({
                message: "Lead not found."
            });
        }

        res.status(200).json(lead);

    } catch (error) {
        next(error);
    }
};

// ========================================
// DELETE LEAD
// ========================================

const deleteLead = async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Lead ID must be a positive integer."
            });
        }

        const lead = await deleteLeadService(id);

        if (!lead) {
            return res.status(404).json({
                message: "Lead not found."
            });
        }

        res.status(200).json({
            message: "Lead deleted successfully",
            lead
        });

    } catch (error) {
        next(error);
    }
};

// ========================================
// GET LEAD STATISTICS
// ========================================
const getLeadStatistics = async (req, res, next) => {
    try {
        const statistics = await getLeadStatisticsService();

        res.status(200).json(statistics);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLeads,
    getLeadById,
    createLead,
    updateLead,
    deleteLead,
    getLeadStatistics
};