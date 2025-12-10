const mongoose = require("mongoose");

const connectDB = async (DB_URL) => {
  try {
    const db_options = {
      dbName: "signedpdf"
    };

    await mongoose.connect(DB_URL, db_options);
    console.log("connected");
  } catch (error) {
    console.log(error);
  }
};

module.exports = connectDB;
