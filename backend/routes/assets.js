const express=require('express');
const router=express.Router();
const db=require('../db/mssql');
const jwt=require('jsonwebtoken');

const JWT_SECRET=process.env.JWT_SECRET;

function authenticateToken(req,res,next){
  const header=req.headers['authorization'];
  const token=header?.split(' ')[1];
  if(!token) return res.status(401).json({message:'Token not provided'});
  jwt.verify(token,JWT_SECRET,(err,user)=>{
    if(err) return res.status(403).json({message:'Invalid token'});
    req.user=user;
    next();
  });
}

// GET all assets
router.get('/',authenticateToken,async(req,res)=>{
  try{const rows=await db.all('SELECT * FROM Assets');res.json(rows);}catch(err){console.error(err);res.status(500).json({message:'Failed to fetch assets'});}
});

// GET recently added
router.get('/recently-added',authenticateToken,async(req,res)=>{
  try{const rows=await db.all('SELECT * FROM Assets ORDER BY CreatedAt DESC OFFSET 0 ROWS FETCH NEXT 5 ROWS ONLY');res.json(rows);}catch(err){console.error(err);res.status(500).json({message:'Failed to fetch recently added assets'});}
});

// GET recently updated
router.get('/recently-updated',authenticateToken,async(req,res)=>{
  try{const rows=await db.all('SELECT * FROM Assets WHERE UpdatedAt IS NOT NULL ORDER BY UpdatedAt DESC OFFSET 0 ROWS FETCH NEXT 5 ROWS ONLY');res.json(rows);}catch(err){console.error(err);res.status(500).json({message:'Failed to fetch recently updated assets'});}
});

// GET by ID
router.get('/:id',authenticateToken,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isInteger(id)) return res.status(400).json({message:'Invalid asset ID'});
  try{
    const asset=await db.get('SELECT * FROM Assets WHERE ID=?',[id]);
    if(!asset) return res.status(404).json({message:'Asset not found'});
    res.json(asset);
  }catch(err){console.error(err);res.status(500).json({message:'Failed to fetch asset'});}
});

// ADD asset
router.post('/',authenticateToken,async(req,res)=>{
  try{
    const a=req.body;
    const createdAt=new Date().toISOString();
    const result=await db.run(`INSERT INTO Assets (Terminal,Location,Purpose,Type,End_User,Host_Name,Model_Number,Serial_Number,Tag_Number,DA_Asset,LPO,Remarks,Asset_Belongs_to,Operating_System,System_Manufacturer,Total_Physical_Memory,HardDisk,OSArchitecture,USB_LAN_Extender,PATH_A_IP,PATH_A_SubnestMask,PATH_A_Gateway,PATH_B_IP,PATH_B_SubnestMask,PATH_B_Gateway,MS_Office,AntiVirus,CreatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [a.Terminal,a.Location,a.Purpose,a.Type,a.End_User,a.Host_Name,a.Model_Number,a.Serial_Number,a.Tag_Number,a.DA_Asset,a.LPO,a.Remarks,a.Asset_Belongs_to,a.Operating_System,a.System_Manufacturer,a.Total_Physical_Memory,a.HardDisk,a.OSArchitecture,a.USB_LAN_Extender,a.PATH_A_IP,a.PATH_A_SubnestMask,a.PATH_A_Gateway,a.PATH_B_IP,a.PATH_B_SubnestMask,a.PATH_B_Gateway,a.MS_Office,a.AntiVirus,createdAt]);
    const newAsset=await db.get('SELECT * FROM Assets WHERE ID=?',[result.lastID]);
    res.status(201).json(newAsset);
  }catch(err){console.error(err);res.status(500).json({message:'Failed to add asset'});}
});

// UPDATE asset
router.put('/:id',authenticateToken,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isInteger(id)) return res.status(400).json({message:'Invalid asset ID'});
  try{
    const a=req.body;a.UpdatedAt=new Date().toISOString();
    const fields=Object.keys(a).map(k=>`${k}=?`).join(', ');
    await db.run(`UPDATE Assets SET ${fields} WHERE ID=?`,[...Object.values(a),id]);
    const updated=await db.get('SELECT * FROM Assets WHERE ID=?',[id]);
    res.json(updated);
  }catch(err){console.error(err);res.status(500).json({message:'Failed to update asset'});}
});

// DELETE asset
router.delete('/:id',authenticateToken,async(req,res)=>{
  const id=Number(req.params.id);
  if(!Number.isInteger(id)) return res.status(400).json({message:'Invalid asset ID'});
  try{await db.run('DELETE FROM Assets WHERE ID=?',[id]);res.json({message:'Asset deleted successfully'});}catch(err){console.error(err);res.status(500).json({message:'Failed to delete asset'});}
});

module.exports=router;
