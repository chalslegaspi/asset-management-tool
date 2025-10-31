/**
 * server.js
 * Main Express server for Asset Management Tool
 *
 * - Debug wrappers included to help trace mounting issues (remove in production).
 * - Serves static Angular files from DIST_FOLDER.
 * - Mounts API routers and provides SPA fallback via middleware (avoids path-to-regexp issues).
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
const db = require('./db/mssql');

const authRouter = require('./routes/auth');
const assetsRouter = require('./routes/assets');
const logRouter = require('./logRoute');
const { authenticateJWT } = require('./middleware/authenticateJWT');

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_ORIGIN = 'http://localhost:4200';
const DIST_FOLDER = process.env.DIST_FOLDER || path.join(__dirname, '..', 'dist', 'your-app-name');

// ----------------- DEBUG WRAPPERS (inserted to find bad mount values) -----------------
// Place these immediately after `app` creation and before any app.use / app.METHOD calls.
// They log the first arg passed to app.use and the path arg passed to app.get/post/etc.
// Remove or comment out these wrappers once you identify/fix the issue.
const originalAppUse = app.use.bind(app);
app.use = function (...args) {
  try {
    const first = args[0];
    const printable = typeof first === 'string'
      ? first
      : (first && (first.path || first.name)) || String(first);
    console.log('[DEBUG] app.use called with first arg ->', printable);
  } catch (e) {
    console.log('[DEBUG] app.use called (could not stringify first arg)');
  }
  return originalAppUse(...args);
};

['get', 'post', 'put', 'delete', 'options'].forEach((method) => {
  const orig = app[method].bind(app);
  app[method] = function (pathArg, ...rest) {
    try {
      console.log(`[DEBUG] app.${method} called with path ->`, pathArg);
    } catch (e) {
      console.log(`[DEBUG] app.${method} called (could not stringify pathArg)`);
    }
    return orig(pathArg, ...rest);
  };
});

console.log('[DEBUG] DIST_FOLDER =', DIST_FOLDER);
console.log('[DEBUG] FRONTEND_ORIGIN =', FRONTEND_ORIGIN);
console.log('[DEBUG] ENV VARS (PATH-LIKE):', {
  PORT: process.env.PORT,
  DIST_FOLDER: process.env.DIST_FOLDER,
  NODE_ENV: process.env.NODE_ENV
});
// ----------------- END DEBUG WRAPPERS -----------------

// --- Middleware ---
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: FRONTEND_ORIGIN,
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-Requested-With']
}));
app.options(/.*/, cors({ origin: FRONTEND_ORIGIN, credentials: true }));

// --- Request logging ---
app.use((req,res,next) => {
  console.log(`${new Date().toISOString()} --> ${req.method} ${req.originalUrl}`);
  next();
});

// --- Serve Angular static files ---
try {
  if (typeof DIST_FOLDER === 'string' && (DIST_FOLDER.startsWith('http://') || DIST_FOLDER.startsWith('https://'))) {
    console.warn('[WARN] DIST_FOLDER looks like a URL. express.static expects a filesystem path. Value:', DIST_FOLDER);
  }
  app.use(express.static(DIST_FOLDER));
  console.log('Static files served from', DIST_FOLDER);
} catch(e) {
  console.log('Static files not served (DIST_FOLDER not found or error):', DIST_FOLDER, e?.message || e);
}

// --- API Routes ---
app.use('/api', authRouter);
app.use('/api/assets', assetsRouter);
app.use('/api/logs', logRouter);

// --- Action confirmation ---
app.post('/api/confirm-action', authenticateJWT, async (req,res) => {
  const { password, action, assetId } = req.body;
  if(!password||!action) return res.status(400).json({message:'Missing parameters'});
  try {
    const userResult = await db.get('SELECT * FROM Users WHERE ID=?',[req.user.id]);
    const user = Array.isArray(userResult)?userResult[0]:userResult;
    if(!user) return res.status(404).json({message:'User not found'});
    const storedHash = user.password_hash||user.password||user.passwordHash;
    if(!storedHash) return res.status(500).json({message:'Password field not found'});
    const bcrypt = require('bcrypt');
    const match = await bcrypt.compare(password,storedHash);
    if(!match) return res.status(403).json({message:'Password confirmation failed'});
    await db.run(`INSERT INTO Logs (UserID, Action, AssetID, Timestamp) VALUES (?,?,?,?)`,
      [req.user.id, action, assetId||null, new Date().toISOString()]);
    res.json({message:'Password confirmed'});
  } catch(err) {
    console.error('[confirm-action error]',err);
    res.status(500).json({message:'Failed to confirm action'});
  }
});

// --- Health check ---
app.get('/health',(req,res)=>res.json({status:'ok'}));

// --- Debug token endpoint ---
app.post('/debug/decode-token',(req,res)=>{
  const token=req.body?.token;
  if(!token) return res.status(400).json({message:'Missing token'});
  try {
    const decoded = require('jsonwebtoken').decode(token,{complete:true});
    return res.json({decoded});
  } catch(err){
    return res.status(400).json({message:'Invalid token',error:String(err)});
  }
});

// --- SPA fallback (middleware-based to avoid path-to-regexp issues) ---
app.use((req, res, next) => {
  // Let API routes and API-like paths through
  if (req.path.startsWith('/api/')) return next();

  const indexPath = path.join(DIST_FOLDER, 'index.html');
  fs.access(indexPath, fs.constants.R_OK, (err) => {
    if (err) return next(err);
    res.sendFile(indexPath, (err) => {
      if (err) return next(err);
    });
  });
});

// --- Start server ---
async function start(){
  try {
    await db.connect?.();
    const server = app.listen(PORT,()=>console.log(`Server listening on port ${PORT}`));
    const shutdown=async(exitCode=0)=>{
      try{server.close(()=>console.log('HTTP server closed.')); await db.close?.();}finally{process.exit(exitCode);}
    };
    process.on('SIGINT',()=>shutdown(0));
    process.on('SIGTERM',()=>shutdown(0));
    process.on('uncaughtException',(err)=>{console.error('uncaughtException',err); shutdown(1);});
    process.on('unhandledRejection',(reason)=>{console.error('unhandledRejection',reason); shutdown(1);});
  } catch(err){
    console.error('Failed to start server:',err);
    await db.close?.();
    process.exit(1);
  }
}
start();