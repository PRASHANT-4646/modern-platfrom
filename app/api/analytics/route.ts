import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { UserRole } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Only moderators and admins can access analytics
    if (!['moderator', 'admin'].includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get('timeframe') || '30'; // days
    const moderatorId = searchParams.get('moderatorId');

    const timeframeDays = parseInt(timeframe);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeframeDays);

    // Build where clause for timeframe
    const timeframeWhere = {
      submittedAt: {
        gte: startDate,
      },
    };

    // Build where clause for moderator if specified
    const moderatorWhere = moderatorId ? { reviewedBy: moderatorId } : {};

    const [
      totalSubmissions,
      pendingSubmissions,
      approvedSubmissions,
      rejectedSubmissions,
      escalatedSubmissions,
      averageResolutionTime,
      moderatorStats,
      contentTrend,
      moderatorCount
    ] = await Promise.all([
      // Total submissions
      db.content.count({
        where: timeframeWhere,
      }),

      // Pending submissions
      db.content.count({
        where: {
          ...timeframeWhere,
          status: 'pending',
        },
      }),

      // Approved submissions
      db.content.count({
        where: {
          ...timeframeWhere,
          status: 'approved',
          ...moderatorWhere,
        },
      }),

      // Rejected submissions
      db.content.count({
        where: {
          ...timeframeWhere,
          status: 'rejected',
          ...moderatorWhere,
        },
      }),

      // Escalated submissions
      db.content.count({
        where: {
          ...timeframeWhere,
          status: 'escalated',
          ...moderatorWhere,
        },
      }),

      // Average resolution time (in hours)
      db.content.aggregate({
        where: {
          ...timeframeWhere,
          status: { in: ['approved', 'rejected'] },
          reviewedAt: { not: null },
          submittedAt: { not: null },
          ...moderatorWhere,
        },
        _avg: {
          reviewedAt: true,
          submittedAt: true,
        },
      }),

      // Moderator performance stats
      db.content.groupBy({
        by: ['reviewedBy'],
        where: {
          ...timeframeWhere,
          status: { in: ['approved', 'rejected', 'escalated'] },
          reviewedBy: { not: null },
        },
        _count: {
          id: true,
        },
        _avg: {
          reviewedAt: true,
          submittedAt: true,
        },
      }),

      // Content trend (submissions per day)
      db.content.groupBy({
        by: ['submittedAt'],
        where: timeframeWhere,
        _count: {
          id: true,
        },
        orderBy: {
          submittedAt: 'asc',
        },
      }),

      // Moderator count
      db.user.count({
        where: {
          role: { in: ['moderator', 'admin'] },
        },
      }),
    ]);

    // Calculate average resolution time
    let avgResolutionHours = 0;
    if (averageResolutionTime._avg.reviewedAt && averageResolutionTime._avg.submittedAt) {
      const avgReviewed = averageResolutionTime._avg.reviewedAt.getTime();
      const avgSubmitted = averageResolutionTime._avg.submittedAt.getTime();
      avgResolutionHours = (avgReviewed - avgSubmitted) / (1000 * 60 * 60);
    }

    // Process moderator stats
    const moderatorPerformance = await Promise.all(
      moderatorStats.map(async (stat) => {
        const moderator = await db.user.findUnique({
          where: { id: stat.reviewedBy! },
          select: { name: true, email: true },
        });

        const resolutionTime = stat._avg.reviewedAt && stat._avg.submittedAt
          ? (stat._avg.reviewedAt.getTime() - stat._avg.submittedAt.getTime()) / (1000 * 60 * 60)
          : 0;

        return {
          moderatorId: stat.reviewedBy,
          moderatorName: moderator?.name || 'Unknown',
          moderatorEmail: moderator?.email || '',
          totalReviewed: stat._count.id,
          averageResolutionTime: resolutionTime,
        };
      })
    );

    // Process content trend
    const submissionTrend = contentTrend.map(day => ({
      date: day.submittedAt.toISOString().split('T')[0],
      count: day._count.id,
    }));

    const stats = {
      timeframe: `${timeframe} days`,
      totalSubmissions,
      pendingSubmissions,
      approvedSubmissions,
      rejectedSubmissions,
      escalatedSubmissions,
      resolutionRate: totalSubmissions > 0 
        ? ((approvedSubmissions + rejectedSubmissions) / totalSubmissions) * 100 
        : 0,
      averageResolutionTime: avgResolutionHours,
      moderatorPerformance,
      submissionTrend,
      moderatorCount,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}