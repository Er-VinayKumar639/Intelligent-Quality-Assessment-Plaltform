import React from 'react';
import { io } from 'socket.io-client';
import authService from './auth';

class WebSocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.listeners = new Map();
  }

  // Initialize WebSocket connection
  connect() {
    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    const token = authService.getToken();
    if (!token) {
      console.warn('No authentication token available for WebSocket connection');
      return null;
    }

    const wsUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:3001';
    
    this.socket = io(wsUrl, {
      auth: {
        token
      },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      forceNew: true
    });

    this.setupEventHandlers();
    
    return this.socket;
  }

  // Setup socket event handlers
  setupEventHandlers() {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('WebSocket connected:', this.socket.id);
      this.isConnected = true;
      this.reconnectAttempts = 0;
      
      // Send authentication data
      const user = authService.getCurrentUser();
      if (user) {
        this.socket.emit('authenticate', {
          token: authService.getToken(),
          userId: user.userId,
          userRole: user.role,
          department: user.department
        });
      }

      // Emit custom connect event
      this.emit('websocket:connected', { socketId: this.socket.id });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
      this.isConnected = false;
      this.emit('websocket:disconnected', { reason });

      // Auto-reconnect for certain disconnect reasons
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, try to reconnect
        this.handleReconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this.isConnected = false;
      this.emit('websocket:error', { error: error.message });
      this.handleReconnect();
    });

    // Authentication events
    this.socket.on('auth-success', (data) => {
      console.log('WebSocket authentication successful:', data);
      this.emit('auth:success', data);
    });

    this.socket.on('auth-error', (data) => {
      console.error('WebSocket authentication failed:', data);
      this.emit('auth:error', data);
      // Disconnect and don't auto-reconnect on auth errors
      this.disconnect();
    });

    // Assessment events
    this.socket.on('assessment-created', (data) => {
      this.emit('assessment:created', data);
    });

    this.socket.on('assessment-updated', (data) => {
      this.emit('assessment:updated', data);
    });

    this.socket.on('assessment-deleted', (data) => {
      this.emit('assessment:deleted', data);
    });

    this.socket.on('assessment-analyzed', (data) => {
      this.emit('assessment:analyzed', data);
    });

    // Comment events
    this.socket.on('comment-added', (data) => {
      this.emit('comment:added', data);
    });

    // User events
    this.socket.on('user-connected', (data) => {
      this.emit('user:connected', data);
    });

    this.socket.on('user-disconnected', (data) => {
      this.emit('user:disconnected', data);
    });

    this.socket.on('user-presence-update', (data) => {
      this.emit('user:presence', data);
    });

    // Room events
    this.socket.on('room-joined', (data) => {
      this.emit('room:joined', data);
    });

    this.socket.on('room-left', (data) => {
      this.emit('room:left', data);
    });

    this.socket.on('user-joined-room', (data) => {
      this.emit('room:user-joined', data);
    });

    this.socket.on('user-left-room', (data) => {
      this.emit('room:user-left', data);
    });

    // Notification events
    this.socket.on('notification', (data) => {
      this.emit('notification:received', data);
    });

    // System events
    this.socket.on('system-maintenance', (data) => {
      this.emit('system:maintenance', data);
    });

    // Ping/Pong for connection health
    this.socket.on('pong', (data) => {
      // Handle pong response if needed
    });

    // Generic error handler
    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
      this.emit('websocket:error', { error });
    });
  }

  // Handle reconnection logic
  handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.emit('websocket:max-reconnect-attempts');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff

    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.isConnected) {
        this.connect();
      }
    }, delay);
  }

  // Disconnect WebSocket
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnected = false;
    this.reconnectAttempts = 0;
  }

  // Join a room
  joinRoom(room, type) {
    if (this.socket && this.isConnected) {
      this.socket.emit('join-room', { room, type });
    }
  }

  // Leave a room
  leaveRoom(room) {
    if (this.socket && this.isConnected) {
      this.socket.emit('leave-room', { room });
    }
  }

  // Send assessment update
  sendAssessmentUpdate(assessmentId, type, updateData) {
    if (this.socket && this.isConnected) {
      this.socket.emit('assessment-update', {
        assessmentId,
        type,
        updateData
      });
    }
  }

  // Send new comment
  sendComment(assessmentId, comment) {
    if (this.socket && this.isConnected) {
      this.socket.emit('new-comment', {
        assessmentId,
        comment
      });
    }
  }

  // Update user presence
  updatePresence(status, activity) {
    if (this.socket && this.isConnected) {
      this.socket.emit('user-presence', {
        status, // online, away, busy
        activity // viewing, editing, etc.
      });
    }
  }

  // Send ping to check connection health
  ping() {
    if (this.socket && this.isConnected) {
      this.socket.emit('ping');
    }
  }

  // Event listener management
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  // Emit custom events to registered listeners
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in WebSocket event listener for ${event}:`, error);
        }
      });
    }
  }

  // Get connection status
  isConnectedToServer() {
    return this.socket && this.socket.connected;
  }

  // Get socket ID
  getSocketId() {
    return this.socket ? this.socket.id : null;
  }

  // Get connection stats
  getConnectionStats() {
    return {
      isConnected: this.isConnected,
      socketId: this.getSocketId(),
      reconnectAttempts: this.reconnectAttempts,
      transport: this.socket ? this.socket.io.engine.transport.name : null
    };
  }
}

// Create singleton instance
const webSocketService = new WebSocketService();

// React hook for using WebSocket in components
export const useWebSocket = () => {
  const [socket, setSocket] = React.useState(null);
  const [connected, setConnected] = React.useState(false);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    // Connect to WebSocket when hook is used
    const socketInstance = webSocketService.connect();
    setSocket(socketInstance);

    // Set up event listeners
    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    const handleError = (errorData) => setError(errorData.error);

    webSocketService.on('websocket:connected', handleConnect);
    webSocketService.on('websocket:disconnected', handleDisconnect);
    webSocketService.on('websocket:error', handleError);

    // Cleanup on unmount
    return () => {
      webSocketService.off('websocket:connected', handleConnect);
      webSocketService.off('websocket:disconnected', handleDisconnect);
      webSocketService.off('websocket:error', handleError);
    };
  }, []);

  return {
    socket: webSocketService,
    connected,
    error,
    joinRoom: webSocketService.joinRoom.bind(webSocketService),
    leaveRoom: webSocketService.leaveRoom.bind(webSocketService),
    sendAssessmentUpdate: webSocketService.sendAssessmentUpdate.bind(webSocketService),
    sendComment: webSocketService.sendComment.bind(webSocketService),
    updatePresence: webSocketService.updatePresence.bind(webSocketService)
  };
};

// Export both the service and hook
export default webSocketService;