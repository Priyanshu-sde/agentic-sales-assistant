const { EventBus } = require('../shared/event-bus');
const { AgentStatus, Suggestion } = require('../shared/models');

class SuggestionEngineAgent {
  constructor() {
    this.eventBus = null;
    this.agentId = 'suggestionEngine';
    this.isProcessing = false;
  }

  async initialize() {
    this.eventBus = new EventBus();
    await this.eventBus.initialize();
    
    await this.eventBus.subscribe(['generate.suggestions', 'session.started'], this.handleEvent.bind(this));
    
    console.log('💡 Suggestion Engine Agent initialized');
  }

  async handleEvent(envelope) {
    const { eventType, data, sessionId } = envelope;
    
    if (eventType === 'generate.suggestions') {
      await this.generateSuggestions(data, sessionId);
    } else if (eventType === 'session.started') {
      await this.publishStatus(AgentStatus.IDLE, sessionId);
    }
  }

  async generateSuggestions(data, sessionId) {
    this.isProcessing = true;
    await this.publishStatus(AgentStatus.PROCESSING, sessionId);
    
    const startTime = Date.now();
    
    try {
      console.log('💡 Generating contextual suggestions...');
      
      const suggestions = await this.createSuggestions(data);
      const rankedSuggestions = this.rankSuggestions(suggestions);
      
      const processingTime = Date.now() - startTime;
      
      // Publish each suggestion
      for (const suggestion of rankedSuggestions) {
        await this.eventBus.publish(
          'suggestions.generated',
          { suggestion },
          this.agentId,
          sessionId,
          {
            confidence: suggestion.confidence,
            sources: suggestion.sources,
            processingTimeMs: processingTime / rankedSuggestions.length
          }
        );
      }

      await this.publishStatus(AgentStatus.COMPLETED, sessionId);
      console.log(`✅ Generated ${rankedSuggestions.length} suggestions in ${processingTime}ms`);

    } catch (error) {
      console.error('❌ Suggestion generation failed:', error);
      await this.publishStatus(AgentStatus.ERROR, sessionId);
    } finally {
      this.isProcessing = false;
    }
  }

  async createSuggestions(data) {
    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 1200));
    
    const suggestions = [];
    const { intelligence, context } = data;
    
    if (intelligence && intelligence.intelligence) {
      const intel = intelligence.intelligence;
      
      // Company-based suggestions
      if (intel.recentNews && intel.recentNews.length > 0) {
        suggestions.push(new Suggestion(
          `Congratulations on ${intel.recentNews[0]}! How is this impacting your current priorities?`,
          'conversation_starter',
          5,
          0.90,
          `Based on recent company news about ${intel.recentNews[0]}`,
          ['company-intelligence', 'recent-news'],
          this.agentId,
          [intelligence.entity]
        ));
      }

      if (intel.competitors && intel.competitors.length > 0) {
        suggestions.push(new Suggestion(
          `I noticed you compete with ${intel.competitors[0]}. What differentiates ${intel.name} in the market?`,
          'discovery_question',
          4,
          0.85,
          `Identified competitive landscape including ${intel.competitors.join(', ')}`,
          ['company-intelligence', 'competitive-analysis'],
          this.agentId,
          [intelligence.entity]
        ));
      }

      if (intel.keyMetrics && intel.keyMetrics.growthRate) {
        suggestions.push(new Suggestion(
          `With ${intel.keyMetrics.growthRate} growth, scaling operations must be a priority. What are your biggest bottlenecks?`,
          'insight',
          5,
          0.88,
          `Company showing strong growth rate of ${intel.keyMetrics.growthRate}`,
          ['company-metrics', 'growth-analysis'],
          this.agentId,
          [intelligence.entity]
        ));
      }

      // Industry-specific suggestions
      if (intel.industry === 'Software' || intel.industry === 'SaaS Platforms') {
        suggestions.push(new Suggestion(
          'Many software companies your size struggle with process automation as they scale. Is this something you\'re experiencing?',
          'pain_point_probe',
          4,
          0.82,
          `Industry-specific insight for ${intel.industry} companies`,
          ['industry-knowledge', 'common-challenges'],
          this.agentId,
          [intelligence.entity]
        ));
      }
    }

    // Context-based suggestions from transcript
    if (context && context.transcript) {
      const recentMessages = context.transcript.slice(-3).map(t => t.text).join(' ');
      
      if (recentMessages.includes('automation')) {
        suggestions.push(new Suggestion(
          'What specific processes are you looking to automate first? I\'d love to understand your current workflow.',
          'follow_up_question',
          4,
          0.85,
          'Prospect mentioned automation in recent conversation',
          ['conversation-context', 'keyword-detection'],
          this.agentId
        ));
      }

      if (recentMessages.includes('funding') || recentMessages.includes('Series')) {
        suggestions.push(new Suggestion(
          'Congratulations on the funding! What are the key initiatives you\'re planning to invest in?',
          'conversation_starter',
          5,
          0.90,
          'Recent funding mentioned in conversation',
          ['conversation-context', 'funding-news'],
          this.agentId
        ));
      }

      if (recentMessages.includes('team') || recentMessages.includes('growing')) {
        suggestions.push(new Suggestion(
          'As your team grows, managing processes becomes critical. What tools are you currently using for team coordination?',
          'discovery_question',
          4,
          0.83,
          'Team growth mentioned as current challenge',
          ['conversation-context', 'scaling-challenges'],
          this.agentId
        ));
      }
    }

    // Always include generic high-value suggestions
    suggestions.push(new Suggestion(
      'What would success look like for you 12 months from now?',
      'vision_question',
      3,
      0.75,
      'Strategic question to understand long-term goals',
      ['sales-methodology', 'strategic-thinking'],
      this.agentId
    ));

    suggestions.push(new Suggestion(
      'Who else would be involved in evaluating a solution like this?',
      'stakeholder_question',
      3,
      0.78,
      'Identifying decision makers and influencers',
      ['sales-methodology', 'stakeholder-mapping'],
      this.agentId
    ));

    return suggestions;
  }

  rankSuggestions(suggestions) {
    // Sort by priority (5 = highest) then by confidence
    return suggestions
      .sort((a, b) => {
        if (a.priority !== b.priority) {
          return b.priority - a.priority;
        }
        return b.confidence - a.confidence;
      })
      .slice(0, 5); // Return top 5 suggestions
  }

  async publishStatus(status, sessionId) {
    await this.eventBus.publish(
      'agent.status.update',
      { status },
      this.agentId,
      sessionId,
      { confidence: 1.0 }
    );
  }

  async cleanup() {
    if (this.eventBus) {
      await this.eventBus.cleanup();
    }
    console.log('🧹 Suggestion Engine Agent cleaned up');
  }
}

module.exports = { SuggestionEngineAgent };

// Auto-start if run directly
if (require.main === module) {
  const agent = new SuggestionEngineAgent();
  agent.initialize().catch(console.error);
  
  process.on('SIGINT', async () => {
    await agent.cleanup();
    process.exit(0);
  });
}
