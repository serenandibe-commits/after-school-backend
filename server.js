// CST3144 After School Lessons - Back-End (Express.js + native MongoDB driver)
// Student: M00872915

const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- MIDDLEWARE ----------

// 1. Reads JSON sent in the body of POST and PUT requests into req.body
app.use(express.json());

// ---------- REST API ROUTES ----------

// Home route, just to check the server is running
app.get("/", function (req, res) {
  res.send("After School Lessons API is running. Try /lessons");
});

// ---------- START SERVER ----------
app.listen(PORT, function () {
  console.log("Server running on port " + PORT);
});
