#!/usr/bin/env node

/**
 * Script para análise de logs - GalaxyPanel
 * Uso: npm run logs:analyze [-- --file=logs/error.log --since=1h --filter=ERROR]
 */

const fs = require('fs')
const path = require('path')

// Parse command line arguments
const args = process.argv.slice(2)
const options = {}

args.forEach(arg => {
  if (arg.startsWith('--file=')) {
    options.file = arg.split('=')[1]
  } else if (arg.startsWith('--since=')) {
    options.since = arg.split('=')[1]
  } else if (arg.startsWith('--filter=')) {
    options.filter = arg.split('=')[1]
  } else if (arg.startsWith('--help')) {
    console.log(`
GalaxyPanel Log Analyzer

Usage: npm run logs:analyze [options]

Options:
  --file=<path>      Log file to analyze (default: logs/all.log)
  --since=<time>     Show logs since (1h, 30m, 1d, etc)
  --filter=<level>   Filter by log level (ERROR, WARN, INFO, DEBUG)
  --help             Show this help

Examples:
  npm run logs:analyze
  npm run logs:analyze -- --file=logs/error.log --since=1h
  npm run logs:analyze -- --filter=ERROR --since=24h
`)
    process.exit(0)
  }
})

// Default options
const logFile = options.file || path.join(__dirname, '..', 'logs', 'all.log')
const since = options.since ? parseTime(options.since) : null
const filter = options.filter

console.log(`🔍 Analyzing logs: ${logFile}`)
if (since) console.log(`📅 Since: ${new Date(Date.now() - since).toISOString()}`)
if (filter) console.log(`🎯 Filter: ${filter}`)

if (!fs.existsSync(logFile)) {
  console.error(`❌ Log file not found: ${logFile}`)
  process.exit(1)
}

try {
  const content = fs.readFileSync(logFile, 'utf8')
  const lines = content.split('\n').filter(line => line.trim())

  let totalLines = 0
  let filteredLines = 0
  const stats = {
    error: 0,
    warn: 0,
    info: 0,
    debug: 0,
    http: 0,
    performance: 0,
    trace: 0
  }

  const errors = []
  const warnings = []
  const slowRequests = []
  const circuitBreakerEvents = []

  lines.forEach(line => {
    try {
      const log = JSON.parse(line)
      totalLines++

      // Time filter
      if (since && new Date(log.timestamp) < new Date(Date.now() - since)) {
        return
      }

      // Level filter
      if (filter && log.level !== filter.toLowerCase()) {
        return
      }

      filteredLines++

      // Collect statistics
      if (stats[log.level] !== undefined) {
        stats[log.level]++
      }

      // Collect specific events
      if (log.level === 'error') {
        errors.push({
          timestamp: log.timestamp,
          service: log.service,
          message: log.message,
          error: log.error?.message,
          userId: log.userId,
          requestId: log.requestId
        })
      }

      if (log.level === 'warn') {
        warnings.push({
          timestamp: log.timestamp,
          service: log.service,
          message: log.message,
          userId: log.userId,
          requestId: log.requestId
        })
      }

      // Performance monitoring
      if (log.level === 'performance' || (log.duration && log.duration > 5000)) {
        slowRequests.push({
          timestamp: log.timestamp,
          service: log.service,
          method: log.method,
          duration: log.duration,
          userId: log.userId,
          requestId: log.requestId
        })
      }

      // Circuit breaker events
      if (log.message && log.message.includes('Circuit Breaker')) {
        circuitBreakerEvents.push({
          timestamp: log.timestamp,
          service: log.service,
          message: log.message,
          state: log.state
        })
      }

    } catch (e) {
      // Skip invalid JSON lines
    }
  })

  // Display results
  console.log(`\n📊 STATISTICS`)
  console.log(`Total lines processed: ${totalLines}`)
  console.log(`Filtered lines: ${filteredLines}`)
  console.log(`Time period: ${since ? `${Math.round(since / 1000 / 60)} minutes` : 'all time'}`)

  console.log(`\n📈 LOG LEVELS:`)
  Object.entries(stats).forEach(([level, count]) => {
    if (count > 0) {
      const percentage = ((count / filteredLines) * 100).toFixed(1)
      console.log(`  ${level}: ${count} (${percentage}%)`)
    }
  })

  if (errors.length > 0) {
    console.log(`\n🚨 ERRORS (${errors.length}):`)
    errors.slice(-10).forEach(error => {
      console.log(`  ${error.timestamp} [${error.service}] ${error.message}`)
      if (error.error) console.log(`    └─ ${error.error}`)
    })
    if (errors.length > 10) console.log(`    ... and ${errors.length - 10} more`)
  }

  if (warnings.length > 0) {
    console.log(`\n⚠️  WARNINGS (${warnings.length}):`)
    warnings.slice(-10).forEach(warning => {
      console.log(`  ${warning.timestamp} [${warning.service}] ${warning.message}`)
    })
    if (warnings.length > 10) console.log(`    ... and ${warnings.length - 10} more`)
  }

  if (slowRequests.length > 0) {
    console.log(`\n🐌 SLOW REQUESTS (${slowRequests.length}):`)
    slowRequests.slice(-10).forEach(req => {
      console.log(`  ${req.timestamp} [${req.service}] ${req.method} - ${req.duration}ms`)
    })
    if (slowRequests.length > 10) console.log(`    ... and ${slowRequests.length - 10} more`)
  }

  if (circuitBreakerEvents.length > 0) {
    console.log(`\n🔄 CIRCUIT BREAKER EVENTS (${circuitBreakerEvents.length}):`)
    circuitBreakerEvents.forEach(event => {
      console.log(`  ${event.timestamp} [${event.service}] ${event.message}`)
    })
  }

  // Health assessment
  console.log(`\n🏥 HEALTH ASSESSMENT:`)
  const errorRate = (stats.error / filteredLines) * 100
  const warningRate = (stats.warn / filteredLines) * 100

  if (errorRate > 10) {
    console.log(`  ❌ CRITICAL: High error rate (${errorRate.toFixed(1)}%)`)
  } else if (errorRate > 5) {
    console.log(`  ⚠️  WARNING: Elevated error rate (${errorRate.toFixed(1)}%)`)
  } else {
    console.log(`  ✅ OK: Error rate (${errorRate.toFixed(1)}%)`)
  }

  if (warningRate > 20) {
    console.log(`  ⚠️  WARNING: High warning rate (${warningRate.toFixed(1)}%)`)
  }

  if (slowRequests.length > filteredLines * 0.1) {
    console.log(`  🐌 WARNING: High number of slow requests (${slowRequests.length})`)
  }

  if (circuitBreakerEvents.length > 0) {
    console.log(`  🔄 INFO: Circuit breaker activated ${circuitBreakerEvents.length} times`)
  }

} catch (error) {
  console.error('❌ Error analyzing logs:', error.message)
  process.exit(1)
}

function parseTime(timeStr) {
  const match = timeStr.match(/^(\d+)([smhd])$/)
  if (!match) return null

  const value = parseInt(match[1])
  const unit = match[2]

  switch (unit) {
    case 's': return value * 1000
    case 'm': return value * 60 * 1000
    case 'h': return value * 60 * 60 * 1000
    case 'd': return value * 24 * 60 * 60 * 1000
    default: return null
  }
}
