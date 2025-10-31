const express=require('express');
const router=express.Router();
const jwt=require('jsonwebtoken');
const bcrypt=require('bcrypt');
const db=require('../db/mssql');
const {addRefreshToken,removeRefreshToken,hasRefreshToken,rotateRefreshToken}=require('../lib/tokenStore');

const ACCESS_TOKEN_EXP=process.env.ACCESS_TOKEN_EXP||'15m';
const REFRESH_TOKEN_EXP_SECONDS=parseInt(process.env.REFRESH_TOKEN_EXP_SECONDS||'86400');
const ACCESS_SECRET=process.env.JWT_SECRET||'change_this_access_secret';
const REFRESH_SECRET=process.env.REFRESH_SECRET||'change_this_refresh_secret';
const REFRESH_COOKIE_NAME='refreshToken';
const COOKIE_OPTIONS={httpOnly:true,secure:false,sameSite:'lax',path:'/api',maxAge:REFRESH_TOKEN_EXP_SECONDS*1000};

function createAccessToken(payload){return jwt.sign(payload,ACCESS_SECRET,{expiresIn:ACCESS_TOKEN_EXP});}
function createRefreshToken(payload){return jwt.sign(payload,REFRESH_SECRET,{expiresIn:REFRESH_TOKEN_EXP_SECONDS});}

// POST /api/login
router.post('/login',async(req,res)=>{
  const {username,password}=req.body;
  if(!username||!password) return res.status(400).json({message:'Missing credentials'});
  try{
    const userResult=await db.get('SELECT * FROM Users WHERE username=?',[username]);
    const user=Array.isArray(userResult)?userResult[0]:userResult;
    if(!user) return res.status(401).json({message:'Invalid credentials'});
    const storedHash=user.password_hash||user.password||user.passwordHash;
    const match=await bcrypt.compare(password,storedHash);
    if(!match) return res.status(401).json({message:'Invalid credentials'});
    const userPayload={id:user.ID||user.id||user.Id,username:user.username||username};
    const accessToken=createAccessToken(userPayload);
    const refreshToken=createRefreshToken(userPayload);
    addRefreshToken(refreshToken,userPayload.id);
    res.cookie(REFRESH_COOKIE_NAME,refreshToken,COOKIE_OPTIONS);
    res.json({token:accessToken,username:user.username||username,role:user.role||user.Role||''});
  }catch(err){console.error('[login error]',err);res.status(500).json({message:'Login failed'});}
});

// POST /api/refresh
router.post('/refresh',async(req,res)=>{
  const token=req.cookies?.[REFRESH_COOKIE_NAME];
  if(!token) return res.status(401).json({message:'No refresh token'});
  try{
    const payload=jwt.verify(token,REFRESH_SECRET);
    if(!hasRefreshToken(token)) return res.status(403).json({message:'Refresh token revoked'});
    const userPayload={id:payload.id||payload.ID||payload.userId,username:payload.username};
    const newRefreshToken=createRefreshToken(userPayload);
    rotateRefreshToken(token,newRefreshToken,userPayload.id);
    const newAccessToken=createAccessToken(userPayload);
    res.cookie(REFRESH_COOKIE_NAME,newRefreshToken,COOKIE_OPTIONS);
    res.json({token:newAccessToken});
  }catch(err){console.warn('[refresh error]',err?.name,err?.message);res.status(403).json({message:'Invalid refresh token'});}
});

// POST /api/logout
router.post('/logout',(req,res)=>{
  const token=req.cookies?.[REFRESH_COOKIE_NAME];
  if(token) removeRefreshToken(token);
  res.clearCookie(REFRESH_COOKIE_NAME,{path:'/api'});
  res.json({message:'Logged out'});
});

module.exports=router;
