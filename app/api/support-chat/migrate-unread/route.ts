import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const { db } = await connectToDatabase();
    
    // Starting migration: Adding hasUnread field to existing messages
    
    // First, get all support chats to see what we're working with
    const totalChats = await db.collection('supportChats').countDocuments();
    
    // Find chats that have USER messages without hasUnread field
    const chatsWithUnmigratedMessages = await db.collection('supportChats').find({
      'messages': { 
        $elemMatch: { 
          'from': 'user',
          'hasUnread': { $exists: false } 
        } 
      }
    }).toArray();
    
    // Chats with unmigrated messages found
    
    if (chatsWithUnmigratedMessages.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No migration needed - all messages already have hasUnread field',
        totalChats,
        migratedChats: 0,
        migratedMessages: 0
      });
    }
    
    let migratedChats = 0;
    let migratedMessages = 0;
    
    // Process each chat that needs migration
    for (const chat of chatsWithUnmigratedMessages) {
      // Processing chat
      
      let hasUpdates = false;
      let chatMigratedMessages = 0;
      
      // Process each message in the chat
      const updatedMessages = chat.messages.map((message: any) => {
        // Only add hasUnread field if it doesn't exist
        if (message.hasUnread === undefined) {
          chatMigratedMessages++;
          hasUpdates = true;
          
          // Add hasUnread field based on message type
          return {
            ...message,
            hasUnread: message.from === 'user' ? false : undefined // Only user messages get hasUnread field
          };
        }
        return message;
      });
      
      // Remove undefined hasUnread fields (for admin messages)
      const cleanedMessages = updatedMessages.map((message: any) => {
        if (message.hasUnread === undefined) {
          const { hasUnread, ...messageWithoutUnread } = message;
          return messageWithoutUnread;
        }
        return message;
      });
      
      if (hasUpdates) {
        // Update the chat with migrated messages
        const updateResult = await db.collection('supportChats').updateOne(
          { _id: chat._id },
          { 
            $set: { 
              messages: cleanedMessages,
              updatedAt: new Date().toISOString()
            }
          }
        );
        
        if (updateResult.modifiedCount > 0) {
          migratedChats++;
          migratedMessages += chatMigratedMessages;
          // Migrated chat successfully
        } else {
          console.error(`[SERVER] Failed to migrate chat ${chat._id}`);
        }
      }
    }
    
    // Now update thread-level hasUnread status based on migrated messages
    // Updating thread-level hasUnread status
    
    const threadUpdateResult = await db.collection('supportChats').updateMany(
      {},
      [
        {
          $set: {
            hasUnread: {
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: "$messages",
                      cond: { 
                        $and: [
                          { $eq: ["$$this.from", "user"] },
                          { $eq: ["$$this.hasUnread", true] }
                        ]
                      }
                    }
                  }
                },
                0
              ]
            }
          }
        }
      ]
    );
    
    // Migration completed successfully
    
    return NextResponse.json({
      success: true,
      message: 'Migration completed successfully',
      totalChats,
      chatsWithUnmigratedMessages: chatsWithUnmigratedMessages.length,
      migratedChats,
      migratedMessages,
      threadUpdates: threadUpdateResult.modifiedCount
    });
    
  } catch (error: any) {
    console.error('❌ Migration error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        message: 'Migration failed'
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check migration status
export async function GET(request: NextRequest) {
  try {
    const { db } = await connectToDatabase();
    
    // Count total chats
    const totalChats = await db.collection('supportChats').countDocuments();
    
    // Count chats with unmigrated USER messages
    const chatsWithUnmigratedMessages = await db.collection('supportChats').countDocuments({
      'messages': { 
        $elemMatch: { 
          'from': 'user',
          'hasUnread': { $exists: false } 
        } 
      }
    });
    
    // Count total messages
    const allChats = await db.collection('supportChats').find({}).toArray();
    let totalMessages = 0;
    let migratedMessages = 0;
    let unmigratedMessages = 0;
    
    allChats.forEach(chat => {
      if (chat.messages) {
        chat.messages.forEach((message: any) => {
          totalMessages++;
          if (message.hasUnread !== undefined) {
            migratedMessages++;
          } else {
            unmigratedMessages++;
          }
        });
      }
    });
    
    return NextResponse.json({
      totalChats,
      chatsWithUnmigratedMessages,
      migrationNeeded: chatsWithUnmigratedMessages > 0,
      totalMessages,
      migratedMessages,
      unmigratedMessages,
      migrationProgress: totalMessages > 0 ? (migratedMessages / totalMessages * 100).toFixed(2) + '%' : '0%'
    });
    
  } catch (error: any) {
    console.error('❌ Status check error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
