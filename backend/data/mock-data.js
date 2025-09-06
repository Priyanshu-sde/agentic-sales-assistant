const demoScenarios = {
    "acme-discovery": {
      title: "Acme Corp - Discovery Call",
      description: "Initial sales call with VP of Sales at Acme Corporation",
      transcript: [
        {
          speaker: "rep",
          text: "Hi John, thanks for taking the time today. I know Acme has been on an incredible growth trajectory lately with your Series B announcement.",
          delay: 1000
        },
        {
          speaker: "prospect", 
          text: "Thanks for having me on. Yes, we just closed our $25M Series B from Sequoia. We're scaling rapidly and looking at automation tools to help manage our processes.",
          delay: 2000
        },
        {
          speaker: "rep",
          text: "Congratulations on the funding! That's huge validation. With 1,250 employees now, I imagine workflow automation is becoming critical. What's your biggest bottleneck?",
          delay: 1500
        },
        {
          speaker: "prospect",
          text: "Exactly. Our biggest challenge is visibility across teams. We have multiple tools but no unified view of our processes. It's slowing down our decision-making as we grow.",
          delay: 2000
        },
        {
          speaker: "rep", 
          text: "I totally understand. Many companies your size struggle with process fragmentation. We've helped similar enterprise software companies streamline their operations. Can you tell me more about your current tech stack?",
          delay: 1800
        },
        {
          speaker: "prospect",
          text: "We're using a mix of tools - Salesforce for CRM, Monday for project management, and some custom internal tools. But getting data across systems is painful, especially for reporting to our board.",
          delay: 2200
        }
      ],
      expectedOutcomes: {
        entities: ["Acme", "John Smith", "Sequoia", "Salesforce", "Monday"],
        suggestions: [
          "Ask about their current integration challenges",
          "Inquire about board reporting requirements", 
          "Discuss unified dashboard solutions",
          "Explore custom API integrations"
        ]
      }
    },
  
    "techflow-competitive": {
      title: "TechFlow Systems - Competitive Situation",
      description: "Call with CEO who's evaluating multiple automation solutions",
      transcript: [
        {
          speaker: "rep",
          text: "Hi Sarah, I saw TechFlow was featured in Forbes 30 Under 30 - congratulations! That's incredible recognition.",
          delay: 1000
        },
        {
          speaker: "prospect",
          text: "Thank you! It's been an exciting year. We raised our seed round and we're now looking at workflow automation solutions to help us scale to the next level.",
          delay: 1800
        },
        {
          speaker: "rep", 
          text: "That's perfect timing. I know you're probably evaluating several options. What criteria are most important to you in making this decision?",
          delay: 1500
        },
        {
          speaker: "prospect",
          text: "We need something that can grow with us. We've looked at Acme Corporation's solution, but it feels too enterprise-heavy for our current size. We need flexibility and ease of use.",
          delay: 2000
        },
        {
          speaker: "rep",
          text: "That makes total sense. Many startups face that challenge - solutions that are either too basic or too complex. What's your timeline for making a decision?",
          delay: 1600
        },
        {
          speaker: "prospect",
          text: "We want to have something implemented by Q4. Our team is growing from 85 to probably 150 people by year-end, so we need to get ahead of the complexity.",
          delay: 1900
        }
      ],
      expectedOutcomes: {
        entities: ["TechFlow", "Sarah Jones", "Forbes", "Acme Corporation"],
        suggestions: [
          "Highlight scalability advantages over Acme",
          "Discuss implementation timeline for Q4 goal",
          "Address team growth challenges specifically",
          "Offer pilot program for risk mitigation"
        ]
      }
    }
  }
  
  // Demo automation functions
  const runDemoScenario = async (scenarioKey, eventBus, sessionId) => {
    const scenario = demoScenarios[scenarioKey]
    if (!scenario) throw new Error(`Scenario ${scenarioKey} not found`)
  
    console.log(`🎬 Running demo scenario: ${scenario.title}`)
  
    // Process each transcript entry with delays
    for (const entry of scenario.transcript) {
      await new Promise(resolve => setTimeout(resolve, entry.delay))
      
      // Publish transcript event
      await eventBus.publish(
        'transcript.new',
        {
          text: entry.text,
          speaker: entry.speaker,
          confidence: 0.95,
          timestamp: new Date().toISOString()
        },
        'demo-runner',
        sessionId,
        {
          confidence: 0.95,
          sources: ['demo-scenario'],
          processingTimeMs: 100
        }
      )
  
      console.log(`📝 Demo: ${entry.speaker} - ${entry.text.slice(0, 50)}...`)
    }
  
    console.log(`✅ Demo scenario "${scenario.title}" completed`)
    return scenario.expectedOutcomes
  }
  
  module.exports = {
    demoScenarios,
    runDemoScenario
  }
  