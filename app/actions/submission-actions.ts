'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const submissionSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  type: z.enum(['text', 'image', 'url']),
  tags: z.array(z.string()).optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export async function submitContent(formData: FormData) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    // Extract data from form
    const rawData = {
      title: formData.get('title') as string,
      content: formData.get('content') as string,
      type: formData.get('type') as 'text' | 'image' | 'url',
      tags: formData.get('tags')?.toString().split(',').map(tag => tag.trim()).filter(Boolean) || [],
      priority: formData.get('priority') as 'low' | 'medium' | 'high' || 'medium',
    };

    // Validate input
    const validatedData = submissionSchema.parse(rawData);

    // Create content submission
    const content = await db.content.create({
      data: {
        title: validatedData.title,
        content: validatedData.content,
        type: validatedData.type,
        tags: validatedData.tags,
        priority: validatedData.priority,
        submittedBy: session.user.id,
        status: 'pending',
      },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        action: 'SUBMIT',
        userId: session.user.id,
        contentId: content.id,
        details: `Content submitted by ${session.user.name}`,
      },
    });

    revalidatePath('/dashboard');
    
    return { success: true, id: content.id };
  } catch (error) {
    console.error('Error submitting content:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors[0].message };
    }
    return { success: false, error: 'Failed to submit content' };
  }
}

export async function getUserSubmissions(userId: string, page: number = 1, limit: number = 10) {
  try {
    const skip = (page - 1) * limit;
    
    const [submissions, total] = await Promise.all([
      db.content.findMany({
        where: { submittedBy: userId },
        skip,
        take: limit,
        orderBy: { submittedAt: 'desc' },
        include: {
          reviewedByUser: {
            select: {
              name: true,
              image: true,
            },
          },
          _count: {
            select: {
              comments: true,
              flags: true,
            },
          },
        },
      }),
      db.content.count({
        where: { submittedBy: userId },
      }),
    ]);

    return {
      success: true,
      submissions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  } catch (error) {
    console.error('Error fetching user submissions:', error);
    return { success: false, error: 'Failed to fetch submissions' };
  }
}

export async function deleteSubmission(id: string) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    // Check if user owns the submission or is admin
    const content = await db.content.findUnique({
      where: { id },
    });

    if (!content) {
      return { success: false, error: 'Content not found' };
    }

    if (content.submittedBy !== session.user.id && session.user.role !== 'admin') {
      return { success: false, error: 'Not authorized' };
    }

    // Delete the submission
    await db.content.delete({
      where: { id },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        action: 'DELETE',
        userId: session.user.id,
        contentId: id,
        details: `Content deleted by ${session.user.name}`,
      },
    });

    revalidatePath('/dashboard');
    revalidatePath('/profile');

    return { success: true };
  } catch (error) {
    console.error('Error deleting submission:', error);
    return { success: false, error: 'Failed to delete submission' };
  }
}