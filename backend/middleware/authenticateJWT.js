const jwt=require('jsonwebtoken');
const JWT_SECRET=process.env.JWT_SECRET;

function authenticateJWT(req,res,next){
  const header=req.headers['authorization'];
  const token=header?.split(' ')[1];
  if(!token) return res.status(401).json({message:'Token not provided'});
  jwt.verify(token,JWT_SECRET,(err,user)=>{if(err) return res.status(403).json({message:'Invalid token'}); req.user=user; next();});
}

module.exports={authenticateJWT};
