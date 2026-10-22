const allowedStatuses = [
    "New",
    "Follow-up",
    "Converted",
    "Lost"
];


const validateCreateLead = ({ name, phone, status }) => {
    if (
        typeof name !== "string" ||
        typeof phone !== "string" ||
        typeof status !== "string" ||
        !phone ||
        !status
    ) {
        return "Name, phone, and status are required";
    }

    if (!name.trim()) {
        return "Name cannot be empty";
    }

    if (!/^\d{10}$/.test(phone)) {
        return "Phone must be a 10-digit number";
    }

    if (!allowedStatuses.includes(status)) {
        return "Invalid status.";
    }

    return null;
};


const validateUpdateLead = ({ name, phone, status }) => {
    if (
        name === undefined &&
        phone === undefined &&
        status === undefined
    ) {
        return "At least one field is required to update";
    }

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            return "Name cannot be empty";
        }
    }

    if (phone !== undefined) {
        if (
            typeof phone !== "string" ||
            !/^\d{10}$/.test(phone)
        ) {
            return "Phone must be a 10-digit number";
        }
    }

    if (
        status !== undefined &&
        !allowedStatuses.includes(status)
    ) {
        return "Invalid status.";
    }

    return null;
};

module.exports = {
    validateCreateLead,
    validateUpdateLead
}