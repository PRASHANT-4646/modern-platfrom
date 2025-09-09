'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Eye, Calendar, User, Tag, AlertCircle, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import Image from 'next/image';

export interface ContentCardProps {
  id: string;
  title: string;
  content: string;
  type: 'text' | 'image' | 'url';
  status: 'pending' | 'approved' | 'rejected' | 'escalated';
  submittedBy: string;
  submittedAt: Date;
  tags?: string[];
  priority: 'low' | 'medium' | 'high';
  flags?: number;
  comments?: number;
  className?: string;
  onView?: (id: string) => void;
  showActions?: boolean;
}

export function ContentCard({
  id,
  title,
  content,
  type,
  status,
  submittedBy,
  submittedAt,
  tags = [],
  priority,
  flags = 0,
  comments = 0,
  className,
  onView,
  showActions = true,
}: ContentCardProps) {
  const [imageError, setImageError] = useState(false);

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

  const formatContent = (content: string, type: string) => {
    if (type === 'text') {
      return content.length > 150 ? `${content.substring(0, 150)}...` : content;
    }
    if (type === 'url') {
      return content;
    }
    return content;
  };

  const handleView = () => {
    if (onView) {
      onView(id);
    }
  };

  return (
    <Card className={cn('hover:shadow-md transition-shadow', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg line-clamp-2 mb-2">{title}</CardTitle>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={getStatusVariant(status)} className="capitalize">
                {status}
              </Badge>
              <Badge variant="outline" className={cn('capitalize', getPriorityColor(priority))}>
                {priority}
              </Badge>
              <Badge variant="outline" className="capitalize">
                {type}
              </Badge>
            </div>
          </div>
          {flags > 0 && (
            <div className="flex items-center text-destructive">
              <AlertCircle className="h-4 w-4 mr-1" />
              <span className="text-sm font-medium">{flags}</span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        {type === 'image' && content && !imageError ? (
          <div className="mb-3 rounded-md overflow-hidden border">
            <div className="relative h-48 w-full">
              <Image
                src={content}
                alt={title}
                fill
                className="object-cover"
                onError={() => setImageError(true)}
              />
            </div>
          </div>
        ) : null}

        <p className="text-sm text-muted-foreground mb-3">
          {formatContent(content, type)}
        </p>

        {type === 'url' && (
          <Button variant="outline" size="sm" asChild className="mb-3">
            <a href={content} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3 w-3 mr-1" />
              Visit URL
            </a>
          </Button>
        )}

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {tags.slice(0, 3).map((tag, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                <Tag className="h-3 w-3 mr-1" />
                {tag}
              </Badge>
            ))}
            {tags.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{tags.length - 3} more
              </Badge>
            )}
          </div>
        )}

        <Separator className="my-3" />

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <div className="flex items-center">
              <User className="h-3 w-3 mr-1" />
              <span className="truncate max-w-20">{submittedBy}</span>
            </div>
            <div className="flex items-center">
              <Calendar className="h-3 w-3 mr-1" />
              <span>{new Date(submittedAt).toLocaleDateString()}</span>
            </div>
          </div>
          {comments > 0 && (
            <div className="text-xs text-muted-foreground">
              {comments} comment{comments !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </CardContent>

      {showActions && (
        <CardFooter className="flex justify-between pt-3">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/queue/${id}`}>
              <Eye className="h-4 w-4 mr-2" />
              View Details
            </Link>
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleView}>
              Quick View
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

interface ContentCardSkeletonProps {
  className?: string;
}

export function ContentCardSkeleton({ className }: ContentCardSkeletonProps) {
  return (
    <Card className={cn('animate-pulse', className)}>
      <CardHeader className="pb-3">
        <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
        <div className="flex gap-2">
          <div className="h-5 bg-muted rounded w-16"></div>
          <div className="h-5 bg-muted rounded w-20"></div>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <div className="h-4 bg-muted rounded w-full mb-2"></div>
        <div className="h-4 bg-muted rounded w-2/3 mb-3"></div>
        <Separator className="my-3" />
        <div className="flex justify-between">
          <div className="h-3 bg-muted rounded w-24"></div>
          <div className="h-3 bg-muted rounded w-16"></div>
        </div>
      </CardContent>
      <CardFooter>
        <div className="h-8 bg-muted rounded w-24"></div>
        <div className="h-8 bg-muted rounded w-20 ml-auto"></div>
      </CardFooter>
    </Card>
  );
}