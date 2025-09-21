const { logger } = require('../middleware/errorHandler');

class SocketService {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map();
    this.rooms = new Map();
    this.isInitialized = false;
  }

  initialize(io) {
    this.io = io;
    this.setupSocketHandlers();
    this.isInitialized = true;
    logger.info('Socket service initialized');
  }

  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      logger.info('New client connected:', socket.id);

      // Handle authentication
      socket.on('authenticate', (data) => {
        this.handleAuthentication(socket, data);
      });

      // Handle joining rooms
      socket.on('join-room', (data) => {
        this.handleJoinRoom(socket, data);
      });

      // Handle leaving rooms
      socket.on('leave-room', (data) => {
        this.handleLeaveRoom(socket, data);
      });

      // Handle real-time assessment updates
      socket.on('assessment-update', (data) => {
        this.handleAssessmentUpdate(socket, data);
      });

      // Handle real-time comments
      socket.on('new-comment', (data) => {
        this.handleNewComment(socket, data);
      });

      // Handle user presence
      socket.on('user-presence', (data) => {
        this.handleUserPresence(socket, data);
      });

      // Handle client pings for connection health
      socket.on('ping', () => {
        socket.emit('pong', { timestamp: Date.now() });
      });

      // Handle disconnection
      socket.on('disconnect', (reason) => {
        this.handleDisconnect(socket, reason);
      });

      // Handle errors
      socket.on('error', (error) => {
        logger.error('Socket error for client', socket.id, ':', error);
      });
    });
  }

  handleAuthentication(socket, data) {
    try {
      const { token, userId, userRole, department } = data;

      if (!token || !userId) {
        socket.emit('auth-error', { message: 'Invalid authentication data' });
        return;
      }

      // Store user information with socket
      socket.userId = userId;
      socket.userRole = userRole;
      socket.department = department;
      socket.authenticated = true;

      // Add to connected users map
      this.connectedUsers.set(socket.id, {
        userId,
        userRole,
        department,
        connectedAt: new Date(),
        socketId: socket.id
      });

      socket.emit('auth-success', { 
        message: 'Authentication successful',
        userId,
        connectedUsers: this.getConnectedUsersCount()
      });

      logger.info(`User ${userId} authenticated with socket ${socket.id}`);

      // Join department room automatically
      if (department) {
        socket.join(`department:${department}`);
        this.updateRoomInfo(`department:${department}`, socket.id, 'join');
      }

      // Notify other users about new connection
      this.broadcastUserConnection(userId, userRole, department);

    } catch (error) {
      logger.error('Authentication error:', error);
      socket.emit('auth-error', { message: 'Authentication failed' });
    }
  }

  handleJoinRoom(socket, data) {
    try {
      const { room, type } = data;

      if (!socket.authenticated) {
        socket.emit('error', { message: 'Authentication required' });
        return;
      }

      socket.join(room);
      this.updateRoomInfo(room, socket.id, 'join');

      socket.emit('room-joined', { 
        room, 
        type,
        participants: this.getRoomParticipants(room)
      });

      // Notify other room members
      socket.to(room).emit('user-joined-room', {
        userId: socket.userId,
        userRole: socket.userRole,
        room,
        timestamp: new Date()
      });

      logger.info(`User ${socket.userId} joined room: ${room}`);

    } catch (error) {
      logger.error('Join room error:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  }

  handleLeaveRoom(socket, data) {
    try {
      const { room } = data;

      socket.leave(room);
      this.updateRoomInfo(room, socket.id, 'leave');

      socket.emit('room-left', { room });

      // Notify other room members
      socket.to(room).emit('user-left-room', {
        userId: socket.userId,
        userRole: socket.userRole,
        room,
        timestamp: new Date()
      });

      logger.info(`User ${socket.userId} left room: ${room}`);

    } catch (error) {
      logger.error('Leave room error:', error);
    }
  }

  handleAssessmentUpdate(socket, data) {
    try {
      if (!socket.authenticated) {
        return;
      }

      const { assessmentId, type, updateData } = data;
      
      // Validate user has permission to update
      if (!this.canUpdateAssessment(socket, assessmentId)) {
        socket.emit('error', { message: 'Permission denied' });
        return;
      }

      // Broadcast to assessment room
      socket.to(`assessment:${assessmentId}`).emit('assessment-updated', {
        assessmentId,
        type,
        updateData,
        updatedBy: {
          userId: socket.userId,
          userRole: socket.userRole
        },
        timestamp: new Date()
      });

      logger.info(`Assessment ${assessmentId} updated by ${socket.userId}`);

    } catch (error) {
      logger.error('Assessment update error:', error);
    }
  }

  handleNewComment(socket, data) {
    try {
      if (!socket.authenticated) {
        return;
      }

      const { assessmentId, comment } = data;

      // Broadcast to assessment room
      socket.to(`assessment:${assessmentId}`).emit('new-comment', {
        assessmentId,
        comment: {
          ...comment,
          author: {
            userId: socket.userId,
            userRole: socket.userRole
          }
        },
        timestamp: new Date()
      });

      logger.info(`New comment on assessment ${assessmentId} by ${socket.userId}`);

    } catch (error) {
      logger.error('New comment error:', error);
    }
  }

  handleUserPresence(socket, data) {
    try {
      const { status, activity } = data;

      if (!socket.authenticated) {
        return;
      }

      // Update user presence in connected users
      const userInfo = this.connectedUsers.get(socket.id);
      if (userInfo) {
        userInfo.presence = {
          status, // online, away, busy
          activity, // viewing, editing, etc.
          lastSeen: new Date()
        };
        this.connectedUsers.set(socket.id, userInfo);
      }

      // Broadcast presence to department members
      if (socket.department) {
        socket.to(`department:${socket.department}`).emit('user-presence-update', {
          userId: socket.userId,
          status,
          activity,
          timestamp: new Date()
        });
      }

    } catch (error) {
      logger.error('User presence error:', error);
    }
  }

  handleDisconnect(socket, reason) {
    try {
      logger.info(`Client ${socket.id} disconnected:`, reason);

      // Remove from connected users
      const userInfo = this.connectedUsers.get(socket.id);
      if (userInfo) {
        // Notify other users about disconnection
        this.broadcastUserDisconnection(userInfo.userId, userInfo.userRole, userInfo.department);
        
        // Clean up room memberships
        this.cleanupSocketRooms(socket.id);
        
        this.connectedUsers.delete(socket.id);
      }

    } catch (error) {
      logger.error('Disconnect handling error:', error);
    }
  }

  // Public methods for emitting events

  emitAssessmentCreated(assessment) {
    if (!this.isInitialized) return;

    try {
      const roomName = `department:${assessment.department}`;
      
      this.io.to(roomName).emit('assessment-created', {
        assessment: this.sanitizeAssessmentData(assessment),
        timestamp: new Date()
      });

      logger.info(`Assessment created event emitted to ${roomName}`);
    } catch (error) {
      logger.error('Emit assessment created error:', error);
    }
  }

  emitAssessmentUpdated(assessment) {
    if (!this.isInitialized) return;

    try {
      const assessmentRoom = `assessment:${assessment._id}`;
      const departmentRoom = `department:${assessment.department}`;
      
      const eventData = {
        assessment: this.sanitizeAssessmentData(assessment),
        timestamp: new Date()
      };

      this.io.to(assessmentRoom).emit('assessment-updated', eventData);
      this.io.to(departmentRoom).emit('assessment-updated', eventData);

      logger.info(`Assessment updated event emitted`);
    } catch (error) {
      logger.error('Emit assessment updated error:', error);
    }
  }

  emitAssessmentDeleted(assessmentId) {
    if (!this.isInitialized) return;

    try {
      const assessmentRoom = `assessment:${assessmentId}`;
      
      this.io.to(assessmentRoom).emit('assessment-deleted', {
        assessmentId,
        timestamp: new Date()
      });

      // Clean up assessment room
      this.io.in(assessmentRoom).socketsLeave(assessmentRoom);

      logger.info(`Assessment deleted event emitted`);
    } catch (error) {
      logger.error('Emit assessment deleted error:', error);
    }
  }

  emitAssessmentAnalyzed(assessment) {
    if (!this.isInitialized) return;

    try {
      const assessmentRoom = `assessment:${assessment._id}`;
      const departmentRoom = `department:${assessment.department}`;
      
      const eventData = {
        assessmentId: assessment._id,
        score: assessment.score,
        aiAnalysis: assessment.aiAnalysis,
        timestamp: new Date()
      };

      this.io.to(assessmentRoom).emit('assessment-analyzed', eventData);
      this.io.to(departmentRoom).emit('assessment-analyzed', eventData);

      logger.info(`Assessment analyzed event emitted`);
    } catch (error) {
      logger.error('Emit assessment analyzed error:', error);
    }
  }

  emitCommentAdded(assessmentId, comment) {
    if (!this.isInitialized) return;

    try {
      const assessmentRoom = `assessment:${assessmentId}`;
      
      this.io.to(assessmentRoom).emit('comment-added', {
        assessmentId,
        comment,
        timestamp: new Date()
      });

      logger.info(`Comment added event emitted`);
    } catch (error) {
      logger.error('Emit comment added error:', error);
    }
  }

  emitNotification(userId, notification) {
    if (!this.isInitialized) return;

    try {
      // Find user's socket
      const userSocket = this.findUserSocket(userId);
      if (userSocket) {
        userSocket.emit('notification', {
          ...notification,
          timestamp: new Date()
        });
      }

      logger.info(`Notification sent to user ${userId}`);
    } catch (error) {
      logger.error('Emit notification error:', error);
    }
  }

  broadcastToRole(role, event, data) {
    if (!this.isInitialized) return;

    try {
      this.connectedUsers.forEach((userInfo, socketId) => {
        if (userInfo.userRole === role) {
          const socket = this.io.sockets.sockets.get(socketId);
          if (socket) {
            socket.emit(event, data);
          }
        }
      });

      logger.info(`Broadcast to role ${role}: ${event}`);
    } catch (error) {
      logger.error('Broadcast to role error:', error);
    }
  }

  broadcastToDepartment(department, event, data) {
    if (!this.isInitialized) return;

    try {
      this.io.to(`department:${department}`).emit(event, data);
      logger.info(`Broadcast to department ${department}: ${event}`);
    } catch (error) {
      logger.error('Broadcast to department error:', error);
    }
  }

  // Utility methods

  broadcastUserConnection(userId, userRole, department) {
    try {
      if (department) {
        this.io.to(`department:${department}`).emit('user-connected', {
          userId,
          userRole,
          department,
          timestamp: new Date()
        });
      }
    } catch (error) {
      logger.error('Broadcast user connection error:', error);
    }
  }

  broadcastUserDisconnection(userId, userRole, department) {
    try {
      if (department) {
        this.io.to(`department:${department}`).emit('user-disconnected', {
          userId,
          userRole,
          department,
          timestamp: new Date()
        });
      }
    } catch (error) {
      logger.error('Broadcast user disconnection error:', error);
    }
  }

  updateRoomInfo(room, socketId, action) {
    try {
      if (!this.rooms.has(room)) {
        this.rooms.set(room, new Set());
      }

      const roomSet = this.rooms.get(room);
      
      if (action === 'join') {
        roomSet.add(socketId);
      } else if (action === 'leave') {
        roomSet.delete(socketId);
        
        // Clean up empty rooms
        if (roomSet.size === 0) {
          this.rooms.delete(room);
        }
      }
    } catch (error) {
      logger.error('Update room info error:', error);
    }
  }

  getRoomParticipants(room) {
    try {
      const roomSet = this.rooms.get(room);
      if (!roomSet) return 0;

      return roomSet.size;
    } catch (error) {
      logger.error('Get room participants error:', error);
      return 0;
    }
  }

  findUserSocket(userId) {
    try {
      for (const [socketId, userInfo] of this.connectedUsers.entries()) {
        if (userInfo.userId === userId) {
          return this.io.sockets.sockets.get(socketId);
        }
      }
      return null;
    } catch (error) {
      logger.error('Find user socket error:', error);
      return null;
    }
  }

  canUpdateAssessment(socket, assessmentId) {
    // Basic permission check - can be enhanced based on business rules
    return socket.authenticated && (socket.userRole === 'admin' || socket.userRole === 'manager');
  }

  sanitizeAssessmentData(assessment) {
    // Remove sensitive data before broadcasting
    const sanitized = { ...assessment.toObject() };
    
    // Remove internal fields if needed
    delete sanitized.__v;
    
    return sanitized;
  }

  cleanupSocketRooms(socketId) {
    try {
      this.rooms.forEach((roomSet, room) => {
        if (roomSet.has(socketId)) {
          roomSet.delete(socketId);
          
          if (roomSet.size === 0) {
            this.rooms.delete(room);
          }
        }
      });
    } catch (error) {
      logger.error('Cleanup socket rooms error:', error);
    }
  }

  getConnectedUsersCount() {
    return this.connectedUsers.size;
  }

  getConnectedUsersByDepartment(department) {
    try {
      const departmentUsers = [];
      
      this.connectedUsers.forEach((userInfo) => {
        if (userInfo.department === department) {
          departmentUsers.push({
            userId: userInfo.userId,
            userRole: userInfo.userRole,
            connectedAt: userInfo.connectedAt,
            presence: userInfo.presence
          });
        }
      });

      return departmentUsers;
    } catch (error) {
      logger.error('Get connected users by department error:', error);
      return [];
    }
  }

  getServerStats() {
    try {
      return {
        connectedUsers: this.connectedUsers.size,
        activeRooms: this.rooms.size,
        totalRoomParticipants: Array.from(this.rooms.values()).reduce((sum, set) => sum + set.size, 0),
        isInitialized: this.isInitialized
      };
    } catch (error) {
      logger.error('Get server stats error:', error);
      return {};
    }
  }
}

// Create singleton instance
const socketService = new SocketService();

module.exports = socketService;
module.exports.SocketService = SocketService;