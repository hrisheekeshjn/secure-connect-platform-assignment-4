const EventEmitter = require('events');

// A single application event bus keeps business events separate from HTTP routes.
const appEvents = new EventEmitter();
appEvents.setMaxListeners(20);

appEvents.on('user:registered', ({ username, email }) => {
  console.log(`[EVENT] New user registered: ${username} (${email})`);
});

appEvents.on('note:created', ({ noteId, username }) => {
  console.log(`[EVENT] Note created: ${noteId} by ${username}`);
});

appEvents.on('note:updated', ({ noteId, username }) => {
  console.log(`[EVENT] Note updated: ${noteId} by ${username}`);
});

appEvents.on('note:deleted', ({ noteId, username }) => {
  console.log(`[EVENT] Note deleted: ${noteId} by ${username}`);
});

appEvents.on('chat:message', ({ username, room }) => {
  console.log(`[EVENT] Chat message from ${username} in room ${room}`);
});

module.exports = appEvents;
