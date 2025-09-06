import React, { useState, useEffect } from 'react'
import {
  Paper,
  Typography, 
  Box,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Alert,
  CircularProgress
} from '@mui/material'
import { Play, Zap, Info } from 'lucide-react'

const DemoControls = ({ sessionId }) => {
  const [scenarios, setScenarios] = useState([])
  const [isRunning, setIsRunning] = useState(false)
  const [lastRun, setLastRun] = useState(null)

  useEffect(() => {
    loadScenarios()
  }, [])

  const loadScenarios = async () => {
    try {
      const response = await fetch('/api/demo/scenarios')
      if (response.ok) {
        const data = await response.json()
        setScenarios(data.scenarios)
      }
    } catch (error) {
      console.error('Failed to load scenarios:', error)
    }
  }

  const runScenario = async (scenarioKey) => {
    if (!sessionId || isRunning) return

    setIsRunning(true)
    try {
      const response = await fetch(`/api/demo/run/${scenarioKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      })

      if (response.ok) {
        const data = await response.json()
        setLastRun({
          scenario: scenarioKey,
          timestamp: new Date().toISOString(),
          expectedOutcomes: data.expectedOutcomes
        })
      }
    } catch (error) {
      console.error('Failed to run scenario:', error)
    } finally {
      setIsRunning(false)
    }
  }

  const runQuickDemo = async () => {
    if (!sessionId || isRunning) return

    setIsRunning(true)
    try {
      const response = await fetch('/api/demo/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      })

      if (response.ok) {
        const data = await response.json()
        setLastRun({
          scenario: 'Quick Demo',
          timestamp: new Date().toISOString(),
          expectedOutcomes: data.expectedOutcomes
        })
      }
    } catch (error) {
      console.error('Failed to run quick demo:', error)
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        🎬 Demo Control Panel
      </Typography>

      {/* Quick Demo */}
      <Box mb={3}>
        <Alert severity="info" sx={{ mb: 2 }}>
          <Typography variant="body2">
            <strong>Quick Demo:</strong> Perfect for live presentations. Runs a complete Acme Corp discovery call scenario.
          </Typography>
        </Alert>
        
        <Button
          variant="contained"
          size="large"
          startIcon={isRunning ? <CircularProgress size={20} /> : <Zap />}
          onClick={runQuickDemo}
          disabled={!sessionId || isRunning}
          fullWidth
          sx={{ mb: 2 }}
        >
          {isRunning ? 'Running Demo...' : 'Start Quick Demo'}
        </Button>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Scenario Selection */}
      <Typography variant="subtitle1" gutterBottom>
        Available Demo Scenarios:
      </Typography>

      <List>
        {scenarios.map((scenario) => (
          <ListItem key={scenario.key} divider>
            <ListItemText
              primary={scenario.title}
              secondary={
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {scenario.description}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {scenario.transcriptLength} conversation turns
                  </Typography>
                </Box>
              }
            />
            <ListItemSecondaryAction>
              <Button
                startIcon={<Play />}
                onClick={() => runScenario(scenario.key)}
                disabled={!sessionId || isRunning}
                size="small"
                variant="outlined"
              >
                Run
              </Button>
            </ListItemSecondaryAction>
          </ListItem>
        ))}
      </List>

      {/* Last Run Info */}
      {lastRun && (
        <Box mt={3}>
          <Alert severity="success">
            <Typography variant="body2">
              <strong>Last Run:</strong> {lastRun.scenario} at {new Date(lastRun.timestamp).toLocaleTimeString()}
            </Typography>
            {lastRun.expectedOutcomes && (
              <Box mt={1}>
                <Typography variant="caption" display="block">
                  Expected entities: {lastRun.expectedOutcomes.entities?.join(', ')}
                </Typography>
                <Typography variant="caption" display="block">
                  Expected suggestions: {lastRun.expectedOutcomes.suggestions?.length || 0}
                </Typography>
              </Box>
            )}
          </Alert>
        </Box>
      )}

      {/* Demo Tips */}
      <Box mt={3}>
        <Alert severity="warning">
          <Typography variant="body2">
            <strong>Demo Tips:</strong>
          </Typography>
          <Typography variant="caption" component="div" sx={{ mt: 1 }}>
            • Wait for each agent to complete before expecting next results<br />
            • Watch the Agent Flow visualization for real-time processing<br />
            • Switch to Intelligence & Suggestions tab to see results<br />
            • Use Analytics tab to show performance metrics
          </Typography>
        </Alert>
      </Box>
    </Paper>
  )
}

export default DemoControls
