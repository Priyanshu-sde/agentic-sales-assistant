const { EventBus } = require('../shared/event-bus');
const { AgentStatus } = require('../shared/models');
const { mockCompanies, mockPersons } = require('../data/mock-data');

class IntelligenceAgent {
  constructor() {
    this.eventBus = null;
    this.agentId = 'intelligence';
    this.isProcessing = false;
  }

  async initialize() {
    this.eventBus = new EventBus();
    await this.eventBus.initialize();
    
    await this.eventBus.subscribe(['gather.intelligence', 'session.started'], this.handleEvent.bind(this));
    
    console.log('🧠 Intelligence Agent initialized');
  }

  async handleEvent(envelope) {
    const { eventType, data, sessionId } = envelope;
    
    if (eventType === 'gather.intelligence') {
      await this.gatherIntelligence(data, sessionId);
    } else if (eventType === 'session.started') {
      await this.publishStatus(AgentStatus.IDLE, sessionId);
    }
  }

  async gatherIntelligence(data, sessionId) {
    this.isProcessing = true;
    await this.publishStatus(AgentStatus.PROCESSING, sessionId);
    
    const startTime = Date.now();
    const entity = data.entity;
    
    try {
      console.log(`🧠 Gathering intelligence for ${entity.type}: ${entity.name}`);
      
      let intelligence = null;
      
      if (entity.type === 'company') {
        intelligence = await this.getCompanyIntelligence(entity.name);
      } else if (entity.type === 'person') {
        intelligence = await this.getPersonIntelligence(entity.name);
      }

      if (intelligence) {
        const processingTime = Date.now() - startTime;
        
        await this.eventBus.publish(
          'intelligence.fetched',
          {
            entity,
            intelligence,
            type: entity.type
          },
          this.agentId,
          sessionId,
          {
            confidence: intelligence.confidence,
            sources: intelligence.sources,
            processingTimeMs: processingTime
          }
        );

        console.log(`✅ Intelligence gathered for ${entity.name} in ${processingTime}ms`);
      }

      await this.publishStatus(AgentStatus.COMPLETED, sessionId);

    } catch (error) {
      console.error('❌ Intelligence gathering failed:', error);
      await this.publishStatus(AgentStatus.ERROR, sessionId);
    } finally {
      this.isProcessing = false;
    }
  }

  async getCompanyIntelligence(companyName) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Check mock data first
    const normalizedName = companyName.toLowerCase();
    
    for (const [key, company] of Object.entries(mockCompanies)) {
      if (company.name.toLowerCase().includes(normalizedName) || 
          normalizedName.includes(key)) {
        return company;
      }
    }

    // Fallback to generic intelligence
    return {
      name: companyName,
      domain: `${companyName.toLowerCase().replace(' ', '')}.com`,
      industry: 'Technology',
      employeeCount: Math.floor(Math.random() * 1000) + 50,
      revenue: `$${Math.floor(Math.random() * 50) + 10}M ARR`,
      description: `${companyName} is a growing technology company focused on innovative solutions`,
      recentNews: [
        `${companyName} announces new product line`,
        `${companyName} expands into new markets`,
        `${companyName} reports strong quarterly growth`
      ],
      competitors: ['TechCorp', 'InnovateCo', 'SolutionsPro'],
      keyMetrics: {
        growthRate: `${Math.floor(Math.random() * 100) + 20}%`,
        customerCount: `${Math.floor(Math.random() * 500) + 100}+`,
        retention: `${Math.floor(Math.random() * 10) + 85}%`
      },
      confidence: 0.75,
      sources: ['company-website', 'linkedin.com', 'industry-reports']
    };
  }

  async getPersonIntelligence(personName) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // Check mock data first
    const emailKey = Object.keys(mockPersons).find(email => 
      mockPersons[email].name.toLowerCase() === personName.toLowerCase()
    );
    
    if (emailKey) {
      return mockPersons[emailKey];
    }

    // Fallback to generic profile
    const titles = ['VP of Sales', 'CEO', 'Director of Operations', 'Head of Marketing', 'CTO'];
    const companies = ['TechCorp', 'InnovateCo', 'SolutionsPro', 'GrowthCo'];
    
    return {
      name: personName,
      title: titles[Math.floor(Math.random() * titles.length)],
      company: companies[Math.floor(Math.random() * companies.length)],
      linkedinUrl: `https://linkedin.com/in/${personName.toLowerCase().replace(' ', '')}`,
      email: `${personName.toLowerCase().replace(' ', '.')}@company.com`,
      bio: `Experienced ${titles[Math.floor(Math.random() * titles.length)]} with background in technology and business development`,
      recentActivity: [
        'Posted about industry trends',
        'Attended technology conference',
        'Shared company milestone update'
      ],
      interests: ['Technology', 'Business Growth', 'Innovation'],
      mutualConnections: Math.floor(Math.random() * 50) + 5,
      confidence: 0.70,
      sources: ['linkedin.com', 'company-directory']
    };
  }

  // Real API integrations (for production)
  async realCompanyLookup(companyName) {
    const axios = require('axios');
    
    try {
      // Example with Clearbit API
      const response = await axios.get(`https://company.clearbit.com/v1/domains/find?name=${companyName}`, {
        headers: { 'Authorization': `Bearer ${process.env.CLEARBIT_API_KEY}` }
      });
      
      return {
        name: response.data.name,
        domain: response.data.domain,
        industry: response.data.category?.industry,
        employeeCount: response.data.metrics?.employees,
        description: response.data.description,
        confidence: 0.90,
        sources: ['clearbit.com']
      };
    } catch (error) {
      console.error('Clearbit lookup failed:', error);
      return null;
    }
  }

  async realPersonLookup(email) {
    const axios = require('axios');
    
    try {
      // Example with Clearbit Person API
      const response = await axios.get(`https://person.clearbit.com/v1/people/find?email=${email}`, {
        headers: { 'Authorization': `Bearer ${process.env.CLEARBIT_API_KEY}` }
      });
      
      return {
        name: `${response.data.name?.givenName} ${response.data.name?.familyName}`,
        title: response.data.employment?.title,
        company: response.data.employment?.name,
        linkedinUrl: response.data.linkedin?.handle,
        bio: response.data.bio,
        confidence: 0.90,
        sources: ['clearbit.com']
      };
    } catch (error) {
      console.error('Clearbit person lookup failed:', error);
      return null;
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
    console.log('🧹 Intelligence Agent cleaned up');
  }
}

module.exports = { IntelligenceAgent };

// Auto-start if run directly
if (require.main === module) {
  const agent = new IntelligenceAgent();
  agent.initialize().catch(console.error);
  
  process.on('SIGINT', async () => {
    await agent.cleanup();
    process.exit(0);
  });
}
