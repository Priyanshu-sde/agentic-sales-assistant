const { EventEmitter } = require('events');

class EventBus extends EventEmitter {
  constructor() {
    super();
    this.client = { isReady: false };
    console.log('EventBus initialized');
  }

  async initialize() {
    // Simulate async setup; wire external brokers here if needed
    this.client.isReady = true;
    console.log('EventBus ready');
  }

  async cleanup() {
    this.removeAllListeners();
    this.client.isReady = false;
    console.log('EventBus cleaned up');
  }

  // Publish convenience that emits to subscribers
  publish(topic, payload, source, sessionId, metadata) {
    console.log(`EventBus publish called: ${topic}`);
    // Emit with a single event object to keep handler signatures sane
    const event = {
      topic,
      payload,
      source,
      sessionId,
      metadata,
      timestamp: new Date().toISOString()
    };
    this.emit(topic, event);
    // Optional wildcard listeners
    this.emit('*', event);
  }

  // Aliases for familiarity
  subscribe(topic, handler) { this.on(topic, handler); return () => this.off(topic, handler); }
  unsubscribe(topic, handler) { this.off(topic, handler); }
}

module.exports = { EventBus };
