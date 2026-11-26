const errorHandler = (err, req, res, next) => {
    console.error("Error:", err.message);

    // Prisma 7 PostgreSQL CHECK constraint violations
    if (err.code === "P2039") {
        const errorMessage = err.message;

        if (errorMessage.includes("leads_name_not_blank")) {
            return res.status(400).json({
                message: "Name cannot be empty"
            });
        }

        if (errorMessage.includes("leads_phone_10_digits")) {
            return res.status(400).json({
                message: "Phone must be a 10-digit number"
            });
        }

        if (errorMessage.includes("leads_status_valid")) {
            return res.status(400).json({
                message: "Invalid status."
            });
        }

        return res.status(400).json({
            message: "Invalid data"
        });
    }

    // Unique constraint violation, such as a duplicate lead phone number
    if (err.code === "P2002") {
        return res.status(409).json({
            message: "A lead with this phone number already exists."
        });
    }

    // Foreign-key constraint violation
    if (err.code === "P2003") {
        return res.status(409).json({
            message:
                "Cannot delete this lead because related records exist."
        });
    }

    const statusCode = err.statusCode || 500;

    const message = statusCode >= 500 ? "Internal server error" : err.message;

    return res.status(statusCode).json({
        message
    });

};

module.exports = errorHandler;