const path = require("path");

exports.getPdfPath = () => {
  // Return absolute path of the sample PDF
  return path.join(__dirname, "../../public/sample.pdf");
};
