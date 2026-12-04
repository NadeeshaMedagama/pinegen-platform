require('dotenv').config({ path: '.env' });
const { Server } = require('socket.io');
const { MongoClient } = require('mongodb');
const { ObjectId } = require('mongodb'); // Added for getUserEmailByUserId

// Use environment variables for production
const PORT = process.env.WS_PORT || 4003;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pinescriptsai';



const io = new Server(PORT, { 
  cors: { origin: '*' },
  path: '/chat/socket.io/' // Add path for subdirectory routing
});
const mongo = new MongoClient(MONGODB_URI);

async function getDb() {
  try {
    if (!mongo.topology || !mongo.topology.isConnected()) {
      await mongo.connect();
    }
    return mongo.db('pinescriptAI');
  } catch (error) {
    supportChatLog('error', 'MongoDB connection error', { error: error?.message || String(error) });
    throw error;
  }
}

// Support chat WS logger: real-time only (stderr), no database persistence
function supportChatLog(level, message, context = {}) {
  const ts = new Date().toISOString();
  const levelUpper = (level === 'log' ? 'info' : level).toUpperCase();
  const line = `${ts} [support-chat-ws] ${levelUpper} ${message}${Object.keys(context).length ? ' ' + JSON.stringify(context) : ''}\n`;
  process.stderr.write(line);
}

// Helper function to link anonymous chat to verified user
async function linkAnonymousChatToUser(db, anonId, email, userId = null) {
  try {
    const anonymousChat = await db.collection('supportChats').findOne({ anonId });
    if (anonymousChat) {
      await db.collection('supportChats').updateOne(
        { anonId },
        { 
          $set: { 
            email: email,
            userId: userId, // Always set userId
            userType: 'verified',
            updatedAt: new Date().toISOString()
          },
          $unset: { anonId: "" }
        }
      );
      return true;
    }
  } catch (error) {
    supportChatLog('error', 'Error linking anonymous chat to user', { anonId, email, error: error?.message || String(error) });
  }
  return false;
}

// Helper function to get user email by userId
async function getUserEmailByUserId(db, userId) {
  try {

    const user = await db.collection('customers').findOne(
      { _id: new ObjectId(userId) },
      { projection: { email: 1 } }
    );

    return user?.email || null;
  } catch (error) {
    supportChatLog('error', 'Error getting user email by userId', { userId, error: error?.message || String(error) });
    return null;
  }
}

io.on('connection', (socket) => {
  supportChatLog('info', 'Socket connected', { socketId: socket.id });

  socket.on('join', ({ email, userId, anonId }) => {
    const room = email || userId || anonId;
    if (room) {
      const rooms = Array.from(socket.rooms);
      rooms.forEach((roomName) => {
        if (roomName !== socket.id) socket.leave(roomName);
      });
      socket.join(room);
      supportChatLog('info', 'Client joined room', { socketId: socket.id, room, email: email || undefined, userId: userId || undefined, anonId: anonId || undefined });
      if (email && anonId) {
        // Verified user with prior anon session – link handled in message handler
      }
      if (!email && userId) {
        // Logged-out user (userId only)
      }
    }
  });

  socket.on('message', async (data) => {
    const { email: initialEmail, userId, anonId, from, text } = data;
    let email = initialEmail; // Make email mutable
    const room = email || userId || anonId;
    if (!room || !text) {
      return;
    }
    
    const now = new Date().toISOString();
    const messageData = { 
      from, 
      text, 
      createdAt: now, 
      userId, 
      email, 
      anonId,
      ...(from === 'user' && { hasUnread: true }) // Only user messages get hasUnread flag
    };
    
    // IMMEDIATELY emit the message for instant feedback
    io.to(room).emit('message', messageData);
    supportChatLog('info', 'Message emitted (realtime)', { room, from, textPreview: text?.slice(0, 60) || '', email: email || undefined, userId: userId || undefined });

    // Handle database operations asynchronously (don't block the message)
    (async () => {
      try {
        const db = await getDb();

        // Determine query based on available identifiers - use $or to match any identifier
        let orQuery = [];
        let userType;
        
        if (anonId) orQuery.push({ anonId });
        if (email) orQuery.push({ email });
        if (userId) orQuery.push({ userId });
        
        let query = orQuery.length > 0 ? { $or: orQuery } : {};
        
        // Determine user type
        if (email || userId) {
          userType = 'verified';
        } else {
          userType = 'anonymous';
        }

        // Check if there's an existing chat session that needs to be linked
        if (email && anonId) {
          // For verified users, ALWAYS check if there's an anonymous chat that should be linked
          const anonymousChat = await db.collection('supportChats').findOne({ anonId });
          if (anonymousChat) {
            // Link the anonymous chat to the verified user
            await linkAnonymousChatToUser(db, anonId, email, userId);
            // Update query to use email since we just linked it
            query = { email };
            // Notify admin that chat list should be refreshed
            io.emit('chat_updated');
          } else {
            }
        }

        // Ensure existing chats have userId stored (migration for existing data)
        if (email && userId) {
          const existingChat = await db.collection('supportChats').findOne({ email });
          if (existingChat && !existingChat.userId) {
            await db.collection('supportChats').updateOne(
              { email },
              { $set: { userId: userId } }
            );
          }
        }

        // Handle logout scenario: if user has userId but no email, find chat by userId
        if ((!email || email === null) && userId) {
          // First, try to get user email from database
          const userEmail = await getUserEmailByUserId(db, userId);
          if (userEmail) {
            email = userEmail; // Set email for the new chat record
            // Update the query to include the found email
            orQuery = [];
            if (anonId) orQuery.push({ anonId });
            if (email) orQuery.push({ email });
            if (userId) orQuery.push({ userId });
            query = orQuery.length > 0 ? { $or: orQuery } : {};
          } else {
            }
        }

        // Additional safety check: ensure we're not cross-contaminating user records
        if (userId && query.$or) {
          const hasConflictingUserId = query.$or.some(condition =>
            condition.userId && condition.userId !== userId
          );
          if (hasConflictingUserId) {
            supportChatLog('warn', 'Query has conflicting userId; using userId only', { userId });
            query = { userId };
          }
        }
        
        const result = await db.collection('supportChats').updateOne(
          query,
          {
            $setOnInsert: {
              userType,
              email: email || null,
              anonId: anonId || null,
              createdAt: now
            },
            $set: { 
              updatedAt: now,
              // Always update userId if provided (even on existing records)
              ...(userId && { userId }),
              // Set hasUnread to true for user messages (not admin messages)
              ...(from === 'user' && { hasUnread: true })
            },
            $push: { messages: messageData }
          },
          { upsert: true }
        );
        
      } catch (error) {
        supportChatLog('error', 'Error saving message to database', { error: error?.message || String(error), room, from });
        socket.emit('error', { message: 'Failed to save message' });
      }
    })();
  });

  socket.on('disconnect', (reason) => {
    supportChatLog('info', 'Socket disconnected', { socketId: socket.id, reason: reason || 'unknown' });
  });
});

