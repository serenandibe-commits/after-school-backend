// CST3144 Serena's Skill Studio - Back-End (Express.js + native MongoDB driver)
// Student: M00872915

const express = require("express");
const path = require("path");
const fs = require("fs");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;

// The connection string is kept in an environment variable (set on Render),
// so the database password is never written in the code on GitHub.
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = "afterschool";

let db; // will hold the database once connected

// ---------- MIDDLEWARE ----------

// 1. Reads JSON sent in the body of POST and PUT requests into req.body
app.use(express.json());

// 2. CORS: lets my front-end (on GitHub Pages, a different website)
//    call this server. Written by hand so no extra library is needed.
app.use(function (req, res, next) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200); // browser "pre-flight" check before a PUT/POST
  }
  next();
});

// 3. LOGGER middleware: prints every request to the server console
//    (this is what shows up in the Render logs).
app.use(function (req, res, next) {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.url}`);
  if (req.method === "POST" || req.method === "PUT") {
    console.log("   body:", JSON.stringify(req.body));
  }
  next(); // pass the request on to the next middleware / route
});

// 4. STATIC FILE middleware for lesson images.
//    If the image exists it is sent back, otherwise an error message is returned.
app.use("/images", function (req, res, next) {
  const filePath = path.join(__dirname, "images", req.path);
  fs.stat(filePath, function (err, fileInfo) {
    if (err || !fileInfo.isFile()) {
      // image does not exist
      return res.status(404).json({ error: "Image not found: " + req.path });
    }
    res.sendFile(filePath); // image exists, send it
  });
});

// Helper: check an id is a valid MongoDB ObjectId before using it
function toObjectId(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

// ---------- REST API ROUTES ----------

// Home route, just to check the server is running
app.get("/", function (req, res) {
  res.send("Serena's Skill Studio API is running. Try /lessons");
});

// GET /lessons - returns all lessons as JSON
app.get("/lessons", async function (req, res) {
  try {
    const lessons = await db.collection("lessons").find({}).toArray();
    res.json(lessons);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /lessons/:id - updates ANY attribute of a lesson
// e.g. body { "space": 3 } sets space to exactly 3 (not just +1 / -1)
app.put("/lessons/:id", async function (req, res) {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid lesson id" });

    const updates = req.body;
    delete updates._id; // the id itself must never be changed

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

// POST /orders - saves a new order in the "orders" collection
// body: { name, phone, lessons: [ { lessonId, spaces } ] }
app.post("/orders", async function (req, res) {
  try {
    const { name, phone, lessons } = req.body;

    // basic checks on the server side too
    if (!name || !phone || !Array.isArray(lessons) || lessons.length === 0) {
      return res.status(400).json({ error: "Name, phone and lessons are required" });
    }

    const order = {
      name: name,
      phone: phone,
      lessonIDs: lessons.map((l) => l.lessonId), // list of lesson ids in the order
      lessons: lessons.map((l) => ({ lessonId: l.lessonId, spaces: Number(l.spaces) })),
      numberOfSpaces: lessons.reduce((total, l) => total + Number(l.spaces), 0),
      createdAt: new Date(),
    };

    const result = await db.collection("orders").insertOne(order);
    res.status(201).json({ message: "Order saved", orderId: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- CHALLENGE TASKS ----------

// CHALLENGE 1: GET /search?q=... - search on topic, location, price AND space
// The search is done here in the back-end, the front-end just shows the results.
app.get("/search", async function (req, res) {
  try {
    const q = (req.query.q || "").trim();
    if (q === "") {
      const all = await db.collection("lessons").find({}).toArray();
      return res.json(all);
    }

    // escape special characters so e.g. "." or "+" are treated as normal text
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const results = await db
      .collection("lessons")
      .find({
        $or: [
          { topic: { $regex: safe, $options: "i" } }, // i = ignore upper/lower case
          { location: { $regex: safe, $options: "i" } },
          // price and space are numbers, so turn them into text first, then match
          { $expr: { $regexMatch: { input: { $toString: "$price" }, regex: safe } } },
          { $expr: { $regexMatch: { input: { $toString: "$space" }, regex: safe } } },
        ],
      })
      .toArray();

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CHALLENGE 2: Teachers
// GET /teachers - list of all teachers
app.get("/teachers", async function (req, res) {
  try {
    const teachers = await db.collection("teachers").find({}).toArray();
    res.json(teachers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /teachers/:id/lessons - all lessons taught by one teacher
app.get("/teachers/:id/lessons", async function (req, res) {
  try {
    const id = toObjectId(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid teacher id" });

    const teacher = await db.collection("teachers").findOne({ _id: id });
    if (!teacher) return res.status(404).json({ error: "Teacher not found" });

    // teacher.lessonIds is a list of lesson ids, $in finds every lesson in that list
    const lessons = await db
      .collection("lessons")
      .find({ _id: { $in: teacher.lessonIds } })
      .toArray();

    res.json(lessons);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CHALLENGE 3: GET /enrolment/:lessonid - how many spaces have been bought for a lesson
app.get("/enrolment/:lessonid", async function (req, res) {
  try {
    const lessonId = req.params.lessonid;

    // go through every order, look at each lesson inside it,
    // keep only this lesson and add up the spaces bought
    const result = await db
      .collection("orders")
      .aggregate([
        { $unwind: "$lessons" },
        { $match: { "lessons.lessonId": lessonId } },
        { $group: { _id: null, total: { $sum: "$lessons.spaces" } } },
      ])
      .toArray();

    const enrolment = result.length > 0 ? result[0].total : 0;
    res.json({ lessonId: lessonId, enrolment: enrolment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Any other route that does not exist
app.use(function (req, res) {
  res.status(404).json({ error: "Route not found" });
});

// ---------- START SERVER ----------
// Connect to MongoDB Atlas first, then start listening for requests.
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
