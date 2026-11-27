import { createHash } from 'node:crypto';

// COTI Testnet parameters documented by COTI's Private Messaging SDK.
export const TESTNET = Object.freeze({chainId:7082400n,rpc:'https://testnet.coti.io/rpc',contract:'0xa4C514225Db5B8AE6eF1548d4CE912234A7CD954',chunkBytes:24});
const address = /^0x[0-9a-f]{40}$/i;
const id = /^[a-zA-Z0-9_-]{1,80}$/;
const hex = /^0x[0-9a-f]+$/i;
const zero = /^0x0{40}$/i;
const kinds = new Set(['delegate','review','private_reply','evidence_handoff']);
const own = (o,k) => Object.hasOwn(o,k);
function addr(v) { return typeof v === 'string' && address.test(v) && !zero.test(v); }
function reject(reason) { return Object.freeze({status:'blocked',reason}); }

// Conservative Unicode-safe planning estimate. The SDK performs its own actual chunking.
export function chunkCount(s, limit=TESTNET.chunkBytes) {
  if (!Number.isInteger(limit) || limit < 4) throw Error('Invalid byte limit');
  let count=0, bytes=0;
  for (const cp of s) {
    const n=Buffer.byteLength(cp,'utf8');
    if (bytes+n > limit) { count++; bytes=0; }
    bytes+=n;
  }
  return count + Number(bytes>0);
}

// Local policy only: does not encrypt, sign, transmit or authorize any transaction.
// A validated plan is not permission to send; a human or trusted policy owner must approve actual sending.
export function planHandoff(input, policy, now=Date.now()) {
  if (!input || typeof input !== 'object' || !policy || typeof policy !== 'object') return reject('invalid_input');
  if (input.network !== 'testnet') return reject('testnet_only');
  if (!kinds.has(input.kind)) return reject('unsupported_purpose');
  if (typeof input.requestId!=='string' || !id.test(input.requestId)) return reject('invalid_request_id');
  if (!addr(input.from) || !addr(input.to) || input.from.toLowerCase()===input.to.toLowerCase()) return reject('invalid_peer');
  if (!Array.isArray(policy.peers) || !policy.peers.some(p=>addr(p)&&p.toLowerCase()===input.to.toLowerCase())) return reject('unknown_recipient');
  if (!Number.isSafeInteger(input.expiresAt) || !Number.isSafeInteger(now) || input.expiresAt<=now || input.expiresAt-now>86_400_000) return reject('expired_or_invalid_ttl');
  if (!Array.isArray(policy.usedIds) || policy.usedIds.includes(input.requestId)) return reject('duplicate_or_invalid_history');
  if (input.classification!=='private_agent_context') return reject('not_private_agent_context');
  if (typeof input.message!=='string' || !input.message.trim()) return reject('empty_message');
  // Refuse obvious key material; this is not a comprehensive DLP filter.
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:seed phrase|private[_ ]key|mnemonic|password|api[_ ]key)\s*[:=]/i.test(input.message)) return reject('possible_secret');
  const bytes=Buffer.byteLength(input.message,'utf8');
  if (!Number.isSafeInteger(policy.maxBytes) || policy.maxBytes<1 || policy.maxBytes>1024 || bytes>policy.maxBytes) return reject('message_size_limit');
  const chunks=chunkCount(input.message);
  if (!Number.isSafeInteger(policy.maxChunks)||policy.maxChunks<1||chunks>policy.maxChunks) return reject('chunk_limit');
  // Do not return plaintext, plaintext hashes, keys, or credentials in the plan.
  return Object.freeze({status:'ready_for_review',network:'testnet',chainId:Number(TESTNET.chainId),contract:TESTNET.contract,requestId:input.requestId,kind:input.kind,from:input.from,to:input.to,expiresAt:input.expiresAt,messageBytes:bytes,estimatedChunks:chunks,requiresSendApproval:true});
}

const methods = new Set(['eth_chainId','eth_getCode','eth_getBalance']);
export async function readonlyRpc(method, params, fetchImpl=fetch) {
  if (!methods.has(method)) throw Error('Read-only method not allowed');
  const response=await fetchImpl(TESTNET.rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw Error('RPC HTTP '+response.status);
  const data=await response.json();
  if (data.error || !own(data,'result')) throw Error('RPC returned error or no result');
  return data.result;
}
export async function checkDeployment(call=readonlyRpc) {
  const chain=await call('eth_chainId',[]);
  if (typeof chain!=='string'||!hex.test(chain)||BigInt(chain)!==TESTNET.chainId) return reject('wrong_chain');
  const code=await call('eth_getCode',[TESTNET.contract,'latest']);
  if (typeof code!=='string'||!/^0x(?:[0-9a-f]{2})+$/i.test(code)||/^0x(?:00)+$/i.test(code)) return reject('contract_code_missing');
  return Object.freeze({status:'rpc_preflight_ok',chainId:Number(TESTNET.chainId),contract:TESTNET.contract,codeBytes:(code.length-2)/2,codeSha256:createHash('sha256').update(Buffer.from(code.slice(2),'hex')).digest('hex')});
}
