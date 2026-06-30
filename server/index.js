import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initDb } from './db.js';
import { startSlaService } from './services/slaService.js';
import authRoutes from './routes/auth.js';
import issueRoutes from './routes/issues.js';
import analyticsRoutes from './routes/analytics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Database & Seed Data
initDb();

// Start Background SLA Escalation Timers
startSlaService(10); // Checks every 10 minutes

// Middlewares
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Security headers for serving uploads safely
app.use('/uploads', (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  next();
}, express.static(uploadsDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check endpoint for Cloud Run / load balancers
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date(), service: 'Community Hero API Platform' });
});

// Production Static Asset Serving (React Vite SPA)
const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      res.sendFile(path.join(distPath, 'index.html'));
    }
  });
} else {
  app.get('/', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Community Hero API Platform</title>
          <style>
            body { font-family: sans-serif; background: #0f172a; color: #f8fafc; padding: 3rem; text-align: center; }
            .card { background: #1e293b; max-width: 600px; margin: 0 auto; padding: 2rem; border-radius: 16px; border: 1px solid #334155; }
            h1 { color: #06b6d4; margin-bottom: 0.5rem; }
            a { color: #38bdf8; text-decoration: none; font-weight: bold; }
            .btn { display: inline-block; background: #06b6d4; color: white; padding: 0.75rem 1.5rem; border-radius: 8px; margin-top: 1rem; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>⚡ Community Hero API Server</h1>
            <p>The backend REST API and SQLite database engine are running successfully!</p>
            <hr style="border-color: #334155; margin: 1.5rem 0;" />
            <p>API Health Endpoint: <a href="/api/health">/api/health</a> | Public Issues API: <a href="/api/issues">/api/issues</a></p>
          </div>
        </body>
      </html>
    `);
  });
}

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Community Hero Server listening on port ${PORT}`);
});
