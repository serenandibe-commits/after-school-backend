// Run with:  npm run export
// Saves every collection (lessons, orders, teachers) as a JSON file
// in the "db-export" folder, ready to put in the submission zip.

const { MongoClient } = require("mongodb");
const fs = require("fs");
const path = require("path");

async function exportAll() {
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db("afterschool");

  const folder = path.join(__dirname, "db-export");
  if (!fs.existsSync(folder)) fs.mkdirSync(folder);

  const collections = await db.listCollections().toArray();
  for (const c of collections) {
    const docs = await db.collection(c.name).find({}).toArray();
    fs.writeFileSync(path.join(folder, c.name + ".json"), JSON.stringify(docs, null, 2));
    console.log("Exported " + c.name + " (" + docs.length + " documents)");
  }
  await client.close();
}

exportAll().catch(function (err) {
  console.error(err);
  process.exit(1);
});
