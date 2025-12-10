const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require('dotenv')
dotenv.config()
const connectDB = require("./src/config/connectDB.js")

// CORS config
const corsOptions = require("./src/config/corsOptions.js");

connectDB(process.env.DB_URL)

// Routes
const pdfRoutes = require("./src/routes/pdfRoutes.js");

const app = express();

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());

app.get("/", (req, res) => {
  res.send("PDF Signing Service is running");
});

// Static folder for serving PDF
app.use("/public", express.static(path.join(__dirname, "public")));

// API Routes
app.use("/api/pdf", pdfRoutes);

// Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
