import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

interface DailyDoc {
  date: string;
  dayStart: Date;
  totalChecks: number;
  onlineChecks: number;
  offlineChecks: number;
  hadDowntime?: boolean;
  downtimeWindows?: Array<{ downStart: string; upEnd?: string; duration?: number }>;
}

export async function GET() {
  try {
    const { db } = await connectToDatabase();

    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    start.setUTCDate(start.getUTCDate() - 90);

    const docs = (await db
      .collection('site_status_daily')
      .find({ dayStart: { $gte: start } })
      .sort({ dayStart: 1 })
      .toArray()) as unknown as DailyDoc[];

    const days: Array<{
      date: string;
      uptimePercentage: number;
      hadDowntime: boolean;
      totalChecks: number;
      onlineChecks: number;
      offlineChecks: number;
      downtimeWindows: DailyDoc['downtimeWindows'];
    }> = docs.map((d) => {
      const total = d.totalChecks || 0;
      const online = d.onlineChecks || 0;
      // If no checks were performed, assume 100% uptime (no data = no downtime)
      const uptime = total > 0 ? (online / total) * 100 : 100;
      // Only mark as downtime if we have explicit offline checks AND total checks > 0
      const hadDowntime = total > 0 && Boolean(d.hadDowntime || (d.offlineChecks || 0) > 0);
      return {
        date: d.date,
        uptimePercentage: uptime,
        hadDowntime,
        totalChecks: total,
        onlineChecks: online,
        offlineChecks: d.offlineChecks || 0,
        downtimeWindows: d.downtimeWindows || [],
      };
    });

    return NextResponse.json({ success: true, data: { days } });
  } catch (error: any) {
    console.error('summary route error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}