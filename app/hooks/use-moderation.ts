'use client';

import { useState, useCallback } from 'react';
import useSWR from 'swr';
import { useToast } from './use-toast';
import { 
  approveContent, 
  rejectContent, 
  escalateContent, 
  addComment 
} from '@/actions/moderation-actions';

export interface ModerationItem {
  id: string;
  title: string;
  content: string;
  type: 'text' | 'image' | 'url';
  status: 'pending' | 'approved' | 'rejected' | 'escalated';
  submittedBy: string;
  submittedAt: Date;
  reviewedBy?: string;
  reviewedAt?: Date;
  tags: string[];
  priority: 'low' | 'medium' | 'high';
  flags: number;
  comments: Comment[];
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: Date;
  isDecision: boolean;
}

interface UseModerationOptions {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export function useModeration(options: UseModerationOptions = {}) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  const { page = 1, limit = 10, filters = {}, sortBy = 'submittedAt', sortOrder = 'desc' } = options;
  
  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
    sortBy,
    sortOrder,
    ...filters
  });

  const { data, error, mutate } = useSWR<{
    items: ModerationItem[];
    total: number;
    page: number;
    totalPages: number;
  }>(`/api/moderation?${queryParams}`);

  const handleApprove = useCallback(async (id: string, comment?: string) => {
    setIsLoading(true);
    try {
      const result = await approveContent(id, comment);
      if (result.success) {
        toast({
          title: 'Content Approved',
          description: 'The content has been approved successfully.',
        });
        mutate();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to approve content.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [mutate, toast]);

  const handleReject = useCallback(async (id: string, comment?: string) => {
    setIsLoading(true);
    try {
      const result = await rejectContent(id, comment);
      if (result.success) {
        toast({
          title: 'Content Rejected',
          description: 'The content has been rejected successfully.',
        });
        mutate();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to reject content.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [mutate, toast]);

  const handleEscalate = useCallback(async (id: string, comment?: string) => {
    setIsLoading(true);
    try {
      const result = await escalateContent(id, comment);
      if (result.success) {
        toast({
          title: 'Content Escalated',
          description: 'The content has been escalated for further review.',
        });
        mutate();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to escalate content.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [mutate, toast]);

  const handleAddComment = useCallback(async (id: string, content: string, isDecision: boolean = false) => {
    setIsLoading(true);
    try {
      const result = await addComment(id, content, isDecision);
      if (result.success) {
        toast({
          title: 'Comment Added',
          description: 'Your comment has been added successfully.',
        });
        mutate();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to add comment.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [mutate, toast]);

  return {
    items: data?.items || [],
    total: data?.total || 0,
    page: data?.page || 1,
    totalPages: data?.totalPages || 1,
    isLoading: isLoading || (!data && !error),
    error,
    approve: handleApprove,
    reject: handleReject,
    escalate: handleEscalate,
    addComment: handleAddComment,
    refresh: mutate,
  };
}