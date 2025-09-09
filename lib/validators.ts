import { z } from 'zod';

// Auth Validators
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Content Validators
export const submissionSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(100, 'Title must be less than 100 characters'),
  content: z.string().min(1, 'Content is required'),
  type: z.enum(['text', 'image', 'url']),
  tags: z.array(z.string()).optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export const contentUpdateSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(100, 'Title must be less than 100 characters')
    .optional(),
  content: z.string().min(1, 'Content is required').optional(),
  tags: z.array(z.string()).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
});

// Comment Validators
export const commentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty'),
  isDecision: z.boolean().default(false),
});

// User Validators
export const userUpdateSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  email: z.string().email('Invalid email address').optional(),
  preferences: z.object({
    notifications: z.object({
      email: z.boolean(),
      push: z.boolean(),
      contentApproved: z.boolean(),
      contentRejected: z.boolean(),
      contentEscalated: z.boolean(),
      newComments: z.boolean(),
    }),
    theme: z.enum(['light', 'dark', 'system']),
    language: z.string(),
    itemsPerPage: z.number().min(5).max(100),
  }).optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "New passwords don't match",
  path: ["confirmPassword"],
});

// Filter Validators
export const filterSchema = z.object({
  status: z.array(z.enum(['pending', 'approved', 'rejected', 'escalated'])).optional(),
  type: z.array(z.enum(['text', 'image', 'url'])).optional(),
  priority: z.array(z.enum(['low', 'medium', 'high'])).optional(),
  dateRange: z.object({
    start: z.date().nullable().optional(),
    end: z.date().nullable().optional(),
  }).optional(),
  flags: z.number().min(0).optional(),
  search: z.string().optional(),
  submittedBy: z.string().optional(),
  reviewedBy: z.string().optional(),
});

export const sortSchema = z.object({
  field: z.string(),
  order: z.enum(['asc', 'desc']),
});

// Pagination Validators
export const paginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
});

// API Response Validators
export const apiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional(),
  message: z.string().optional(),
});

export const paginatedResponseSchema = <T extends z.ZodTypeAny>(schema: T) => 
  z.object({
    items: z.array(schema),
    total: z.number(),
    page: z.number(),
    limit: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrev: z.boolean(),
  });

// Utility function for validating with Zod
export function validateWithZod<T extends z.ZodTypeAny>(
  schema: T,
  data: unknown
): z.infer<T> {
  const result = schema.safeParse(data);
  
  if (!result.success) {
    const errors = result.error.errors.map(error => ({
      path: error.path.join('.'),
      message: error.message,
    }));
    
    throw new Error(
      `Validation failed: ${JSON.stringify(errors)}`
    );
  }
  
  return result.data;
}

// Utility function for parsing form data
export function parseFormData<T extends z.ZodTypeAny>(
  schema: T,
  formData: FormData
): z.infer<T> {
  const data: Record<string, any> = {};
  
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) {
      // Handle file uploads
      data[key] = value;
    } else {
      // Try to parse JSON for complex fields
      try {
        data[key] = JSON.parse(value);
      } catch {
        data[key] = value;
      }
    }
  }
  
  return validateWithZod(schema, data);
}