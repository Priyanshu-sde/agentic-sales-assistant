require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const eventBusModule = require('./shared/event-bus');
const EventBus = eventBusModule?.EventBus || eventBusModule?.default || eventBusModule;

const { OrchestratorAgent } = require('./agents/orchestrator');
const { STTAgent } = require('./agents/stt-agent');
const { EntityExtractorAgent } = require('./agents/entity-extractor');
const { IntelligenceAgent } = require('./agents/intelligence-agent');
const { SuggestionEngineAgent } = require('./agents/suggestion-engine');
const { runDemoScenario, demoScenarios } = require('./data/mock-data');


const app = express();
const server = http.createServer(app);

// Modern CORS setup for 2025
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json());

// Global service instances
let eventBus;
let orchestrator;
let sttAgent;
let entityAgent;
let intelligenceAgent;
let suggestionAgent;

async function initializeServices() {
  try {
    console.log('🚀 Initializing Agentic Sales Assistant Services...');
    
    // Initialize Event Bus
    eventBus = new EventBus();
    await eventBus.initialize();
    console.log('✅ Event Bus initialized');
    
    // Initialize Orchestrator
    orchestrator = new OrchestratorAgent(eventBus, io);
    await orchestrator.initialize();
    console.log('✅ Orchestrator initialized');
    
    // Initialize all agent
    sttAgent = new STTAgent();
    entityAgent = new EntityExtractorAgent();
    intelligenceAgent = new IntelligenceAgent();
    suggestionAgent = new SuggestionEngineAgent();
    
    await Promise.all([
      sttAgent.initialize(),
      entityAgent.initialize(), 
      intelligenceAgent.initialize(),
      suggestionAgent.initialize()
    ]);
    
    console.log('✅ All agents initialized successfully');
    console.log('🎯 System ready for sales intelligence processing');
  } catch (error) {
    console.error('❌ Failed to initialize services:', error);
    process.exit(1);
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
    activeSessions: orchestrator?.getActiveSessionCount() || 0,
    agentHealth: orchestrator?.getAgentHealth() || {},
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Session management endpoints
app.post('/api/sessions/start', async (req, res) => {
  try {
    const sessionData = await orchestrator.startSession();
    console.log(`📋 New session started: ${sessionData.sessionId}`);
    res.json(sessionData);
  } catch (error) {
    console.error('Failed to start session:', error);
    res.status(500).json({ error: 'Failed to start session', details: error.message });
  }
});

app.get('/api/sessions/:sessionId', async (req, res) => {
  try {
    const session = orchestrator.getSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    res.json({
      sessionId: session.sessionId,
      status: session.status,
      agentStatuses: session.agentStatuses,
      entityCount: session.entities.length,
      suggestionCount: session.suggestions.length,
      transcriptLength: session.transcript.length,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt
    });
  } catch (error) {
    console.error('Failed to get session:', error);
    res.status(500).json({ error: 'Failed to get session' });
  }
});

app.delete('/api/sessions/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    // Clean up session data
    orchestrator.sessions.delete(sessionId);
    
    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Failed to delete session:', error);
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

// Audio simulation endpoints
app.post('/api/simulate/audio', async (req, res) => {
  try {
    const { sessionId } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID required' });
    }

    const session = orchestrator.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    console.log(`🎤 Simulating audio processing for session: ${sessionId}`);

    // Trigger the STT agent with mock audio
    await orchestrator.eventBus.publish(
      'process.audio',
      { 
        audioData: 'mock_audio_input',
        timestamp: new Date().toISOString(),
        sessionId: sessionId
      },
      'audio-simulator',
      sessionId,
      {
        confidence: 1.0,
        sources: ['demo-simulation'],
        processingTimeMs: 0
      }
    );

    res.json({ 
      message: 'Audio processing started', 
      sessionId,
      status: 'processing'
    });
  } catch (error) {
    console.error('Failed to simulate audio:', error);
    res.status(500).json({ error: 'Failed to simulate audio', details: error.message });
  }
});

// Demo scenario endpoints
app.get('/api/demo/scenarios', (req, res) => {
  try {
    const scenarios = Object.entries(demoScenarios).map(([key, scenario]) => ({
      key,
      title: scenario.title,
      description: scenario.description,
      transcriptLength: scenario.transcript.length,
      estimatedDuration: `${Math.round(scenario.transcript.reduce((sum, t) => sum + t.delay, 0) / 1000)}s`
    }));
    
    res.json({ scenarios, total: scenarios.length });
  } catch (error) {
    console.error('Failed to get demo scenarios:', error);
    res.status(500).json({ error: 'Failed to get demo scenarios' });
  }
});

app.post('/api/demo/run/:scenarioKey', async (req, res) => {
  try {
    const { scenarioKey } = req.params;
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID required' });
    }

    const session = orchestrator.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (!demoScenarios[scenarioKey]) {
      return res.status(404).json({ error: 'Demo scenario not found' });
    }

    console.log(`🎬 Running demo scenario: ${scenarioKey} for session: ${sessionId}`);

    // Start demo scenario in background
    setImmediate(async () => {
      try {
        await runDemoScenario(scenarioKey, orchestrator.eventBus, sessionId);
      } catch (error) {
        console.error('Demo scenario execution failed:', error);
      }
    });
    
    const scenario = demoScenarios[scenarioKey];
    res.json({ 
      message: `Demo scenario "${scenarioKey}" started`,
      scenario: {
        title: scenario.title,
        description: scenario.description,
        transcriptLength: scenario.transcript.length
      },
      expectedOutcomes: scenario.expectedOutcomes,
      sessionId
    });
  } catch (error) {
    console.error('Demo scenario failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// Quick demo trigger (for presentation)
app.post('/api/demo/quick', async (req, res) => {
  try {
    const { sessionId } = req.body || {};
    const targetSession = sessionId || Array.from(orchestrator.sessions.keys())[0];
    
    if (!targetSession) {
      return res.status(400).json({ error: 'No active session found. Please start a session first.' });
    }

    const session = orchestrator.getSession(targetSession);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    console.log(`⚡ Running quick demo for session: ${targetSession}`);

    // Start demo in background
    setImmediate(async () => {
      try {
        await runDemoScenario('acme-discovery', orchestrator.eventBus, targetSession);
      } catch (error) {
        console.error('Quick demo execution failed:', error);
      }
    });
    
    res.json({ 
      message: 'Quick demo started - Acme Corp Discovery Call',
      sessionId: targetSession,
      scenario: 'acme-discovery',
      estimatedDuration: '15-20 seconds',
      expectedOutcomes: demoScenarios['acme-discovery'].expectedOutcomes
    });
  } catch (error) {
    console.error('Quick demo failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// System status endpoint
app.get('/api/system/status', (req, res) => {
  try {
    const memoryUsage = process.memoryUsage();
    
    res.json({
      system: {
        uptime: Math.round(process.uptime()),
        memory: {
          used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
          total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
          external: Math.round(memoryUsage.external / 1024 / 1024)
        },
        nodeVersion: process.version,
        platform: process.platform
      },
      agents: orchestrator?.getAgentHealth() || {},
      sessions: {
        active: orchestrator?.getActiveSessionCount() || 0,
        total: orchestrator?.sessions?.size || 0
      },
      eventBus: {
        connected: eventBus?.client?.isReady || false
      }
    });
  } catch (error) {
    console.error('Failed to get system status:', error);
    res.status(500).json({ error: 'Failed to get system status' });
  }
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log(`📱 Client connected: ${socket.id}`);
  
  socket.on('join-session', (sessionId) => {
    socket.join(sessionId);
    console.log(`📱 Client ${socket.id} joined session ${sessionId}`);
    
    // Send current session state
    const session = orchestrator.getSession(sessionId);
    if (session) {
      socket.emit('session-state', orchestrator.getSessionSummary(session));
    }
  });
  
  socket.on('leave-session', (sessionId) => {
    socket.leave(sessionId);
    console.log(`📱 Client ${socket.id} left session ${sessionId}`);
  });
  
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: new Date().toISOString() });
  });
  
  socket.on('disconnect', () => {
    console.log(`📱 Client disconnected: ${socket.id}`);
  });

  // Send initial connection status
  socket.emit('connection-status', {
    connected: true,
    serverId: socket.id,
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Express error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler - Express 5 compatible
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Graceful shutdown handlers
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, shutting down gracefully');
  await cleanup();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 SIGINT received, shutting down gracefully');
  await cleanup();
  process.exit(0);
});

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  cleanup().then(() => process.exit(1));
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
});

async function cleanup() {
  try {
    console.log('🧹 Starting cleanup process...');
    
    // Close WebSocket connections
    if (io) {
      io.close();
      console.log('✅ WebSocket server closed');
    }
    
    // Cleanup agents
    if (orchestrator) await orchestrator.cleanup();
    if (sttAgent) await sttAgent.cleanup();
    if (entityAgent) await entityAgent.cleanup();
    if (intelligenceAgent) await intelligenceAgent.cleanup();
    if (suggestionAgent) await suggestionAgent.cleanup();
    console.log('✅ Agents cleaned up');
    
    // Cleanup event bus
    if (eventBus) await eventBus.cleanup();
    console.log('✅ Event bus cleaned up');
    
    // Close HTTP server
    if (server) {
      server.close(() => {
        console.log('✅ HTTP server closed');
      });
    }
    
    console.log('🎉 Cleanup completed successfully');
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
  }
}

// Start server
const PORT = process.env.PORT || 8000;

async function startServer() {
  try {
    // Initialize all services first
    await initializeServices();
    
    // Start HTTP server
    server.listen(PORT, () => {
      console.log('\n' + '='.repeat(60));
      console.log('🌟 AGENTIC SALES ASSISTANT SERVER RUNNING');
      console.log('='.repeat(60));
      console.log(`🌐 Server URL: http://localhost:${PORT}`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
      console.log(`📡 WebSocket: ws://localhost:${PORT}`);
      console.log(`🎬 Demo API: http://localhost:${PORT}/api/demo/scenarios`);
      console.log('='.repeat(60));
      console.log('🚀 Ready for hackathon demo!');
      console.log('💡 Try: POST /api/demo/quick to start a demo');
      console.log('='.repeat(60) + '\n');
    });
  } catch (error) {
    console.error('💥 Failed to start server:', error);
    process.exit(1);
  }
}

// Export for testing
module.exports = { app, server, startServer };

// Start server if run directly
if (require.main === module) {
  startServer();
}
