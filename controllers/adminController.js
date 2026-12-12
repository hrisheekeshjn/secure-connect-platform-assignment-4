const { getDB } = require('../config/db');

async function listUsers(req, res) {
  const users = await getDB().collection('users').find({}, {
    projection: { password: 0 }
  }).sort({ createdAt: -1 }).toArray();
  res.json({ count: users.length, users });
}

module.exports = { listUsers };
