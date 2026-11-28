// Run once with:  npm run seed
// Fills the database with 10 Serena's Skill Studio lessons and 5 teachers.
// WARNING: it deletes the old lessons, teachers and orders first.

const { MongoClient } = require("mongodb");

const MONGODB_URI = process.env.MONGODB_URI;

const lessons = [
  { topic: "Fashion Design", location: "Hendon", price: 30, space: 5, image: "fashion-design.png", icon: "fa-shirt" },
  { topic: "Web Design", location: "Colindale", price: 35, space: 5, image: "web-design.png", icon: "fa-code" },
  { topic: "Hair and Beauty", location: "Brent Cross", price: 25, space: 5, image: "hair-and-beauty.png", icon: "fa-scissors" },
  { topic: "Digital Photography", location: "Golders Green", price: 25, space: 5, image: "digital-photography.png", icon: "fa-camera" },
  { topic: "Entrepreneurship", location: "Finchley", price: 40, space: 5, image: "entrepreneurship.png", icon: "fa-lightbulb" },
  { topic: "Interior Design", location: "Hendon", price: 30, space: 5, image: "interior-design.png", icon: "fa-couch" },
  { topic: "Software Development", location: "Mill Hill", price: 35, space: 5, image: "software-development.png", icon: "fa-laptop-code" },
  { topic: "Graphic Design", location: "Edgware", price: 25, space: 5, image: "graphic-design.png", icon: "fa-pen-nib" },
  { topic: "Fitness and Wellbeing", location: "Colindale", price: 20, space: 5, image: "fitness-and-wellbeing.png", icon: "fa-dumbbell" },
  { topic: "Digital Marketing", location: "Barnet", price: 30, space: 5, image: "digital-marketing.png", icon: "fa-bullhorn" },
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
    { firstName: "Amara", lastName: "Okafor", lessonIds: [ids[0], ids[5], ids[7]] }, // Fashion, Interior, Graphic Design
    { firstName: "Rahul", lastName: "Mehta", lessonIds: [ids[1], ids[6]] }, // Web Design, Software Development
    { firstName: "Chloe", lastName: "Bennett", lessonIds: [ids[2], ids[8]] }, // Hair and Beauty, Fitness and Wellbeing
    { firstName: "Kwame", lastName: "Asante", lessonIds: [ids[4], ids[9]] }, // Entrepreneurship, Digital Marketing
    { firstName: "Mei", lastName: "Chen", lessonIds: [ids[3]] }, // Digital Photography
  ];
  await db.collection("teachers").insertMany(teachers);

  console.log("Added " + lessons.length + " lessons and " + teachers.length + " teachers");
  await client.close();
}

seed().catch(function (err) {
  console.error(err);
  process.exit(1);
});
