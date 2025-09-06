import React, { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import { 
  Container, 
  Typography, 
  Box, 
  Grid,
  Paper,
  Button,
  Tab,
  Tabs,
  AppBar,
  Toolbar,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  Snackbar,
  Alert,
  Badge
} from '@mui/material'
import { 
  Play,
  Settings,
  Analytics,
  Mic,
  Download,
  Refresh
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

// Import custom components
import AgentFlow from './components/AgentFlow'
import IntelligenceCard from './components/IntelligenceCard'
import MetricsDashboard from './components/MetricsDashboard'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'

function App() {
  // State management
  const [sessionId, setSessionId] = useState(null)
  const [connected, setConnected] = useState(false)
  const [socket, setSocket] = useState(null)
  const [currentTab, setCurrentTab] = useState(0)
  
  // Agent & Event State
  const [agentStatuses, setAgentStatuses] = useState({})
  const [events, setEvents] = useState([])
  const [activeAgent, setActiveAgent] = useState(null)
  
  // Data State
  const [suggestions, setSuggestions] = useState([])
  const [entities, setEntities] = useState([])
  const [transcript, setTranscript] = useState([])
  const [intelligence, setIntelligence] = useState([])
  
  // UI State
  const [showSettings, setShowSettings] = useState(false)
  const [notification, setNotification] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    initializeConnection()
    return () => socket?.disconnect()
  }, [])

  const initializeConnection = async () => {
    const newSocket = io(WS_URL)
    setSocket(newSocket)
    
    newSocket.on('connect', () => {
      setConnected(true)
      showNotification('Connected to server', 'success')
    })

    newSocket.on('disconnect', () => {
      setConnected(false)
      showNotification('Disconnected from server', 'warning')
    })

    newSocket.on('agent-update', handleAgentUpdate)

    await startSession(newSocket)
  }

  const handleAgentUpdate = (data) => {
    console.log('📡 Agent update:', data)
    
    setEvents(prev => [data, ...prev.slice(0, 49)]) // Keep last 50 events
    setActiveAgent(data.agentId)
    
    if (data.sessionState) {
      setAgentStatuses(data.sessionState.agentStatuses)
    }

    // Handle different event types with enhanced logic
    switch (data.eventType) {
      case 'transcript.new':
        setTranscript(prev => [...prev, data.data])
        showNotification(`New transcript: ${data.data.text?.slice(0, 50)}...`, 'info')
        break
        
      case 'entities.extracted':
        setEntities(prev => [...prev, ...data.data.entities])
        showNotification(`Found ${data.data.entities.length} new entities`, 'success')
        break
        
      case 'intelligence.fetched':
        setIntelligence(prev => [...prev, data.data])
        showNotification(`Intelligence gathered for ${data.data.entity.name}`, 'success')
        break
        
      case 'suggestions.generated':
        setSuggestions(prev => [data.data.suggestion, ...prev])
        showNotification('New suggestion generated', 'success')
        break
    }

    setTimeout(() => setActiveAgent(null), 3000)
  }

  const startSession = async (socketConnection) => {
    try {
      setIsProcessing(true)
      const response = await fetch(`${API_URL}/api/sessions/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      
      if (response.ok) {
        const data = await response.json()
        setSessionId(data.sessionId)
        setAgentStatuses(data.agentHealth)
        
        socketConnection.emit('join-session', data.sessionId)
        showNotification(`Session started: ${data.sessionId.slice(0, 8)}`, 'success')
      }
    } catch (error) {
      showNotification('Failed to start session', 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const simulateAudioInput = async () => {
    if (!sessionId || isProcessing) return
    
    setIsProcessing(true)
    try {
      const response = await fetch(`${API_URL}/api/simulate/audio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      })
      
      if (response.ok) {
        showNotification('Processing audio input...', 'info')
      }
    } catch (error) {
      showNotification('Failed to process audio', 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const showNotification = (message, severity = 'info') => {
    setNotification({ message, severity })
    setTimeout(() => setNotification(null), 4000)
  }

  const exportSession = async () => {
    const sessionData = {
      sessionId,
      timestamp: new Date().toISOString(),
      transcript,
      entities,
      suggestions,
      intelligence,
      events: events.slice(0, 20) // Export last 20 events
    }
    
    const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sales-session-${sessionId?.slice(0, 8)}.json`
    a.click()
    
    showNotification('Session data exported', 'success')
  }

  const resetSession = async () => {
    // Clear all state
    setSuggestions([])
    setEntities([])
    setTranscript([])
    setIntelligence([])
    setEvents([])
    
    // Start new session
    await startSession(socket)
  }

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  )

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* App Bar */}
      <AppBar position="static" elevation={2}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            🤖 Agentic Sales Assistant
          </Typography>
          
          <Box display="flex" alignItems="center" gap={2}>
            <Badge 
              color="secondary" 
              badgeContent={suggestions.length}
              invisible={suggestions.length === 0}
            >
              <Button 
                color="inherit" 
                startIcon={<Analytics />}
                onClick={() => setCurrentTab(2)}
              >
                Analytics
              </Button>
            </Badge>
            
            <Button 
              color="inherit"
              startIcon={<Download />}
              onClick={exportSession}
              disabled={!sessionId}
            >
              Export
            </Button>
            
            <Button
              color="inherit"
              startIcon={<Settings />}
              onClick={() => setShowSettings(true)}
            >
              Settings
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        {/* Connection Status & Controls */}
        <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" alignItems="center" gap={2}>
              <Box 
                sx={{ 
                  width: 12, 
                  height: 12, 
                  borderRadius: '50%', 
                  bgcolor: connected ? '#4caf50' : '#f44336',
                  animation: connected ? 'pulse 2s infinite' : 'none'
                }}
              />
              <Typography variant="h6">
                {connected ? 'Connected' : 'Disconnected'}
              </Typography>
              {sessionId && (
                <Typography variant="body2" color="text.secondary">
                  Session: {sessionId.slice(0, 8)}...
                </Typography>
              )}
            </Box>
            
            <Box display="flex" gap={2}>
              <Button
                variant="contained"
                startIcon={<Mic />}
                onClick={simulateAudioInput}
                disabled={!sessionId || isProcessing}
                sx={{ minWidth: 160 }}
              >
                {isProcessing ? 'Processing...' : 'Simulate Audio'}
              </Button>
              
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={resetSession}
                disabled={isProcessing}
              >
                Reset
              </Button>
            </Box>
          </Box>
        </Paper>

        {/* Navigation Tabs */}
        <Paper elevation={2} sx={{ mb: 3 }}>
          <Tabs 
            value={currentTab} 
            onChange={(e, newValue) => setCurrentTab(newValue)}
            centered
          >
            <Tab label="Agent Flow" />
            <Tab label="Intelligence & Suggestions" />
            <Tab label="Analytics" />
          </Tabs>
        </Paper>

        {/* Tab Content */}
        <TabPanel value={currentTab} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <AgentFlow 
                agentStatuses={agentStatuses}
                activeAgent={activeAgent}
                events={events}
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Paper elevation={3} sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  📝 Live Transcript
                </Typography>
                <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                  <AnimatePresence>
                    {transcript.map((entry, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                      >
                        <Box 
                          sx={{ 
                            p: 2, 
                            mb: 1, 
                            bgcolor: entry.speaker === 'rep' ? 'primary.light' : 'secondary.light',
                            borderRadius: 2,
                            color: 'white'
                          }}
                        >
                          <Typography variant="caption" fontWeight="bold">
                            {entry.speaker.toUpperCase()}:
                          </Typography>
                          <Typography variant="body2">
                            {entry.text}
                          </Typography>
                        </Box>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper elevation={3} sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  🏷️ Extracted Entities ({entities.length})
                </Typography>
                <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                  <AnimatePresence>
                    {entities.slice(-10).map((entity, index) => (
                      <motion.div
                        key={entity.id || index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                      >
                        <Box 
                          sx={{ 
                            p: 1.5, 
                            mb: 1, 
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 1,
                            '&:hover': { bgcolor: 'action.hover' }
                          }}
                        >
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Typography variant="body2" fontWeight="bold">
                              {entity.name}
                            </Typography>
                            <Box display="flex" gap={1}>
                              <Typography variant="caption" color="primary">
                                {entity.type}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {Math.round(entity.confidence * 100)}%
                              </Typography>
                            </Box>
                          </Box>
                        </Box>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={1}>
          <Grid container spacing={3}>
            <Grid item xs={12} lg={6}>
              <Typography variant="h5" gutterBottom>
                🧠 Intelligence Gathered
              </Typography>
              {intelligence.length === 0 ? (
                <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
                  <Typography color="text.secondary">
                    No intelligence data yet. Try simulating audio input.
                  </Typography>
                </Paper>
              ) : (
                intelligence.map((intel, index) => (
                  <IntelligenceCard
                    key={index}
                    intelligence={intel.intelligence}
                    type={intel.type}
                    entity={intel.entity}
                  />
                ))
              )}
            </Grid>

            <Grid item xs={12} lg={6}>
              <Typography variant="h5" gutterBottom>
                💡 AI-Generated Suggestions ({suggestions.length})
              </Typography>
              {suggestions.length === 0 ? (
                <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
                  <Typography color="text.secondary">
                    No suggestions yet. Generate some by processing audio.
                  </Typography>
                </Paper>
              ) : (
                <AnimatePresence>
                  {suggestions.slice(0, 10).map((suggestion, index) => (
                    <motion.div
                      key={suggestion.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Paper 
                        elevation={3} 
                        sx={{ 
                          p: 3, 
                          mb: 2,
                          background: `linear-gradient(135deg, hsl(${200 + index * 30}, 70%, 60%), hsl(${230 + index * 30}, 70%, 50%))`,
                          color: 'white',
                          borderRadius: 3
                        }}
                      >
                        <Box display="flex" justifyContent="between" mb={2}>
                          <Typography variant="h6" fontWeight="bold">
                            Priority {suggestion.priority}/5
                          </Typography>
                          <Typography variant="body2" sx={{ opacity: 0.9 }}>
                            {Math.round(suggestion.confidence * 100)}% confidence
                          </Typography>
                        </Box>
                        
                        <Typography variant="body1" paragraph>
                          {suggestion.text}
                        </Typography>
                        
                        <Typography variant="body2" sx={{ opacity: 0.8 }} paragraph>
                          <strong>Category:</strong> {suggestion.category.replace('_', ' ').toUpperCase()}
                        </Typography>
                        
                        <Typography variant="body2" sx={{ opacity: 0.8 }} paragraph>
                          <strong>Reasoning:</strong> {suggestion.reasoning}
                        </Typography>
                        
                        <Typography variant="caption" sx={{ opacity: 0.7 }}>
                          Sources: {suggestion.sources.join(', ')}
                        </Typography>
                      </Paper>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={2}>
          <MetricsDashboard 
            events={events}
            suggestions={suggestions}
            agentStatuses={agentStatuses}
          />
        </TabPanel>
      </Container>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        sx={{ position: 'fixed', bottom: 24, right: 24 }}
        onClick={simulateAudioInput}
        disabled={!sessionId || isProcessing}
      >
        <Play />
      </Fab>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onClose={() => setShowSettings(false)} maxWidth="sm" fullWidth>
        <DialogTitle>⚙️ Settings</DialogTitle>
        <DialogContent>
          <Typography>
            Settings panel coming soon in production version...
          </Typography>
          <Box mt={2}>
            <Button onClick={() => setShowSettings(false)}>Close</Button>
          </Box>
        </DialogContent>
      </Dialog>

      {/* Notifications */}
      <Snackbar
        open={!!notification}
        autoHideDuration={4000}
        onClose={() => setNotification(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        {notification && (
          <Alert 
            onClose={() => setNotification(null)} 
            severity={notification.severity}
            variant="filled"
          >
            {notification.message}
          </Alert>
        )}
      </Snackbar>
    </Box>
  )
}

export default App
