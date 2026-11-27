import {planHandoff,checkDeployment} from './guard.mjs';
const now=Date.now(), from='0x'+'1'.repeat(40),to='0x'+'2'.repeat(40);
const plan=planHandoff({network:'testnet',requestId:'synthetic-review-1',kind:'review',from,to,expiresAt:now+60000,classification:'private_agent_context',message:'Review the synthetic test report.'},{peers:[to],usedIds:[],maxBytes:200,maxChunks:10},now);
console.log(JSON.stringify({mode:'local_synthetic_demo',plan},null,2));
if(process.argv.includes('--live')) {
  try { const result=await checkDeployment(); console.log(JSON.stringify(result,null,2)); if(result.status!=='rpc_preflight_ok')process.exitCode=1; }
  catch(e){console.error(JSON.stringify({status:'live_rpc_unverified',message:e.message}));process.exitCode=2;}
}
