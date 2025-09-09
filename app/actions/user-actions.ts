'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const updateProfileSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  preferences: z.record(z.any()).optional(),
});

export async function updateUserProfile(formData: FormData) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    const rawData = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      preferences: formData.get('preferences') ? JSON.parse(formData.get('preferences') as string) : {},
    };

    const validatedData = updateProfileSchema.parse(rawData);

    // Update user profile
    const updatedUser = await db.user.update({
      where: { id: session.user.id },
      data: {
        name: validatedData.name,
        email: validatedData.email,
        preferences: validatedData.preferences,
      },
    });

    revalidatePath('/profile');

    return { success: true, user: updatedUser };
  } catch (error) {
    console.error('Error updating profile:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors[0].message };
    }
    return { success: false, error: 'Failed to update profile' };
  }
}

export async function getUserStats(userId: string) {
  try {
    const [submissionsCount, approvedCount, rejectedCount, escalatedCount] = await Promise.all([
      db.content.count({ where: { submittedBy: userId } }),
      db.content.count({ where: { submittedBy: userId, status: 'approved' } }),
      db.content.count({ where: { submittedBy: userId, status: 'rejected' } }),
      db.content.count({ where: { submittedBy: userId, status: 'escalated' } }),
    ]);

    return {
      success: true,
      stats: {
        submissions: submissionsCount,
        approved: approvedCount,
        rejected: rejectedCount,
        escalated: escalatedCount,
        approvalRate: submissionsCount > 0 ? (approvedCount / submissionsCount) * 100 : 0,
      },
    };
  } catch (error) {
    console.error('Error fetching user stats:', error);
    return { success: false, error: 'Failed to fetch user stats' };
  }
}

export async function getModerationStats() {
  try {
    const session = await auth();
    if (!session || !session.user || !['moderator', 'admin', 'reviewer'].includes(session.user.role)) {
      return { success: false, error: 'Not authorized' };
    }

    const [
      pendingCount,
      approvedCount,
      rejectedCount,
      escalatedCount,
      totalSubmissions,
      moderatorsCount
    ] = await Promise.all([
      db.content.count({ where: { status: 'pending' } }),
      db.content.count({ where: { status: 'approved' } }),
      db.content.count({ where: { status: 'rejected' } }),
      db.content.count({ where: { status: 'escalated' } }),
      db.content.count(),
      db.user.count({ where: { role: { in: ['moderator', 'admin'] } } }),
    ]);

    return {
      success: true,
      stats: {
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
        escalated: escalatedCount,
        total: totalSubmissions,
        moderators: moderatorsCount,
        resolutionRate: totalSubmissions > 0 
          ? ((approvedCount + rejectedCount) / totalSubmissions) * 100 
          : 0,
      },
    };
  } catch (error) {
    console.error('Error fetching moderation stats:', error);
    return { success: false, error: 'Failed to fetch moderation stats' };
  }
}

export async function updateNotificationPreferences(preferences: any) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    // Update user notification preferences
    await db.user.update({
      where: { id: session.user.id },
      data: {
        preferences: {
          ...session.user.preferences,
          notifications: preferences,
        },
      },
    });

    revalidatePath('/profile');

    return { success: true };
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    return { success: false, error: 'Failed to update notification preferences' };
  }
}

// Add these functions to the existing user-actions.ts file

export async function markNotificationAsRead(notificationId: string) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    // This would typically update the notification in the database
    // For now, we'll simulate the action
    return { success: true };
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { success: false, error: 'Failed to mark notification as read' };
  }
}

export async function markAllNotificationsAsRead() {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    // This would typically update all user notifications in the database
    // For now, we'll simulate the action
    return { success: true };
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return { success: false, error: 'Failed to mark all notifications as read' };
  }
}

export async function getNotifications() {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return { success: false, error: 'Not authenticated' };
    }

    // This would typically fetch notifications from the database
    // For now, we'll return mock data
    const mockNotifications: Notification[] = [
      {
        id: '1',
        type: 'info',
        title: 'New content submitted',
        message: 'A user has submitted new content for moderation',
        read: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
        link: '/queue'
      },
      {
        id: '2',
        type: 'success',
        title: 'Content approved',
        message: 'Your content has been approved by a moderator',
        read: true,
        createdAt: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
      },
      {
        id: '3',
        type: 'warning',
        title: 'Content requires attention',
        message: 'A piece of content has been escalated for review',
        read: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
        link: '/queue'
      },
    ];

    return { success: true, notifications: mockNotifications };
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return { success: false, error: 'Failed to fetch notifications' };
  }
}