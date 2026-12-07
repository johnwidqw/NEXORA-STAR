import jwt from 'jsonwebtoken'; import bcrypt from 'bcryptjs';
export const hashPassword=p=>bcrypt.hashSync(p,12); export const verifyPassword=(p,h)=>bcrypt.compareSync(p,h);
export const signToken=u=>jwt.sign({id:u.id,role:u.role,email:u.email},process.env.JWT_SECRET,{expiresIn:'12h'});
export function auth(req,res,next){try{const t=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');req.user=jwt.verify(t,process.env.JWT_SECRET);next()}catch{res.status(401).json({error:'Sesi tidak valid'})}}
export const allow=(...roles)=>(req,res,next)=>roles.includes(req.user?.role)?next():res.status(403).json({error:'Akses ditolak'});
