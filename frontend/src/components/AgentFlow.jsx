import React, { useState, useEffect } from 'react'
import { Box, Paper, Typography } from '@mui/material'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Mic, 
  Users, 
  Brain, 
  Lightbulb, 
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Clock
} from 'lucide-react'

const AgentFlow = ({ agentStatuses, activeAgent, events }) => {
  const [flowAnimation, setFlowAnimation] = useState({})

  const agents = [
    { id: 'stt', name: 'Speech-to-Text', icon: Mic, color: '#e74c3c' },
    { id: 'entityExtractor', name: 'Entity Extractor', icon: Users, color: '#f39c12' },
    { id: 'intelligence', name: 'Intelligence', icon: Brain, color: '#3498db' },
    { id: 'suggestionEngine', name: 'Suggestions', icon: Lightbulb, color: '#2ecc71' }
  ]

  useEffect(() => {
    // Animate data flow when events occur
    const latestEvent = events[0]
    if (latestEvent) {
      const agentIndex = agents.findIndex(a => a.id === latestEvent.agentId)
      if (agentIndex !== -1 && agentIndex < agents.length - 1) {
        setFlowAnimation({ from: agentIndex, to: agentIndex + 1, timestamp: Date.now() })
        setTimeout(() => setFlowAnimation({}), 2000)
      }
    }
  }, [events])

  const getStatusIcon = (status, isActive) => {
    if (isActive) return <Clock size={16} />
    switch (status) {
      case 'completed': return <CheckCircle size={16} />
      case 'error': return <AlertCircle size={16} />
      default: return null
    }
  }

  return (
    <Paper elevation={3} sx={{ p: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Typography variant="h6" sx={{ color: 'white', mb: 3, textAlign: 'center' }}>
        🔄 Agent Processing Flow
      </Typography>
      
      <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap">
        {agents.map((agent, index) => {
          const status = agentStatuses[agent.id] || 'idle'
          const isActive = activeAgent === agent.id
          const Icon = agent.icon

          return (
            <React.Fragment key={agent.id}>
              {/* Agent Node */}
              <motion.div
                animate={{
                  scale: isActive ? 1.1 : 1,
                  y: isActive ? -5 : 0
                }}
                transition={{ duration: 0.3 }}
              >
                <Box
                  sx={{
                    position: 'relative',
                    width: 80,
                    height: 80,
                    borderRadius: '50%',
                    background: isActive 
                      ? `linear-gradient(135deg, ${agent.color}, #ffffff40)`
                      : `${agent.color}20`,
                    border: `3px solid ${agent.color}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    boxShadow: isActive ? `0 0 20px ${agent.color}60` : 'none',
                    transition: 'all 0.3s ease'
                  }}
                  className={isActive ? 'pulsing-agent' : ''}
                >
                  <Icon size={24} color={agent.color} />
                  
                  {/* Status Indicator */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -8,
                      right: -8,
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: agent.color,
                      border: `2px solid ${agent.color}`,
                      fontSize: '12px'
                    }}
                  >
                    {getStatusIcon(status, isActive)}
                  </Box>
                </Box>
                
                {/* Agent Name */}
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'white', 
                    textAlign: 'center', 
                    display: 'block',
                    mt: 1,
                    fontWeight: isActive ? 'bold' : 'normal'
                  }}
                >
                  {agent.name}
                </Typography>
              </motion.div>

              {/* Flow Arrow */}
              {index < agents.length - 1 && (
                <Box sx={{ position: 'relative', flex: '1 0 auto', mx: 2 }}>
                  <ArrowRight size={24} color="rgba(255,255,255,0.6)" />
                  
                  {/* Animated Data Flow */}
                  <AnimatePresence>
                    {flowAnimation.from === index && (
                      <motion.div
                        initial={{ x: -20, opacity: 0, scale: 0.8 }}
                        animate={{ x: 20, opacity: 1, scale: 1 }}
                        exit={{ x: 40, opacity: 0, scale: 0.8 }}
                        transition={{ duration: 1.5, ease: "easeInOut" }}
                        style={{
                          position: 'absolute',
                          top: -8,
                          left: -10,
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: 'linear-gradient(45deg, #ffd700, #ff6b6b)',
                          boxShadow: '0 0 10px #ffd700'
                        }}
                      />
                    )}
                  </AnimatePresence>
                </Box>
              )}
            </React.Fragment>
          )
        })}
      </Box>

      {/* Flow Status */}
      <Box mt={3} textAlign="center">
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
          {activeAgent 
            ? `🔄 ${agents.find(a => a.id === activeAgent)?.name || activeAgent} is processing...`
            : '⚡ Ready for next input'
          }
        </Typography>
      </Box>
    </Paper>
  )
}

export default AgentFlow
