'use client';

import { useState, useCallback } from 'react';
import useSWR from 'swr';
import { useToast } from './use-toast';
import { submitContent } from '@/actions/submission-actions';

export interface SubmissionData {
  title: string;
  content: string;
  type: 'text' | 'image' | 'url';
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
}

export function useSubmission() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(async (data: SubmissionData) => {
    setIsSubmitting(true);
    try {
      const result = await submitContent(data);
      if (result.success) {
        toast({
          title: 'Content Submitted',
          description: 'Your content has been submitted for moderation.',
        });
        return { success: true, id: result.id };
      } else {
        toast({
          title: 'Submission Failed',
          description: result.error || 'Failed to submit content.',
          variant: 'destructive',
        });
        return { success: false, error: result.error };
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
      return { success: false, error: 'An unexpected error occurred' };
    } finally {
      setIsSubmitting(false);
    }
  }, [toast]);

  return {
    submit: handleSubmit,
    isSubmitting,
  };
}

export function useUserSubmissions(userId?: string) {
  const { data, error, mutate } = useSWR<{
    items: any[];
    total: number;
  }>(userId ? `/api/moderation?submittedBy=${userId}` : null);

  return {
    submissions: data?.items || [],
    total: data?.total || 0,
    isLoading: !data && !error,
    error,
    refresh: mutate,
  };
}