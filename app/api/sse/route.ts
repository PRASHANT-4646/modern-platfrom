import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return new Response('Unauthorized', { status: 401 });
    }

    // Set up SSE headers
    const headers = new Headers({
      'Content-Type': 'text/event-stream',
      'Connection': 'keep-alive',
      'Cache-Control': 'no-cache, no-transform',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    });

    const stream = new ReadableStream({
      async start(controller) {
        // Send initial connection event
        const data = JSON.stringify({
          type: 'connected',
          message: 'SSE connection established',
          userId: session.user.id,
          timestamp: new Date().toISOString(),
        });

        controller.enqueue(`data: ${data}\n\n`);

        // Keep connection alive with heartbeats
        const heartbeatInterval = setInterval(() => {
          const heartbeat = JSON.stringify({
            type: 'heartbeat',
            timestamp: new Date().toISOString(),
          });
          controller.enqueue(`data: ${heartbeat}\n\n`);
        }, 30000); // Every 30 seconds

        // Clean up on connection close
        request.signal.addEventListener('abort', () => {
          clearInterval(heartbeatInterval);
          controller.close();
        });
      },
    });

    return new Response(stream, { headers });
  } catch (error) {
    console.error('SSE connection error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}

// Prevent other HTTP methods
export async function POST() {
  return new Response('Method not allowed', { status: 405 });
}

export async function PUT() {
  return new Response('Method not allowed', { status: 405 });
}

export async function DELETE() {
  return new Response('Method not allowed', { status: 405 });
}

export async function PATCH() {
  return new Response('Method not allowed', { status: 405 });
}