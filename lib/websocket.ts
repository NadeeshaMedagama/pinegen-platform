import { io } from 'socket.io-client';

// WebSocket configuration for both development and production
const getWebSocketUrl = () => {
  // TEMPORARY: Force development for testing
  if (process.env.NODE_ENV === 'development' || typeof window === 'undefined') {
    return 'ws://localhost:4003';
  }
  
  if (typeof window !== 'undefined') {
    // Client-side: use relative URL for production, localhost for development
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.includes('localhost')) {
      return 'ws://localhost:4003';
    } else {
      // Production: use secure WebSocket without namespace
      return 'wss://api.pinegen.ai';
    }
  }
  return 'ws://localhost:4003'; // Default fallback
};

export const createSocketConnection = () => {
  const url = getWebSocketUrl();
  return io(url, {
    path: '/chat/socket.io/' // Add path for subdirectory routing
  });
}; 