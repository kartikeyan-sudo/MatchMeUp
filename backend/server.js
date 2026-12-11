const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./src/config/env');
const apiRoutes = require('./src/routes');
const { notFoundHandler, errorHandler } = require('./src/middleware/error.middleware');
const { startMessageCleanupJob } = require('./src/jobs/messageCleanup.job');

const app = express();

app.set('trust proxy', 1);

const allowedOrigins = env.corsOrigin
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Logs HTTP method, URL, status, and latency only — never message payloads
app.use(morgan('tiny'));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    error: 'Too many requests. Please slow down and try again shortly.'
  }
});

app.use('/api', apiLimiter);
app.use('/api', apiRoutes);

app.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      name: 'MatchMe - Up Backend API',
      tagline: 'Swipe. Match. Connect.',
      health: '/api/health'
    }
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.info(`MatchMe - Up backend listening on port ${env.port} (${env.nodeEnv})`);
    startMessageCleanupJob();
  });
}

module.exports = app;
