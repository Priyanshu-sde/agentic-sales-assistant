import React, { useState } from 'react'
import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Chip, 
  Avatar,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Collapse,
  IconButton,
  Divider
} from '@mui/material'
import { 
  Building, 
  User, 
  TrendingUp, 
  Users, 
  DollarSign,
  Calendar,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  MapPin,
  Globe
} from 'lucide-react'
import { motion } from 'framer-motion'

const IntelligenceCard = ({ intelligence, type, entity }) => {
  const [expanded, setExpanded] = useState(false)

  if (!intelligence) return null

  const getTypeIcon = () => {
    return type === 'company' ? <Building size={20} /> : <User size={20} />
  }

  const getTypeColor = () => {
    return type === 'company' ? '#3498db' : '#e74c3c'
  }

  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num?.toString()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card 
        sx={{ 
          mb: 2,
          background: `linear-gradient(135deg, ${getTypeColor()}15, ${getTypeColor()}05)`,
          border: `1px solid ${getTypeColor()}30`,
          borderRadius: 3
        }}
      >
        <CardContent>
          {/* Header */}
          <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
            <Box display="flex" alignItems="center" gap={2}>
              <Avatar sx={{ bgcolor: getTypeColor(), width: 40, height: 40 }}>
                {getTypeIcon()}
              </Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  {intelligence.name}
                </Typography>
                {intelligence.title && (
                  <Typography variant="body2" color="text.secondary">
                    {intelligence.title}
                  </Typography>
                )}
              </Box>
            </Box>
            
            <Box display="flex" alignItems="center" gap={1}>
              <Chip 
                label={`${Math.round(intelligence.confidence * 100)}% confidence`}
                size="small"
                color="primary"
                variant="outlined"
              />
              <IconButton 
                onClick={() => setExpanded(!expanded)}
                size="small"
              >
                {expanded ? <ChevronUp /> : <ChevronDown />}
              </IconButton>
            </Box>
          </Box>

          {/* Quick Stats */}
          <Box display="flex" gap={2} flexWrap="wrap" mb={2}>
            {type === 'company' && (
              <>
                {intelligence.employeeCount && (
                  <Chip
                    icon={<Users size={16} />}
                    label={`${formatNumber(intelligence.employeeCount)} employees`}
                    variant="outlined"
                    size="small"
                  />
                )}
                {intelligence.revenue && (
                  <Chip
                    icon={<DollarSign size={16} />}
                    label={intelligence.revenue}
                    variant="outlined"
                    size="small"
                  />
                )}
                {intelligence.industry && (
                  <Chip
                    icon={<Building size={16} />}
                    label={intelligence.industry}
                    variant="outlined"
                    size="small"
                  />
                )}
              </>
            )}

            {type === 'person' && (
              <>
                {intelligence.company && (
                  <Chip
                    icon={<Building size={16} />}
                    label={intelligence.company}
                    variant="outlined"
                    size="small"
                  />
                )}
                {intelligence.mutualConnections && (
                  <Chip
                    icon={<Users size={16} />}
                    label={`${intelligence.mutualConnections} mutual`}
                    variant="outlined"
                    size="small"
                  />
                )}
              </>
            )}
          </Box>

          {/* Description */}
          {intelligence.description && (
            <Typography variant="body2" color="text.secondary" paragraph>
              {intelligence.description}
            </Typography>
          )}

          {/* Expandable Details */}
          <Collapse in={expanded}>
            <Divider sx={{ my: 2 }} />
            
            {/* Company Details */}
            {type === 'company' && (
              <Box>
                {intelligence.keyMetrics && (
                  <Box mb={2}>
                    <Typography variant="subtitle2" gutterBottom>
                      📊 Key Metrics
                    </Typography>
                    <Box display="flex" gap={2} flexWrap="wrap">
                      {intelligence.keyMetrics.growthRate && (
                        <Chip
                          icon={<TrendingUp size={16} />}
                          label={`${intelligence.keyMetrics.growthRate} growth`}
                          color="success"
                          variant="outlined"
                          size="small"
                        />
                      )}
                      {intelligence.keyMetrics.customerCount && (
                        <Chip
                          label={`${intelligence.keyMetrics.customerCount} customers`}
                          variant="outlined"
                          size="small"
                        />
                      )}
                      {intelligence.keyMetrics.retention && (
                        <Chip
                          label={`${intelligence.keyMetrics.retention} retention`}
                          color="primary"
                          variant="outlined"
                          size="small"
                        />
                      )}
                    </Box>
                  </Box>
                )}

                {intelligence.recentNews && intelligence.recentNews.length > 0 && (
                  <Box mb={2}>
                    <Typography variant="subtitle2" gutterBottom>
                      📰 Recent News
                    </Typography>
                    <List dense>
                      {intelligence.recentNews.slice(0, 3).map((news, index) => (
                        <ListItem key={index} sx={{ py: 0.5 }}>
                          <ListItemIcon>
                            <Calendar size={16} />
                          </ListItemIcon>
                          <ListItemText 
                            primary={news}
                            primaryTypographyProps={{ variant: 'body2' }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {intelligence.competitors && intelligence.competitors.length > 0 && (
                  <Box mb={2}>
                    <Typography variant="subtitle2" gutterBottom>
                      🏢 Competitors
                    </Typography>
                    <Box display="flex" gap={1} flexWrap="wrap">
                      {intelligence.competitors.slice(0, 4).map((competitor, index) => (
                        <Chip
                          key={index}
                          label={competitor}
                          size="small"
                          variant="outlined"
                          color="warning"
                        />
                      ))}
                    </Box>
                  </Box>
                )}
              </Box>
            )}

            {/* Person Details */}
            {type === 'person' && (
              <Box>
                {intelligence.recentActivity && intelligence.recentActivity.length > 0 && (
                  <Box mb={2}>
                    <Typography variant="subtitle2" gutterBottom>
                      📱 Recent Activity
                    </Typography>
                    <List dense>
                      {intelligence.recentActivity.slice(0, 3).map((activity, index) => (
                        <ListItem key={index} sx={{ py: 0.5 }}>
                          <ListItemIcon>
                            <Calendar size={16} />
                          </ListItemIcon>
                          <ListItemText 
                            primary={activity}
                            primaryTypographyProps={{ variant: 'body2' }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {intelligence.interests && intelligence.interests.length > 0 && (
                  <Box mb={2}>
                    <Typography variant="subtitle2" gutterBottom>
                      💡 Interests
                    </Typography>
                    <Box display="flex" gap={1} flexWrap="wrap">
                      {intelligence.interests.map((interest, index) => (
                        <Chip
                          key={index}
                          label={interest}
                          size="small"
                          variant="outlined"
                          color="info"
                        />
                      ))}
                    </Box>
                  </Box>
                )}
              </Box>
            )}

            {/* Sources */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                🔗 Sources
              </Typography>
              <Box display="flex" gap={1} flexWrap="wrap">
                {intelligence.sources?.map((source, index) => (
                  <Chip
                    key={index}
                    label={source}
                    size="small"
                    icon={<Globe size={12} />}
                    variant="outlined"
                    sx={{ fontSize: '0.7rem' }}
                  />
                ))}
              </Box>
            </Box>
          </Collapse>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default IntelligenceCard
