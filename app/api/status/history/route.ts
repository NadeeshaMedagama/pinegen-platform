import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const hours = parseInt(searchParams.get('hours') || '2'); // Default to 2 hours

    const { db } = await connectToDatabase();

    // Get recent status changes for the last 2 hours (derived from site_status)
    const twoHoursAgo = new Date();
    twoHoursAgo.setHours(twoHoursAgo.getHours() - hours);

    // Get status records for the last 2 hours
    const recentStatusRecords = await db.collection('site_status')
      .find({
        timestamp: { $gte: twoHoursAgo }
      })
      .sort({ timestamp: -1 })
      .toArray();

    // Derive status changes from the status records
    const statusChanges = [];
    for (let i = 0; i < recentStatusRecords.length - 1; i++) {
      const current = recentStatusRecords[i];
      const previous = recentStatusRecords[i + 1];
      
      if (current.isOnline !== previous.isOnline) {
        statusChanges.push({
          type: current.isOnline ? 'up' : 'down',
          timestamp: current.timestamp,
        });
      }
    }

    // Get uptime statistics for the last 2 hours
    const startDate = new Date();
    startDate.setHours(startDate.getHours() - hours);

    const statusRecordsForUptime = await db.collection('site_status')
      .find({
        timestamp: { $gte: startDate }
      })
      .sort({ timestamp: -1 })
      .toArray();

    // Calculate uptime percentage
    const totalChecks = statusRecordsForUptime.length;
    const onlineChecks = statusRecordsForUptime.filter(s => s.isOnline).length;
    // Default to 100% uptime if no data (no data = no downtime)
    const uptimePercentage = totalChecks > 0 ? (onlineChecks / totalChecks) * 100 : 100;

    // Get current status and recent records
    const recentStatuses = await db.collection('site_status')
      .find({})
      .sort({ timestamp: -1 })
      .toArray();
    
    // Default to online if no status records exist
    const currentStatus = recentStatuses[0] || {
      isOnline: true,
      timestamp: new Date(),
      responseTime: 0,
      statusCode: 200,
    };
    const recentRecords = recentStatuses.slice(0, 10); // Last 10 status checks

    // No current downtime - site is always online now
    const currentDowntime = null;

    // Get recent downtime periods (derived from site_status)
    const downtimePeriods = [];
    const statusRecordsForDowntime = await db.collection('site_status')
      .find({
        timestamp: { $gte: startDate }
      })
      .sort({ timestamp: -1 })
      .toArray();

    // Find downtime periods by looking for transitions from online to offline
    for (let i = 0; i < statusRecordsForDowntime.length - 1; i++) {
      const current = statusRecordsForDowntime[i];
      const next = statusRecordsForDowntime[i + 1];
      
      if (!current.isOnline && next.isOnline) {
        // Found a downtime period (offline followed by online)
        downtimePeriods.push({
          downTime: current.timestamp,
          upTime: next.timestamp,
          duration: current.timestamp.getTime() - next.timestamp.getTime()
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        currentStatus,
        currentDowntime,
        statusChanges: statusChanges.slice(0, 10), // Last 10 changes
        recentRecords, // Last 10 status records
        uptimePercentage: Math.round(uptimePercentage * 100) / 100,
        totalChecks,
        onlineChecks,
        downtimePeriods,
        period: `${hours} hours`
      }
    });

  } catch (error: any) {
    console.error('Status history error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
} 