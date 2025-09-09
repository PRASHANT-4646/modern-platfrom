'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useToast } from './use-toast';

interface WebSocketMessage {
  type: 'new_submission' | 'status_update' | 'new_comment' | 'notification';
  data: any;
}

export function useWebSocket() {
  const ws = useRef<WebSocket | null>(null);
  const { toast } = useToast();
  const messageHandlers = useRef<Map<string, (data: any) => void>>(new Map());

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/sse`;
    
    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log('WebSocket connected');
    };

    ws.current.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        
        // Call registered handlers for this message type
        const handlers = messageHandlers.current.get(message.type);
        if (handlers) {
          handlers(message.data);
        }

        // Show toast notifications for certain message types
        if (message.type === 'new_submission') {
          toast({
            title: 'New Submission',
            description: 'New content has been submitted for moderation.',
          });
        } else if (message.type === 'status_update') {
          toast({
            title: 'Status Updated',
            description: `Content status has been updated to ${message.data.status}.`,
          });
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.current.onclose = () => {
      console.log('WebSocket disconnected');
      // Attempt to reconnect after a delay
      setTimeout(() => connect(), 3000);
    };

    ws.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }, [toast]);

  const disconnect = useCallback(() => {
    if (ws.current) {
      ws.current.close();
      ws.current = null;
    }
  }, []);

  const subscribe = useCallback((type: string, handler: (data: any) => void) => {
    messageHandlers.current.set(type, handler);
  }, []);

  const unsubscribe = useCallback((type: string) => {
    messageHandlers.current.delete(type);
  }, []);

  const send = useCallback((type: string, data: any) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type, data }));
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    connect();
    
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    connected: ws.current?.readyState === WebSocket.OPEN,
    subscribe,
    unsubscribe,
    send,
  };
}