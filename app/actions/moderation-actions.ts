'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const approveSchema = z.object({
  id: z.string(),
  comment: z.string().optional(),
});

const rejectSchema = z.object({
  id: z.string(),
  comment: z.string().optional(),
});

const escalateSchema = z.object({
  id: z.string(),
  comment: z.string().optional(),
});

const commentSchema = z.object({
  id: z.string(),
  content: z.string().min(1),
  isDecision: z.boolean().default(false),
});

export async function approveContent(id: string, comment?: string) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    const validatedData = approveSchema.parse({ id, comment });

    // Check if user has permission to approve content
    if (!['reviewer', 'moderator', 'admin'].includes(session.user.role)) {
      return { success: false, error: 'Insufficient permissions' };
    }

    // Update content status
    const updatedContent = await db.content.update({
      where: { id: validatedData.id },
      data: {
        status: 'approved',
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
      },
    });

    // Add comment if provided
    if (validatedData.comment) {
      await db.comment.create({
        data: {
          content: validatedData.comment,
          userId: session.user.id,
          contentId: validatedData.id,
          isDecision: true,
        },
      });
    }

    // Create audit log
    await db.auditLog.create({
      data: {
        action: 'APPROVE',
        userId: session.user.id,
        contentId: validatedData.id,
        details: `Content approved by ${session.user.name}`,
      },
    });

    revalidatePath('/queue');
    revalidatePath(`/queue/${id}`);

    return { success: true, content: updatedContent };
  } catch (error) {
    console.error('Error approving content:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' };
    }
    return { success: false, error: 'Failed to approve content' };
  }
}

export async function rejectContent(id: string, comment?: string) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    const validatedData = rejectSchema.parse({ id, comment });

    // Check if user has permission to reject content
    if (!['reviewer', 'moderator', 'admin'].includes(session.user.role)) {
      return { success: false, error: 'Insufficient permissions' };
    }

    // Update content status
    const updatedContent = await db.content.update({
      where: { id: validatedData.id },
      data: {
        status: 'rejected',
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
      },
    });

    // Add comment if provided
    if (validatedData.comment) {
      await db.comment.create({
        data: {
          content: validatedData.comment,
          userId: session.user.id,
          contentId: validatedData.id,
          isDecision: true,
        },
      });
    }

    // Create audit log
    await db.auditLog.create({
      data: {
        action: 'REJECT',
        userId: session.user.id,
        contentId: validatedData.id,
        details: `Content rejected by ${session.user.name}`,
      },
    });

    revalidatePath('/queue');
    revalidatePath(`/queue/${id}`);

    return { success: true, content: updatedContent };
  } catch (error) {
    console.error('Error rejecting content:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' };
    }
    return { success: false, error: 'Failed to reject content' };
  }
}

export async function escalateContent(id: string, comment?: string) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    const validatedData = escalateSchema.parse({ id, comment });

    // Check if user has permission to escalate content
    if (!['reviewer', 'moderator', 'admin'].includes(session.user.role)) {
      return { success: false, error: 'Insufficient permissions' };
    }

    // Update content status
    const updatedContent = await db.content.update({
      where: { id: validatedData.id },
      data: {
        status: 'escalated',
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        priority: 'high', // Escalated content gets high priority
      },
    });

    // Add comment if provided
    if (validatedData.comment) {
      await db.comment.create({
        data: {
          content: validatedData.comment,
          userId: session.user.id,
          contentId: validatedData.id,
          isDecision: true,
        },
      });
    }

    // Create audit log
    await db.auditLog.create({
      data: {
        action: 'ESCALATE',
        userId: session.user.id,
        contentId: validatedData.id,
        details: `Content escalated by ${session.user.name}`,
      },
    });

    revalidatePath('/queue');
    revalidatePath(`/queue/${id}`);

    return { success: true, content: updatedContent };
  } catch (error) {
    console.error('Error escalating content:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' };
    }
    return { success: false, error: 'Failed to escalate content' };
  }
}

export async function addComment(id: string, content: string, isDecision: boolean = false) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    const validatedData = commentSchema.parse({ id, content, isDecision });

    // Add comment
    const newComment = await db.comment.create({
      data: {
        content: validatedData.content,
        userId: session.user.id,
        contentId: validatedData.id,
        isDecision: validatedData.isDecision,
      },
      include: {
        user: {
          select: {
            name: true,
            image: true,
          },
        },
      },
    });

    // Create audit log for decision comments
    if (validatedData.isDecision) {
      await db.auditLog.create({
        data: {
          action: 'COMMENT',
          userId: session.user.id,
          contentId: validatedData.id,
          details: `Decision comment added by ${session.user.name}`,
        },
      });
    }

    revalidatePath(`/queue/${id}`);

    return { success: true, comment: newComment };
  } catch (error) {
    console.error('Error adding comment:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' };
    }
    return { success: false, error: 'Failed to add comment' };
  }
}