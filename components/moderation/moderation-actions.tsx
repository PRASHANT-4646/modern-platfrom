'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle, XCircle, AlertCircle, MessageCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ModerationActionsProps {
  contentId: string;
  currentStatus: string;
  onStatusChange: (id: string, status: string, comment?: string) => Promise<void>;
  onAddComment: (id: string, content: string, isDecision?: boolean) => Promise<void>;
  isLoading?: boolean;
  className?: string;
}

export function ModerationActions({
  contentId,
  currentStatus,
  onStatusChange,
  onAddComment,
  isLoading = false,
  className,
}: ModerationActionsProps) {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'escalate' | 'comment' | null>(null);
  const [comment, setComment] = useState('');

  const handleAction = async (action: 'approve' | 'reject' | 'escalate' | 'comment') => {
    setActionType(action);
    setIsDialogOpen(true);
  };

  const submitAction = async () => {
    if (!actionType) return;

    try {
      if (actionType === 'comment') {
        await onAddComment(contentId, comment, false);
        toast({
          title: 'Comment added',
          description: 'Your comment has been added successfully.',
        });
      } else {
        const statusMap = {
          approve: 'approved',
          reject: 'rejected',
          escalate: 'escalated',
        };
        await onStatusChange(contentId, statusMap[actionType], comment);
        toast({
          title: 'Content updated',
          description: `Content has been ${statusMap[actionType]} successfully.`,
        });
      }

      setIsDialogOpen(false);
      setComment('');
      setActionType(null);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to perform action. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const getActionConfig = (action: string) => {
    switch (action) {
      case 'approve':
        return {
          title: 'Approve Content',
          description: 'Are you sure you want to approve this content?',
          icon: CheckCircle,
          buttonText: 'Approve',
          variant: 'default' as const,
        };
      case 'reject':
        return {
          title: 'Reject Content',
          description: 'Are you sure you want to reject this content?',
          icon: XCircle,
          buttonText: 'Reject',
          variant: 'destructive' as const,
        };
      case 'escalate':
        return {
          title: 'Escalate Content',
          description: 'Are you sure you want to escalate this content for further review?',
          icon: AlertCircle,
          buttonText: 'Escalate',
          variant: 'default' as const,
        };
      case 'comment':
        return {
          title: 'Add Comment',
          description: 'Add a comment about this content',
          icon: MessageCircle,
          buttonText: 'Add Comment',
          variant: 'outline' as const,
        };
      default:
        return null;
    }
  };

  const actionConfig = actionType ? getActionConfig(actionType) : null;

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {currentStatus === 'pending' && (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleAction('approve')}
            disabled={isLoading}
            className="text-green-600 border-green-200 hover:bg-green-50"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Approve
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleAction('reject')}
            disabled={isLoading}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <XCircle className="h-4 w-4 mr-2" />
            Reject
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleAction('escalate')}
            disabled={isLoading}
            className="text-orange-600 border-orange-200 hover:bg-orange-50"
          >
            <AlertCircle className="h-4 w-4 mr-2" />
            Escalate
          </Button>
        </>
      )}
      
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleAction('comment')}
        disabled={isLoading}
      >
        <MessageCircle className="h-4 w-4 mr-2" />
        Add Comment
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          {actionConfig && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <actionConfig.icon className="h-5 w-5" />
                  {actionConfig.title}
                </DialogTitle>
                <DialogDescription>
                  {actionConfig.description}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <Label htmlFor="comment">Comment (optional)</Label>
                <Textarea
                  id="comment"
                  placeholder="Add any notes or comments about this action..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                />
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false);
                    setComment('');
                    setActionType(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant={actionConfig.variant}
                  onClick={submitAction}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    actionConfig.buttonText
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface QuickActionsProps {
  contentId: string;
  onStatusChange: (id: string, status: string) => Promise<void>;
  isLoading?: boolean;
}

export function QuickActions({ contentId, onStatusChange, isLoading }: QuickActionsProps) {
  const handleQuickAction = async (status: string) => {
    try {
      await onStatusChange(contentId, status);
    } catch (error) {
      console.error('Failed to perform quick action:', error);
    }
  };

  return (
    <div className="flex gap-1">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => handleQuickAction('approved')}
        disabled={isLoading}
        className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100"
        title="Approve"
      >
        <CheckCircle className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => handleQuickAction('rejected')}
        disabled={isLoading}
        className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-100"
        title="Reject"
      >
        <XCircle className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => handleQuickAction('escalated')}
        disabled={isLoading}
        className="h-8 w-8 text-orange-600 hover:text-orange-700 hover:bg-orange-100"
        title="Escalate"
      >
        <AlertCircle className="h-4 w-4" />
      </Button>
    </div>
  );
}