const mongoose = require("mongoose");

const PdfAuditSchema = new mongoose.Schema({
    hashBefore: { type: String, required: true },
    hashAfter: { type: String, required: true },
    pdfUrl: { type: String, required: true },
    signaturesCount: { type: Number, default: 0 },
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model("PdfAudit", PdfAuditSchema);
