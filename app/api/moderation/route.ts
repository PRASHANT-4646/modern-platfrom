import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { validateWithZod, filterSchema, paginationSchema, sortSchema } from '@/lib/validators';
import { ContentStatus, UserRole } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const sortBy = searchParams.get('sortBy') || 'submittedAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const search = searchParams.get('search') || '';

    // Parse filters
    const filters: any = {};
    
    if (searchParams.get('status')) {
      filters.status = searchParams.get('status')?.split(',') as ContentStatus[];
    }
    
    if (searchParams.get('type')) {
      filters.type = searchParams.get('type')?.split(',');
    }
    
    if (searchParams.get('priority')) {
      filters.priority = searchParams.get('priority')?.split(',');
    }
    
    if (searchParams.get('submittedBy')) {
      filters.submittedBy = searchParams.get('submittedBy');
    }

    if (searchParams.get('reviewedBy')) {
      filters.reviewedBy = searchParams.get('reviewedBy');
    }

    if (searchParams.get('flags')) {
      filters.flags = parseInt(searchParams.get('flags')!);
    }

    // Validate pagination and filters
    const pagination = validateWithZod(paginationSchema, { page, limit });
    const filterData = validateWithZod(filterSchema, filters);
    const sortData = validateWithZod(sortSchema, { field: sortBy, order: sortOrder });

    // Build where clause
    const where: any = {};

    if (filterData.status && filterData.status.length > 0) {
      where.status = { in: filterData.status };
    }

    if (filterData.type && filterData.type.length > 0) {
      where.type = { in: filterData.type };
    }

    if (filterData.priority && filterData.priority.length > 0) {
      where.priority = { in: filterData.priority };
    }

    if (filterData.submittedBy) {
      where.submittedBy = filterData.submittedBy;
    }

    if (filterData.reviewedBy) {
      where.reviewedBy = filterData.reviewedBy;
    }

    if (filterData.flags !== undefined) {
      where.flags = { gte: filterData.flags };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
        { tags: { hasSome: [search] } },
      ];
    }

    // For submitters, only show their own content
    if (session.user.role === 'submitter') {
      where.submittedBy = session.user.id;
    }

    // Fetch data with pagination
    const [content, total] = await Promise.all([
      db.content.findMany({
        where,
        include: {
          submittedByUser: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
          reviewedByUser: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
          comments: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: {
              comments: true,
            },
          },
        },
        orderBy: {
          [sortData.field]: sortData.order,
        },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      db.content.count({ where }),
    ]);

    const totalPages = Math.ceil(total / pagination.limit);

    return NextResponse.json({
      items: content,
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages,
      hasNext: pagination.page < totalPages,
      hasPrev: pagination.page > 1,
    });
  } catch (error) {
    console.error('Error fetching moderation queue:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    const { title, content, type, tags, priority } = body;

    // Validate required fields
    if (!title || !content || !type) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create new content submission
    const newContent = await db.content.create({
      data: {
        title,
        content,
        type,
        tags: tags || [],
        priority: priority || 'medium',
        submittedBy: session.user.id,
        status: 'pending',
      },
      include: {
        submittedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        action: 'SUBMIT',
        userId: session.user.id,
        contentId: newContent.id,
        details: `Content submitted by ${session.user.name}`,
      },
    });

    return NextResponse.json(newContent, { status: 201 });
  } catch (error) {
    console.error('Error creating content:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}