import React, { useState, useEffect } from 'react'
import { 
  Box, 
  Paper, 
  Typography, 
  Grid,
  LinearProgress,
  Chip
} from '@mui/material'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts'
import { motion } from 'framer-motion'
import { Clock, Zap, Target, TrendingUp } from 'lucide-react'

const MetricsDashboard = ({ events, suggestions, agentStatuses }) => {
  const [metrics, setMetrics] = useState({
    avgProcessingTime: 0,
    totalSuggestions: 0,
    confidenceAvg: 0,
    agentActivity: []
  })

  useEffect(() => {
    calculateMetrics()
  }, [events, suggestions])

  const calculateMetrics = () => {
    // Processing time analysis
    const processingTimes = events
      .filter(e => e.metadata?.processingTimeMs)
      .map(e => e.metadata.processingTimeMs)
    
    const avgProcessingTime = processingTimes.length > 0 
      ? processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length 
      : 0

    // Confidence analysis  
    const confidences = suggestions.map(s => s.confidence)
    const confidenceAvg = confidences.length > 0
      ? confidences.reduce((a, b) => a + b, 0) / confidences.length
      : 0

    // Agent activity
    const agentActivity = Object.entries(agentStatuses).map(([agent, status]) => {
      const agentEvents = events.filter(e => e.agentId === agent).length
      return {
        agent: agent.replace('Agent', ''),
        events: agentEvents,
        status: status === 'processing' ? 100 : status === 'completed' ? 75 : 25
      }
    })

    setMetrics({
      avgProcessingTime: Math.round(avgProcessingTime),
      totalSuggestions: suggestions.length,
      confidenceAvg: Math.round(confidenceAvg * 100),
      agentActivity
    })
  }

  const performanceData = events.slice(0, 10).reverse().map((event, index) => ({
    time: index + 1,
    latency: event.metadata?.processingTimeMs || 0,
    confidence: Math.round((event.metadata?.confidence || 0) * 100)
  }))

  const suggestionCategories = suggestions.reduce((acc, s) => {
    acc[s.category] = (acc[s.category] || 0) + 1
    return acc
  }, {})

  const categoryData = Object.entries(suggestionCategories).map(([category, count]) => ({
    category: category.replace('_', ' '),
    count,
    color: `hsl(${Math.random() * 360}, 70%, 60%)`
  }))

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        📊 Real-Time Analytics
      </Typography>

      {/* Key Metrics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <motion.div whileHover={{ scale: 1.02 }}>
            <Paper 
              elevation={3} 
              sx={{ 
                p: 3, 
                textAlign: 'center',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white'
              }}
            >
              <Clock size={32} style={{ marginBottom: 8 }} />
              <Typography variant="h4" fontWeight="bold">
                {metrics.avgProcessingTime}ms
              </Typography>
              <Typography variant="body2">
                Avg Processing Time
              </Typography>
            </Paper>
          </motion.div>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <motion.div whileHover={{ scale: 1.02 }}>
            <Paper 
              elevation={3} 
              sx={{ 
                p: 3, 
                textAlign: 'center',
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                color: 'white'
              }}
            >
              <Target size={32} style={{ marginBottom: 8 }} />
              <Typography variant="h4" fontWeight="bold">
                {metrics.confidenceAvg}%
              </Typography>
              <Typography variant="body2">
                Avg Confidence
              </Typography>
            </Paper>
          </motion.div>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <motion.div whileHover={{ scale: 1.02 }}>
            <Paper 
              elevation={3} 
              sx={{ 
                p: 3, 
                textAlign: 'center',
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                color: 'white'
              }}
            >
              <Zap size={32} style={{ marginBottom: 8 }} />
              <Typography variant="h4" fontWeight="bold">
                {metrics.totalSuggestions}
              </Typography>
              <Typography variant="body2">
                Total Suggestions
              </Typography>
            </Paper>
          </motion.div>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <motion.div whileHover={{ scale: 1.02 }}>
            <Paper 
              elevation={3} 
              sx={{ 
                p: 3, 
                textAlign: 'center',
                background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
                color: 'white'
              }}
            >
              <TrendingUp size={32} style={{ marginBottom: 8 }} />
              <Typography variant="h4" fontWeight="bold">
                {events.length}
              </Typography>
              <Typography variant="body2">
                Total Events
              </Typography>
            </Paper>
          </motion.div>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
        {/* Performance Over Time */}
        <Grid item xs={12} md={8}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Performance Over Time
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Bar yAxisId="left" dataKey="latency" fill="#8884d8" name="Latency (ms)" />
                <Line 
                  yAxisId="right" 
                  type="monotone" 
                  dataKey="confidence" 
                  stroke="#82ca9d" 
                  strokeWidth={3}
                  name="Confidence %"
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Suggestion Categories */}
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Suggestion Types
            </Typography>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ category, percent }) => 
                      `${category} (${(percent * 100).toFixed(0)}%)`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Box textAlign="center" py={8}>
                <Typography color="text.secondary">
                  No suggestions yet
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Agent Activity */}
        <Grid item xs={12}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Agent Activity Status
            </Typography>
            <Grid container spacing={2}>
              {metrics.agentActivity.map((agent, index) => (
                <Grid item xs={12} sm={6} md={3} key={agent.agent}>
                  <Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="body2" fontWeight="bold">
                        {agent.agent}
                      </Typography>
                      <Chip 
                        label={`${agent.events} events`}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={agent.status} 
                      sx={{ 
                        height: 8, 
                        borderRadius: 4,
                        backgroundColor: 'rgba(0,0,0,0.1)'
                      }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      Activity Level: {agent.status}%
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}

export default MetricsDashboard
