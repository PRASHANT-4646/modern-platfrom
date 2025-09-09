'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ModerationActions } from '@/components/moderation/moderation-actions';
import { useModeration } from '@/hooks/use-moderation';
import { useToast } from '@/hooks/use-toast';
import { formatDate, getInitials } from '@/lib/utils';
import { Eye, Calendar, User, ArrowLeft, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface ContentDetailPageProps {
  params: { id: string };
}

export default function ContentDetailPage({ params }: ContentDetailPageProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  const [comment, setComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { items, approve, reject, escalate, addComment, refresh } = useModeration({
    filters: { id: params.id },
    limit: 1,
  });

  const content = items[0];

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'loading') return;
    
    if (!session) {
      router.push('/auth/login');
      return;
    }

    // For submitters, only allow access to their own content
    if (session.user.role === 'submitter' && content && content.submittedBy !== session.user.id) {
      router.push('/dashboard');
    }

    // For moderators/reviewers, allow access to all content
    if (!['reviewer', 'moderator', 'admin', 'submitter'].includes(session.user.role)) {
      router.push('/dashboard');
    }
  }, [session, status, router, content]);

  if (status === 'loading') {
    return <div>Loading...</div>;
  }

  if (!content) {
    notFound();
  }

  const handleStatusChange = async (id: string, status: string, comment?: string) => {
    setIsLoading(true);
    try {
      if (status === 'approved') {
        await approve(id, comment);
      } else if (status === 'rejected') {
        await reject(id, comment);
      } else if (status === 'escalated') {
        await escalate(id, comment);
      }
      refresh();
    } catch (error) {
      console.error('Error changing status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return;

    setIsLoading(true);
    try {
      await addComment(content.id, comment);
      setComment('');
      refresh();
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'approved':
        return 'success';
      case 'rejected':
        return 'destructive';
      case 'escalated':
        return 'warning';
      default:
        return 'secondary';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="flex-1 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/queue">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Content Details</h1>
          <p className="text-muted-foreground">
            Review and moderate this submission
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Content Card */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{content.title}</CardTitle>
                  <CardDescription>
                    Submitted by {content.submittedBy} • {formatDate(content.submittedAt)}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={getStatusVariant(content.status)} className="capitalize">
                    {content.status}
                  </Badge>
                  <Badge variant="outline" className={getPriorityColor(content.priority)}>
                    {content.priority}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {content.type === 'image' && (
                <div className="rounded-lg overflow-hidden border">
                  <Image
                    src={content.content}
                    alt={content.title}
                    width={800}
                    height={400}
                    className="w-full h-auto object-contain"
                  />
                </div>
              )}

              {content.type === 'text' && (
                <div className="prose max-w-none">
                  <p className="text-gray-700">{content.content}</p>
                </div>
              )}

              {content.type === 'url' && (
                <div>
                  <p className="text-gray-700 mb-2">URL:</p>
                  <a
                    href={content.content}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 break-all"
                  >
                    {content.content}
                  </a>
                </div>
              )}

              {content.tags && content.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {content.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Comments Section */}
          <Card>
            <CardHeader>
              <CardTitle>Comments</CardTitle>
              <CardDescription>
                Discussion and decision notes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Add Comment */}
              <div className="space-y-2">
                <Textarea
                  placeholder="Add a comment..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                />
                <Button 
                  onClick={handleAddComment}
                  disabled={!comment.trim() || isLoading}
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Add Comment
                </Button>
              </div>

              {/* Comments List */}
              <div className="space-y-4">
                {content.comments?.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <Avatar>
                      <AvatarImage src={comment.user.image} />
                      <AvatarFallback>{getInitials(comment.user.name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{comment.user.name}</span>
                        {comment.isDecision && (
                          <Badge variant="outline" className="text-xs">
                            Decision
                          </Badge>
                        )}
                        <span className="text-sm text-muted-foreground">
                          {formatDate(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm">{comment.content}</p>
                    </div>
                  </div>
                ))}

                {(!content.comments || content.comments.length === 0) && (
                  <p className="text-center text-muted-foreground py-8">
                    No comments yet
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Moderation Actions */}
          {content.status === 'pending' && (
            <Card>
              <CardHeader>
                <CardTitle>Moderation Actions</CardTitle>
                <CardDescription>
                  Make a decision on this content
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ModerationActions
                  contentId={content.id}
                  currentStatus={content.status}
                  onStatusChange={handleStatusChange}
                  onAddComment={addComment}
                  isLoading={isLoading}
                />
              </CardContent>
            </Card>
          )}

          {/* Submission Details */}
          <Card>
            <CardHeader>
              <CardTitle>Submission Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Submitted By</p>
                  <p className="text-sm text-muted-foreground">{content.submittedBy}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Submitted At</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(content.submittedAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Eye className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Content Type</p>
                  <p className="text-sm text-muted-foreground capitalize">{content.type}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-4 w-4 bg-muted-foreground rounded-full" />
                <div>
                  <p className="text-sm font-medium">Flags</p>
                  <p className="text-sm text-muted-foreground">{content.flags}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Review History */}
          {content.reviewedBy && (
            <Card>
              <CardHeader>
                <CardTitle>Review History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Reviewed By</p>
                    <p className="text-sm text-muted-foreground">{content.reviewedBy}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Reviewed At</p>
                    <p className="text-sm text-muted-foreground">
                      {content.reviewedAt ? formatDate(content.reviewedAt) : 'Not reviewed'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}