const express = require("express");
const router = express.Router();

const pdfController = require("../controllers/pdfController.js");

// GET /api/pdf/download
router.get("/download", pdfController.sendPdf);

router.post("/sign-pdf", pdfController.signPdf);

module.exports = router;
