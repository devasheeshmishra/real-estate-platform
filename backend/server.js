const express = require('express');
const leadRoutes = require("./routes/leadRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

const PORT = 5000;

// Middleware to parse JSON requests
app.use(express.json());

app.use("/api/leads", leadRoutes);

app.use(errorHandler);

// ========================================
// START THE SERVER
// ========================================

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
})