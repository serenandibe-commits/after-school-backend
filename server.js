const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/", function (req, res) {
  res.send("Serena's Skill Studio API is running. Try /lessons");
});

app.listen(PORT, function () {
  console.log("Server running on port " + PORT);
});
