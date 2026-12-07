import 'dotenv/config'; import {db} from './db.js'; import {hashPassword} from './auth.js';
for(const u of [{email:'admin@nexorastar.local',nickname:'NEXORA Admin',role:'admin'},{email:'developer@nexorastar.local',nickname:'NEXORA Developer',role:'developer'}]){
 if(!db.prepare('SELECT id FROM users WHERE email=?').get(u.email)) db.prepare('INSERT INTO users(email,password_hash,nickname,role) VALUES(?,?,?,?)').run(u.email,hashPassword('ChangeMe123!'),u.nickname,u.role);
}
console.log('Seed done. Change default passwords immediately.');
