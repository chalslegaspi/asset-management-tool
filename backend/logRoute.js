const express=require('express');
const router=express.Router();
const fs=require('fs');
const path=require('path');

const logFile=path.join(__dirname,'logs.txt');

router.post('/',(req,res)=>{
  const logEntry=req.body;
  if(!logEntry?.user||!logEntry?.action||!logEntry?.timestamp) return res.status(400).json({message:'Invalid log entry'});
  const logString=`[${logEntry.timestamp}] USER: ${logEntry.user} | ACTION: ${logEntry.action}\nDETAILS: ${logEntry.detail||''}\n\n`;
  fs.appendFile(logFile,logString,(err)=>{if(err)return res.status(500).json({message:'Error logging'});res.json({message:'Logged'});});
});

router.get('/',(req,res)=>{fs.readFile(logFile,'utf8',(err,data)=>{if(err)return res.status(500).json({message:'Error reading logs'});res.json({logs:data});});});

module.exports=router;
