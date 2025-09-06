class OrchestratorAgent {
    constructor(eventBus, io) {
      this.eventBus = eventBus;
      this.io = io;
      this.sessions = new Map();
      this.agentHealth = {
        orchestrator: 'idle',
        stt: 'idle',
        entityExtractor: 'idle',
        intelligence: 'idle',
        suggestionEngine: 'idle'
      };
    }
  
    async initialize() {
      console.log('🎯 Orchestrator initialized');
    }
  
    async startSession() {
      const sessionId = 'demo-session-' + Date.now();
      return {
        sessionId,
        status: 'active',
        agentHealth: this.agentHealth
      };
    }
  
    getActiveSessionCount() {
      return this.sessions.size;
    }
  
    getAgentHealth() {
      return this.agentHealth;
    }
  
    getSession(sessionId) {
      return this.sessions.get(sessionId);
    }
  
    async cleanup() {
      console.log('🧹 Orchestrator cleanup');
    }
  }
  
  // ✅ CRITICAL: Export with object destructuring
  module.exports = { OrchestratorAgent };
  