const { MongoClient } = require('mongodb');

let client;
let database;

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME || 'secure_connect_lab';
  if (!uri) throw new Error('MONGODB_URI is missing. Add it to your .env file.');

  client = new MongoClient(uri);
  await client.connect();
  database = client.db(dbName);

  // Helpful indexes: unique identity and efficient owner-based note queries.
  await database.collection('users').createIndex({ email: 1 }, { unique: true });
  await database.collection('users').createIndex({ username: 1 }, { unique: true });
  await database.collection('notes').createIndex({ ownerId: 1, updatedAt: -1 });
  await database.collection('messages').createIndex({ createdAt: -1 });

  console.log(`MongoDB connected: ${dbName}`);
  return database;
}

function getDB() {
  if (!database) throw new Error('Database is not connected.');
  return database;
}

async function closeDB() {
  if (client) await client.close();
}

module.exports = { connectDB, getDB, closeDB };
