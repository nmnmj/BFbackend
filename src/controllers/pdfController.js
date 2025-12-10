const pdfService = require("../services/pdfService.js");
const crypto = require("crypto");
const { PDFDocument } = require("pdf-lib");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");
const PdfAudit = require("../models/pdfAudit.js");

exports.sendPdf = (req, res) => {
  try {
    const filePath = pdfService.getPdfPath();
     const originalPdfBytess = fs.readFileSync(filePath);

        const hashBefore = crypto
            .createHash("sha256")
            .update(originalPdfBytess)
            .digest("hex");

        console.log("Original PDF Hash (Before Signing):", hashBefore);
    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({
      message: "Failed to serve PDF",
      error: error.message
    });
  }
};

exports.signPdf = async (req, res) => {
    try {
        const { pdfEditedBase64, signatures } = req.body;

        const originalPdfBytes = Buffer.from(
            pdfEditedBase64.replace(/^data:application\/pdf;base64,/, ""),
            "base64"
        );
        
        // ----------------------------------------------------
        // 1. BEFORE SIGNING: Calculate SHA-256 of original PDF
        const filePath = pdfService.getPdfPath();
        const originalPdfBytess = fs.readFileSync(filePath);

        const hashBefore = crypto
            .createHash("sha256")
            .update(originalPdfBytess)
            .digest("hex");

        console.log("Original PDF Hash (Before Signing):", hashBefore);

        // ----------------------------------------------------
        // 2. Perform Signature Operations
        const pdfDoc = await PDFDocument.load(originalPdfBytes);

        for (const sig of signatures) {
            const { page, imageBase64, coords, container } = sig;

            const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
            const imgBytes = Buffer.from(base64Data, "base64");

            const embeddedImage = await pdfDoc.embedPng(imgBytes).catch(async () => {
                return await pdfDoc.embedJpg(imgBytes);
            });

            const pageIndex = Number(page) - 1;
            if (pageIndex < 0 || pageIndex >= pdfDoc.getPageCount()) {
                throw new Error(
                    `Invalid page index ${page}. PDF has ${pdfDoc.getPageCount()} page(s).`
                );
            }

            const pdfPage = pdfDoc.getPage(pageIndex);
            const pdfWidth = pdfPage.getWidth();
            const pdfHeight = pdfPage.getHeight();

            const scaleX = pdfWidth / container.width;
            const scaleY = pdfHeight / container.height;

            const pdfX = coords.x * scaleX;
            const pdfY_top = coords.y * scaleY;
            const pdfY = pdfHeight - pdfY_top - coords.height * scaleY;

            const targetWidth = coords.width * scaleX;
            const targetHeight = coords.height * scaleY;

            const imgAspect = embeddedImage.width / embeddedImage.height;
            const boxAspect = targetWidth / targetHeight;

            let finalWidth = targetWidth;
            let finalHeight = targetHeight;

            if (imgAspect > boxAspect) {
                finalWidth = targetWidth;
                finalHeight = targetWidth / imgAspect;
            } else {
                finalHeight = targetHeight;
                finalWidth = targetHeight * imgAspect;
            }

            const drawX = pdfX + (targetWidth - finalWidth) / 2;
            const drawY = pdfY + (targetHeight - finalHeight) / 2;

            pdfPage.drawImage(embeddedImage, {
                x: drawX,
                y: drawY,
                width: finalWidth,
                height: finalHeight
            });
        }

        // Export final signed PDF
        const signedPdfBytes = await pdfDoc.save();

        // ----------------------------------------------------
        // 3. AFTER SIGNING: Calculate SHA-256 of final PDF
        const hashAfter = crypto
            .createHash("sha256")
            .update(signedPdfBytes)
            .digest("hex");

        console.log("Final PDF Hash (After Signing):", hashAfter);

        // Convert to base64 for Cloudinary
        const pdfBase64 = Buffer.from(signedPdfBytes).toString("base64");

        const form = new FormData();
        form.append("file", `data:application/pdf;base64,${pdfBase64}`);
        form.append("upload_preset", "chat-app");

        const cloudResp = await axios.post(
            "https://api.cloudinary.com/v1_1/dg8wmgb7d/auto/upload",
            form,
            { headers: form.getHeaders() }
        );

        const pdfUrl = cloudResp.data.secure_url;

        console.log("Signed PDF Cloudinary URL:", pdfUrl);

         // 4. Store Audit Trail in MongoDB
        await PdfAudit.create({
            hashBefore,
            hashAfter,
            pdfUrl,
            timestamp: new Date(),
            signaturesCount: signatures.length
        });

        return res.status(200).json({
            message: "PDF signed, uploaded, and audit log saved successfully",
            pdfUrl,
            hashBefore,
            hashAfter
        });

    } catch (error) {
        console.error("PDF signing error:", error);
        return res.status(500).json({
            message: "Failed to sign PDF",
            error: error.message
        });
    }
};