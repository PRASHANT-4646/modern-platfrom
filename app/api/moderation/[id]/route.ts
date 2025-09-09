import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { ContentStatus, UserRole } from '@/types';

interface RouteParams {
  params: { id: string };
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const content = await db.content.findUnique({
      where: { id: params.id },
      include: {
        submittedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            role: true,
          },
        },
        reviewedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            role: true,
          },
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                role: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        auditLogs: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!content) {
      return NextResponse.json(
        { error: 'Content not found' },
        { status: 404 }
      );
    }

    // For submitters, only allow access to their own content
    if (session.user.role === 'submitter' && content.submittedBy !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    return NextResponse.json(content);
  } catch (error) {
    console.error('Error fetching content:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check permissions - only moderators, reviewers, and admins can update content
    if (!['moderator', 'reviewer', 'admin'].includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { status, priority, comment } = body;

    const content = await db.content.findUnique({
      where: { id: params.id },
    });

    if (!content) {
      return NextResponse.json(
        { error: 'Content not found' },
        { status: 404 }
      );
    }

    const updateData: any = {};
    let action: string = 'UPDATE';

    if (status && status !== content.status) {
      updateData.status = status;
      updateData.reviewedBy = session.user.id;
      updateData.reviewedAt = new Date();
      
      // Set action based on status change
      if (status === 'approved') action = 'APPROVE';
      else if (status === 'rejected') action = 'REJECT';
      else if (status === 'escalated') action = 'ESCALATE';
    }

    if (priority && priority !== content.priority) {
      updateData.priority = priority;
    }

    const updatedContent = await db.content.update({
      where: { id: params.id },
      data: updateData,
      include: {
        submittedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        action: action as any,
        userId: session.user.id,
        contentId: params.id,
        details: `Content ${action.toLowerCase()}d by ${session.user.name}${comment ? `: ${comment}` : ''}`,
      },
    });

    // Add comment if provided
    if (comment) {
      await db.comment.create({
        data: {
          content: comment,
          userId: session.user.id,
          contentId: params.id,
          isDecision: true,
        },
      });
    }

    return NextResponse.json(updatedContent);
  } catch (error) {
    console.error('Error updating content:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const content = await db.content.findUnique({
      where: { id: params.id },
    });

    if (!content) {
      return NextResponse.json(
        { error: 'Content not found' },
        { status: 404 }
      );
    }

    // Only allow deletion by admins or the original submitter
    if (session.user.role !== 'admin' && content.submittedBy !== session.user.id) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Delete related records first
    await db.comment.deleteMany({
      where: { contentId: params.id },
    });

    await db.auditLog.deleteMany({
      where: { contentId: params.id },
    });

    await db.content.delete({
      where: { id: params.id },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        action: 'DELETE',
        userId: session.user.id,
        contentId: params.id,
        details: `Content deleted by ${session.user.name}`,
      },
    });

    return NextResponse.json({ message: 'Content deleted successfully' });
  } catch (error) {
    console.error('Error deleting content:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}