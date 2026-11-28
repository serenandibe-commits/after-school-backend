// Run once with:  npm run seed
// Fills the database with 10 lessons and 4 teachers.
// WARNING: it deletes the old lessons, teachers and orders first.

const { MongoClient } = require("mongodb");

const MONGODB_URI = process.env.MONGODB_URI;

const lessons = [
  { topic: "Maths", location: "Hendon", price: 100, space: 5, image: "maths.png", icon: "fa-calculator" },
  { topic: "English", location: "Colindale", price: 80, space: 5, image: "english.png", icon: "fa-book" },
  { topic: "Science", location: "Brent Cross", price: 90, space: 5, image: "science.png", icon: "fa-flask" },
  { topic: "Music", location: "Golders Green", price: 95, space: 5, image: "music.png", icon: "fa-music" },
  { topic: "Art", location: "Finchley", price: 70, space: 5, image: "art.png", icon: "fa-palette" },
  { topic: "Coding", location: "Hendon", price: 120, space: 5, image: "coding.png", icon: "fa-laptop-code" },
  { topic: "French", location: "Mill Hill", price: 85, space: 5, image: "french.png", icon: "fa-language" },
  { topic: "Drama", location: "Edgware", price: 75, space: 5, image: "drama.png", icon: "fa-masks-theater" },
  { topic: "Football", location: "Colindale", price: 60, space: 5, image: "football.png", icon: "fa-futbol" },
  { topic: "Chess", location: "Barnet", price: 65, space: 5, image: "chess.png", icon: "fa-chess" },
];

async function seed() {
  if (!MONGODB_URI) {
    console.error("Set MONGODB_URI first (see README).");
    process.exit(1);
  }
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db("afterschool");

  await db.collection("lessons").deleteMany({});
  await db.collection("teachers").deleteMany({});
  await db.collection("orders").deleteMany({});

  const result = await db.collection("lessons").insertMany(lessons);
  const ids = Object.values(result.insertedIds); // the new lesson ids, in the same order

  // each teacher teaches one or more lessons (stored as a list of lesson ids)
  const teachers = [
    { firstName: "Amara", lastName: "Okafor", lessonIds: [ids[0], ids[5], ids[9]] }, // Maths, Coding, Chess
    { firstName: "James", lastName: "Patel", lessonIds: [ids[1], ids[6]] }, // English, French
    { firstName: "Sophie", lastName: "Clarke", lessonIds: [ids[2]] }, // Science
    { firstName: "Daniel", lastName: "Mensah", lessonIds: [ids[3], ids[4], ids[7], ids[8]] }, // Music, Art, Drama, Football
  ];
  await db.collection("teachers").insertMany(teachers);

  console.log("Added " + lessons.length + " lessons and " + teachers.length + " teachers");
  await client.close();
}

seed().catch(function (err) {
  console.error(err);
  process.exit(1);
});
