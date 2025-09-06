const { EventBus } = require('../shared/event-bus');
const { AgentStatus, Entity, EntityType } = require('../shared/models');

class EntityExtractorAgent {
  constructor() {
    this.eventBus = null;
    this.agentId = 'entityExtractor';
    this.isProcessing = false;
  }

  async initialize() {
    this.eventBus = new EventBus();
    await this.eventBus.initialize();
    
    await this.eventBus.subscribe(['extract.entities', 'session.started'], this.handleEvent.bind(this));
    
    console.log('🏷️ Entity Extractor Agent initialized');
  }

  async handleEvent(envelope) {
    const { eventType, data, sessionId } = envelope;
    
    if (eventType === 'extract.entities') {
      await this.extractEntities(data, sessionId);
    } else if (eventType === 'session.started') {
      await this.publishStatus(AgentStatus.IDLE, sessionId);
    }
  }

  async extractEntities(data, sessionId) {
    this.isProcessing = true;
    await this.publishStatus(AgentStatus.PROCESSING, sessionId);
    
    const startTime = Date.now();
    
    try {
      console.log('🏷️ Extracting entities from text:', data.text?.slice(0, 50) + '...');
      
      const entities = await this.performEntityExtraction(data.text);
      const processingTime = Date.now() - startTime;
      
      // Publish extracted entities
      await this.eventBus.publish(
        'entities.extracted',
        {
          text: data.text,
          entities: entities.map(e => ({
            name: e.name,
            type: e.type,
            confidence: e.confidence,
            context: e.context
          })),
          entityCount: entities.length
        },
        this.agentId,
        sessionId,
        {
          confidence: Math.min(...entities.map(e => e.confidence)),
          sources: ['nlp-engine', 'pattern-matching'],
          processingTimeMs: processingTime
        }
      );

      await this.publishStatus(AgentStatus.COMPLETED, sessionId);
      console.log(`✅ Entity extraction completed: ${entities.length} entities found`);

    } catch (error) {
      console.error('❌ Entity extraction failed:', error);
      await this.publishStatus(AgentStatus.ERROR, sessionId);
    } finally {
      this.isProcessing = false;
    }
  }

  async performEntityExtraction(text) {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 600));
    
    const entities = [];
    
    // Company detection patterns
    const companyPatterns = [
      /\b(Acme)\b/gi,
      /\b(TechFlow)\b/gi,
      /\b(Microsoft)\b/gi,
      /\b(Google)\b/gi,
      /\b(Salesforce)\b/gi,
      /\b([A-Z][a-z]+ Corp|Corporation)\b/gi,
      /\b([A-Z][a-z]+ Inc|Incorporated)\b/gi,
      /\b([A-Z][a-z]+ LLC|Ltd)\b/gi
    ];

    // Person detection patterns  
    const personPatterns = [
      /\b(John Smith|Sarah Jones|Mike Johnson|Lisa Chen|David Brown)\b/gi,
      /\b([A-Z][a-z]+ [A-Z][a-z]+)\b/gi  // Generic name pattern
    ];

    // Product/Service patterns
    const productPatterns = [
      /\b(workflow automation|sales automation|CRM|ERP)\b/gi,
      /\b(Series [A-Z]|funding|investment)\b/gi,
      /\b(automation tool|software|platform|solution)\b/gi
    ];

    // Extract companies
    companyPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(match => {
          entities.push(new Entity(
            match.trim(),
            EntityType.COMPANY,
            0.85 + Math.random() * 0.1, // 0.85-0.95 confidence
            `Mentioned in context: "${text.slice(Math.max(0, text.indexOf(match) - 20), text.indexOf(match) + match.length + 20)}"`
          ));
        });
      }
    });

    // Extract persons
    personPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(match => {
          // Skip if already added as company
          if (!entities.some(e => e.name.toLowerCase() === match.toLowerCase())) {
            entities.push(new Entity(
              match.trim(),
              EntityType.PERSON,
              0.80 + Math.random() * 0.15, // 0.80-0.95 confidence
              `Person mentioned in conversation`
            ));
          }
        });
      }
    });

    // Extract products/topics
    productPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(match => {
          entities.push(new Entity(
            match.trim(),
            EntityType.PRODUCT,
            0.75 + Math.random() * 0.15, // 0.75-0.90 confidence
            `Product/service discussion topic`
          ));
        });
      }
    });

    // Remove duplicates and sort by confidence
    const uniqueEntities = entities.filter((entity, index, self) =>
      index === self.findIndex(e => 
        e.name.toLowerCase() === entity.name.toLowerCase() && e.type === entity.type
      )
    ).sort((a, b) => b.confidence - a.confidence);

    return uniqueEntities.slice(0, 5); // Return top 5 entities
  }

  // Real GPT-4 entity extraction (for production use)
  async realEntityExtraction(text) {
    const axios = require('axios');
    
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured');
    }

    try {
      const response = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `Extract entities from sales conversations. Return JSON array with format:
            [{"name": "EntityName", "type": "company|person|product|competitor", "confidence": 0.95, "context": "brief context"}]`
          },
          {
            role: 'user', 
            content: `Extract entities from this sales conversation text: "${text}"`
          }
        ],
        temperature: 0.1
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      const entities = JSON.parse(response.data.choices[0].message.content);
      return entities.map(e => new Entity(e.name, e.type, e.confidence, e.context));

    } catch (error) {
      console.error('GPT-4 entity extraction failed:', error);
      throw error;
    }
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
    console.log('🧹 Entity Extractor Agent cleaned up');
  }
}

module.exports = { EntityExtractorAgent };

// Auto-start if run directly
if (require.main === module) {
  const agent = new EntityExtractorAgent();
  agent.initialize().catch(console.error);
  
  process.on('SIGINT', async () => {
    await agent.cleanup();
    process.exit(0);
  });
}
