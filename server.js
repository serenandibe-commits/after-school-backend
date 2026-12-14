const express = require("express");
const path = require("path");
const fs = require("fs");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = "afterschool";

let db;

app.use(express.json());

app.use(function (req, res, next) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

app.use(function (req, res, next) {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.url}`);
  if (req.method === "POST" || req.method === "PUT") {
    console.log("   body:", JSON.stringify(req.body));
  }
  next();
});

app.use("/images", function (req, res, next) {
  const filePath = path.join(__dirname, "images", req.path);
  fs.stat(filePath, function (err, fileInfo) {
    if (err || !fileInfo.isFile()) {
      return res.status(404).json({ error: "Image not found: " + req.path });
    }
    res.sendFile(filePath);
  });
});

function toObjectId(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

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

app.put("/lessons/:id", async function (req, res) {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid lesson id" });

    const updates = req.body;
    delete updates._id;

    const result = await db
      .collection("lessons")
      .updateOne({ _id: id }, { $set: updates });

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Lesson not found" });
    }
    res.json({ message: "Lesson updated", updated: updates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/orders", async function (req, res) {
  try {
    const { name, phone, lessons } = req.body;

    if (!name || !phone || !Array.isArray(lessons) || lessons.length === 0) {
      return res.status(400).json({ error: "Name, phone and lessons are required" });
    }

    const order = {
      name: name,
      phone: phone,
      lessonIDs: lessons.map((l) => l.lessonId),
      lessons: lessons,
      numberOfSpaces: lessons.reduce((total, l) => total + l.spaces, 0),
    };

    const result = await db.collection("orders").insertOne(order);
    res.status(201).json({ message: "Order saved", orderId: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/search", async function (req, res) {
  try {
    const searchText = (req.query.q || "").toLowerCase();

    const lessons = await db.collection("lessons").find({}).toArray();

    const results = lessons.filter(function (lesson) {
      return (
        lesson.topic.toLowerCase().includes(searchText) ||
        lesson.location.toLowerCase().includes(searchText) ||
        String(lesson.price).includes(searchText) ||
        String(lesson.space).includes(searchText)
      );
    });

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/teachers", async function (req, res) {
  try {
    const teachers = await db.collection("teachers").find({}).toArray();
    res.json(teachers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/teachers/:id/lessons", async function (req, res) {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid teacher id" });

    const teacher = await db.collection("teachers").findOne({ _id: id });
    if (!teacher) return res.status(404).json({ error: "Teacher not found" });

    const lessons = await db
      .collection("lessons")
      .find({ _id: { $in: teacher.lessonIds } })
      .toArray();

    res.json(lessons);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/enrolment/:lessonid", async function (req, res) {
  try {
    const lessonId = req.params.lessonid;

    const orders = await db.collection("orders").find({}).toArray();

    let total = 0;
    orders.forEach(function (order) {
      order.lessons.forEach(function (item) {
        if (item.lessonId === lessonId) {
          total = total + item.spaces;
        }
      });
    });

    res.json({ lessonId: lessonId, enrolment: total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use(function (req, res) {
  res.status(404).json({ error: "Route not found" });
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
