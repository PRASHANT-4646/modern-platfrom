import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { validateWithZod, filterSchema, paginationSchema, sortSchema } from '@/lib/validators';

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
    const { query, filters, page = 1, limit = 10, sortBy = 'submittedAt', sortOrder = 'desc' } = body;

    // Validate input
    const pagination = validateWithZod(paginationSchema, { page, limit });
    const filterData = validateWithZod(filterSchema, filters || {});
    const sortData = validateWithZod(sortSchema, { field: sortBy, order: sortOrder });

    // Build where clause
    const where: any = {};

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { content: { contains: query, mode: 'insensitive' } },
        { tags: { hasSome: [query] } },
      ];
    }

    // Apply filters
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

    if (filterData.dateRange?.start) {
      where.submittedAt = { gte: filterData.dateRange.start };
    }

    if (filterData.dateRange?.end) {
      where.submittedAt = { ...where.submittedAt, lte: filterData.dateRange.end };
    }

    // For submitters, only show their own content
    if (session.user.role === 'submitter') {
      where.submittedBy = session.user.id;
    }

    // Execute search with pagination
    const [results, total] = await Promise.all([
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
      items: results,
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages,
      hasNext: pagination.page < totalPages,
      hasPrev: pagination.page > 1,
      query,
      filters: filterData,
    });
  } catch (error) {
    console.error('Error searching content:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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
    const query = searchParams.get('q') || '';

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter is required' },
        { status: 400 }
      );
    }

    // Build where clause
    const where: any = {
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { content: { contains: query, mode: 'insensitive' } },
        { tags: { hasSome: [query] } },
      ],
    };

    // For submitters, only show their own content
    if (session.user.role === 'submitter') {
      where.submittedBy = session.user.id;
    }

    const results = await db.content.findMany({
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
      },
      orderBy: { submittedAt: 'desc' },
      take: 20, // Limit quick search results
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error('Error in quick search:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}