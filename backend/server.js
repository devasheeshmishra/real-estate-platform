
const express = require("express");
const leadRoutes = require("./routes/leadRoutes");
const errorHandler = require("./middleware/errorHandler");
const cors = require('cors');

const app = express();
const PORT = 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);


// Middleware to parse JSON requests
app.use(express.json());

app.use("/api/leads", leadRoutes);

// Error-handling middleware must remain last
app.use(errorHandler);

// Start the server only when this file is run directly
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = app;
