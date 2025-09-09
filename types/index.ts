export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: Date | null;
  image: string | null;
  role: UserRole;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 'submitter' | 'reviewer' | 'moderator' | 'admin';

export interface UserPreferences {
  notifications: NotificationPreferences;
  theme: 'light' | 'dark' | 'system';
  language: string;
  itemsPerPage: number;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  contentApproved: boolean;
  contentRejected: boolean;
  contentEscalated: boolean;
  newComments: boolean;
}

export interface Content {
  id: string;
  title: string;
  content: string;
  type: ContentType;
  status: ContentStatus;
  priority: PriorityLevel;
  tags: string[];
  submittedBy: string;
  submittedAt: Date;
  reviewedBy: string | null;
  reviewedAt: Date | null;
  flags: number;
  createdAt: Date;
  updatedAt: Date;
}

export type ContentType = 'text' | 'image' | 'url';
export type ContentStatus = 'pending' | 'approved' | 'rejected' | 'escalated';
export type PriorityLevel = 'low' | 'medium' | 'high';

export interface Comment {
  id: string;
  content: string;
  userId: string;
  contentId: string;
  isDecision: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLog {
  id: string;
  action: AuditAction;
  userId: string;
  contentId: string | null;
  details: string;
  createdAt: Date;
}

export type AuditAction = 
  | 'SUBMIT'
  | 'APPROVE'
  | 'REJECT'
  | 'ESCALATE'
  | 'COMMENT'
  | 'UPDATE'
  | 'DELETE'
  | 'FLAG';

export interface Notification {
  id: string;
  type: NotificationType;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  link: string | null;
  createdAt: Date;
}

export type NotificationType = 
  | 'info'
  | 'warning'
  | 'success'
  | 'error'
  | 'content_approved'
  | 'content_rejected'
  | 'content_escalated'
  | 'new_comment';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface FilterOptions {
  status?: ContentStatus[];
  type?: ContentType[];
  priority?: PriorityLevel[];
  dateRange?: {
    start: Date | null;
    end: Date | null;
  };
  flags?: number;
  search?: string;
  submittedBy?: string;
  reviewedBy?: string;
}

export interface SortOptions {
  field: string;
  order: 'asc' | 'desc';
}

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface SubmissionFormData {
  title: string;
  content: string;
  type: ContentType;
  tags?: string[];
  priority?: PriorityLevel;
}

export interface CommentFormData {
  content: string;
  isDecision?: boolean;
}

// API Types
export interface AuthResponse {
  user: User;
  token: string;
}

export interface StatsResponse {
  totalSubmissions: number;
  pendingSubmissions: number;
  approvedSubmissions: number;
  rejectedSubmissions: number;
  escalatedSubmissions: number;
  averageResolutionTime: number;
  moderatorCount: number;
}

export interface UserStats {
  submissions: number;
  approved: number;
  rejected: number;
  escalated: number;
  approvalRate: number;
}

// WebSocket Types
export interface WebSocketMessage {
  type: WebSocketMessageType;
  data: any;
  timestamp: Date;
}

export type WebSocketMessageType = 
  | 'new_submission'
  | 'status_update'
  | 'new_comment'
  | 'notification'
  | 'user_online'
  | 'user_offline';