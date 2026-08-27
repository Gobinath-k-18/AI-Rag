const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");

const documentRoutes = require("./routes/documentRoutes");
const searchRoutes = require("./routes/searchRoutes");
const askRoutes = require("./routes/askRoutes");


// =====================================================
// LOAD ENVIRONMENT VARIABLES
// =====================================================

dotenv.config();


// =====================================================
// CREATE EXPRESS APP
// =====================================================

const app = express();


// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());

app.use(express.json());


// =====================================================
// CONNECT TO MONGODB
// =====================================================

connectDB();


// =====================================================
// ROUTES
// =====================================================

// PDF upload
app.use(
  "/api/documents",
  documentRoutes
);


// Vector search
app.use(
  "/api",
  searchRoutes
);


// RAG / AI question answering
app.use(
  "/api",
  askRoutes
);


// =====================================================
// TEST ROUTE
// =====================================================

app.get("/", (req, res) => {

  res.json({
    message: "AI RAG Server is running 🚀"
  });

});


// =====================================================
// START SERVER
// =====================================================

const PORT = process.env.PORT || 5000;

app.listen(
  PORT,
  () => {

    console.log(
      `Server running on port ${PORT}`
    );

  }
);