require('dotenv').config();
const bcrypt = require('bcrypt');
const { connectDB, getDB, closeDB } = require('../config/db');

async function main() {
  await connectDB();
  const username = process.env.ADMIN_USERNAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !email || !password) throw new Error('Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  if (password.length < 12) throw new Error('Admin password must be at least 12 characters');
  const users = getDB().collection('users');
  const existing = await users.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
  if (existing) {
    await users.updateOne({ _id: existing._id }, { $set: { role: 'admin' } });
    console.log(`Existing account promoted to admin: ${email}`);
  } else {
    await users.insertOne({
      username, email: email.toLowerCase(),
      password: await bcrypt.hash(password, 12),
      role: 'admin', createdAt: new Date()
    });
    console.log(`Admin account created: ${email}`);
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; })
  .finally(() => closeDB());
