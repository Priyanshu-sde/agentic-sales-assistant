const axios = require('axios');
const { EventBus } = require('../shared/event-bus');
const { AgentStatus } = require('../shared/models');

class STTAgent {
  constructor() {
    this.eventBus = null;
    this.isProcessing = false;
    this.agentId = 'stt';
  }

  async initialize() {
    this.eventBus = new EventBus();
    await this.eventBus.initialize();
    
    // Subscribe to audio processing requests
    await this.eventBus.subscribe(['process.audio', 'session.started'], this.handleEvent.bind(this));
    
    console.log('🎤 STT Agent initialized and ready');
  }

  async handleEvent(envelope) {
    const { eventType, data, sessionId } = envelope;
    
    if (eventType === 'process.audio') {
      await this.processAudio(data, sessionId);
    } else if (eventType === 'session.started') {
      await this.publishStatus(AgentStatus.IDLE, sessionId);
    }
  }

  async processAudio(audioData, sessionId) {
    this.isProcessing = true;
    await this.publishStatus(AgentStatus.PROCESSING, sessionId);
    
    const startTime = Date.now();
    
    try {
      console.log('🎤 Processing audio for transcription...');
      
      // For demo purposes, we'll simulate real STT with mock data
      // In production, this would call AssemblyAI or OpenAI Whisper
      const transcript = await this.mockTranscription(audioData);
      
      const processingTime = Date.now() - startTime;
      
      // Publish transcript result
      await this.eventBus.publish(
        'transcript.new',
        {
          text: transcript.text,
          speaker: transcript.speaker,
          confidence: transcript.confidence,
          timestamp: new Date().toISOString()
        },
        this.agentId,
        sessionId,
        {
          confidence: transcript.confidence,
          sources: ['mock-stt-engine'],
          processingTimeMs: processingTime
        }
      );

      await this.publishStatus(AgentStatus.COMPLETED, sessionId);
      console.log(`✅ STT completed in ${processingTime}ms`);

    } catch (error) {
      console.error('❌ STT processing failed:', error);
      await this.publishStatus(AgentStatus.ERROR, sessionId);
    } finally {
      this.isProcessing = false;
    }
  }

  async mockTranscription(audioData) {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // Mock transcription results based on audio input or use predefined
    const mockTranscripts = [
      {
        text: "Hi John, thanks for taking the time today. I know Acme has been on an incredible growth trajectory lately.",
        speaker: "rep",
        confidence: 0.95
      },
      {
        text: "Absolutely, we've been scaling rapidly. We just announced our Series B and we're looking at tools to help us automate more of our internal processes.",
        speaker: "prospect", 
        confidence: 0.92
      },
      {
        text: "That's fantastic news about the Series B! I saw that Acme raised $25M. How are you planning to use automation to scale your operations?",
        speaker: "rep",
        confidence: 0.94
      },
      {
        text: "We're especially focused on workflow automation now since our team is growing so quickly. We need better visibility into our processes.",
        speaker: "prospect",
        confidence: 0.93
      }
    ];

    // Return random transcript or cycle through them
    const randomIndex = Math.floor(Math.random() * mockTranscripts.length);
    return mockTranscripts[randomIndex];
  }

  // Real AssemblyAI integration (for later use)
  async realTimeTranscription(audioBuffer) {
    const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY;
    
    if (!ASSEMBLYAI_API_KEY) {
      throw new Error('AssemblyAI API key not configured');
    }

    try {
      // Upload audio file
      const uploadResponse = await axios.post('https://api.assemblyai.com/v2/upload', audioBuffer, {
        headers: {
          'authorization': ASSEMBLYAI_API_KEY,
          'content-type': 'application/octet-stream'
        }
      });

      const audioUrl = uploadResponse.data.upload_url;

      // Submit for transcription
      const transcriptResponse = await axios.post('https://api.assemblyai.com/v2/transcript', {
        audio_url: audioUrl,
        speaker_labels: true,
        auto_highlights: true
      }, {
        headers: { 'authorization': ASSEMBLYAI_API_KEY }
      });

      // Poll for results
      const transcriptId = transcriptResponse.data.id;
      return await this.pollForResults(transcriptId);

    } catch (error) {
      console.error('AssemblyAI transcription failed:', error);
      throw error;
    }
  }

  async pollForResults(transcriptId) {
    const maxAttempts = 30;
    let attempts = 0;

    while (attempts < maxAttempts) {
      const response = await axios.get(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
        headers: { 'authorization': process.env.ASSEMBLYAI_API_KEY }
      });

      if (response.data.status === 'completed') {
        return {
          text: response.data.text,
          confidence: response.data.confidence,
          speakers: response.data.utterances || []
        };
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
    }

    throw new Error('Transcription timeout');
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
    console.log('🧹 STT Agent cleaned up');
  }
}

module.exports = { STTAgent };

// Auto-start if run directly
if (require.main === module) {
  const agent = new STTAgent();
  agent.initialize().catch(console.error);
  
  // Graceful shutdown
  process.on('SIGINT', async () => {
    await agent.cleanup();
    process.exit(0);
  });
}
