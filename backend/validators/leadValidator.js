const allowedStatuses = [
    "New",
    "Follow-up",
    "Converted",
    "Lost"
];

const validateCreateLead = ({ name, phone, status }) => {
    if (!name || !phone || !status) {
        return "Name, phone, and status are required";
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

    if (name !== undefined && name.trim() === "") {
        return "Name cannot be empty";
    }

    if (phone !== undefined && !/^\d{10}$/.test(phone)) {
        return "Phone must be a 10-digit number";
    }

    if ( status !== undefined && !allowedStatuses.includes(status)) {
        return "Invalid status.";
    }

    return null;
};

module.exports = {
    validateCreateLead,
    validateUpdateLead
}