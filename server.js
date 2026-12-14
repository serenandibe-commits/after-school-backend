const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = "afterschool";

let db;

app.use(express.json());

app.get("/", function (req, res) {
  res.send("Serena's Skill Studio API is running. Try /lessons");
});

app.get("/lessons", async function (req, res) {
  try {
    const lessons = await db.collection("lessons").find({}).toArray();
    res.json(lessons);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function start() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is not set. Add it as an environment variable.");
    process.exit(1);
  }
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  db = client.db(DB_NAME);
  console.log("Connected to MongoDB Atlas");

  app.listen(PORT, function () {
    console.log("Server running on port " + PORT);
  });
}

start().catch(function (err) {
  console.error("Failed to start:", err);
  process.exit(1);
});
