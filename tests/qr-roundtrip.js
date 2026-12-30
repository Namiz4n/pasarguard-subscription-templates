/* Round-trip verification for src/qr.js:
 * encode -> read format bits (mask) -> extract codewords in zigzag order
 * skipping function modules -> unmask -> deinterleave blocks ->
 * check Reed-Solomon syndrome is zero for every block -> decode payload.
 * Run: node tests/qr-roundtrip.js */
"use strict";
require("../src/qr.js");

const ECC_PER_BLOCK_M = [-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26];
const NUM_BLOCKS_M    = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9,10,10,11,13,14,16];
const ALIGN = [null, [],[6,18],[6,22],[6,26],[6,30],[6,34],
  [6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],
  [6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],
  [6,30,58,86],[6,34,62,90]];

function functionMap(ver, size) {
  const f = Array.from({length: size}, () => new Array(size).fill(false));
  const set = (x, y) => { if (0 <= x && x < size && 0 <= y && y < size) f[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i); set(i, 6); }
  const finder = (cx, cy) => { for (let dy=-4;dy<=4;dy++) for (let dx=-4;dx<=4;dx++) set(cx+dx, cy+dy); };
  finder(3,3); finder(size-4,3); finder(3,size-4);
  const al = ALIGN[ver];
  for (let a=0;a<al.length;a++) for (let b=0;b<al.length;b++) {
    if ((a===0&&b===0)||(a===0&&b===al.length-1)||(a===al.length-1&&b===0)) continue;
    for (let dy=-2;dy<=2;dy++) for (let dx=-2;dx<=2;dx++) set(al[b]+dx, al[a]+dy);
  }
  for (let i=0;i<=5;i++) set(8,i);
  set(8,7); set(8,8); set(7,8);
  for (let i=9;i<15;i++) set(14-i,8);
  for (let i=0;i<8;i++) set(size-1-i,8);
  for (let i=8;i<15;i++) set(8,size-15+i);
  set(8,size-8);
  if (ver>=7) for (let i=0;i<18;i++){ set(size-11+(i%3), Math.floor(i/3)); set(Math.floor(i/3), size-11+(i%3)); }
  return f;
}

function readFormat(modules, size) {
  let bits = 0;
  const pos = [];
  for (let i=0;i<=5;i++) pos.push([8,i]);
  pos.push([8,7],[8,8],[7,8]);
  for (let i=9;i<15;i++) pos.push([14-i,8]);
  pos.forEach(([x,y],i)=>{ if (modules[y][x]) bits |= (1<<i); });
  const unmasked = bits ^ 0x5412;
  const data = unmasked >>> 10;
  // verify BCH
  let rem = data;
  for (let i=0;i<10;i++) rem = (rem<<1) ^ ((rem>>>9)*0x537);
  if (((data<<10)|rem) !== unmasked) throw new Error("format BCH mismatch");
  return { ecIndicator: data>>>3, mask: data&7 };
}

function maskBit(mask,x,y){
  switch(mask){
    case 0: return (x+y)%2===0; case 1: return y%2===0; case 2: return x%3===0;
    case 3: return (x+y)%3===0; case 4: return (Math.floor(x/3)+Math.floor(y/2))%2===0;
    case 5: return (x*y)%2+(x*y)%3===0; case 6: return ((x*y)%2+(x*y)%3)%2===0;
    case 7: return ((x+y)%2+(x*y)%3)%2===0;
  }
}

function gfMul(x,y){ let z=0; for(let i=7;i>=0;i--){ z=(z<<1)^((z>>>7)*0x11d); if(((y>>>i)&1)!==0) z^=x; } return z; }
function gfPow(x,p){ let r=1; for(let i=0;i<p;i++) r=gfMul(r,x); return r; }
// Syndrome: evaluate block polynomial at alpha^0..alpha^(eccLen-1); all zero if valid.
function syndromeZero(block, eccLen){
  for(let s=0;s<eccLen;s++){
    const root = gfPow(2,s);
    let acc = 0;
    for(const b of block) acc = gfMul(acc, root) ^ b;
    if(acc!==0) return false;
  }
  return true;
}

function decode(qr){
  const {version:ver,size,modules}=qr;
  const fmt = readFormat(modules,size);
  if(fmt.ecIndicator!==0) throw new Error("expected EC level M indicator 0");
  const f = functionMap(ver,size);
  const bits=[];
  for(let right=size-1;right>=1;right-=2){
    if(right===6) right=5;
    for(let vert=0;vert<size;vert++) for(let j=0;j<2;j++){
      const x=right-j, upward=((right+1)&2)===0, y=upward?size-1-vert:vert;
      if(!f[y][x]) bits.push(modules[y][x] !== maskBit(fmt.mask,x,y) ? 1:0);
    }
  }
  const totalCW = Math.floor(bits.length/8);
  const codewords=[];
  for(let i=0;i<totalCW;i++){ let b=0; for(let j=0;j<8;j++) b=(b<<1)|bits[i*8+j]; codewords.push(b); }
  // deinterleave
  const numBlocks=NUM_BLOCKS_M[ver], eccLen=ECC_PER_BLOCK_M[ver];
  const numShort=numBlocks-(totalCW%numBlocks);
  const shortLen=Math.floor(totalCW/numBlocks);
  const blocks=Array.from({length:numBlocks},()=>[]);
  let idx=0;
  const dataLens=blocks.map((_,i)=> shortLen-eccLen+(i>=numShort?1:0));
  const maxData=Math.max(...dataLens);
  for(let j=0;j<maxData;j++) for(let i=0;i<numBlocks;i++)
    if(j<dataLens[i]) blocks[i].push(codewords[idx++]);
  for(let j=0;j<eccLen;j++) for(let i=0;i<numBlocks;i++) blocks[i].push(codewords[idx++]);
  if(idx!==totalCW) throw new Error("codeword count mismatch "+idx+" vs "+totalCW);
  blocks.forEach((b,i)=>{ if(!syndromeZero(b,eccLen)) throw new Error("RS syndrome non-zero, block "+i); });
  // payload
  const data=[]; blocks.forEach((b,i)=> data.push(...b.slice(0,dataLens[i])));
  let bitpos=0;
  const read=(n)=>{ let v=0; for(let i=0;i<n;i++){ v=(v<<1)|((data[bitpos>>>3]>>>(7-(bitpos&7)))&1); bitpos++; } return v; };
  const mode=read(4); if(mode!==4) throw new Error("mode "+mode);
  const len=read(ver<=9?8:16);
  const bytes=[]; for(let i=0;i<len;i++) bytes.push(read(8));
  return Buffer.from(bytes).toString("utf8");
}

const cases = [
  "HELLO WORLD",
  "https://panel.example.com/sub/abc123token",
  "vless://123e4567-e89b-12d3-a456-426614174000@de1.example.com:443?security=reality&sni=www.microsoft.com&fp=chrome&pbk=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG&sid=abcd&type=tcp#Germany%20Frankfurt",
  "اشتراک نمونه — تست یونیکد ✓",
  "x".repeat(400),
  "y".repeat(666),
];
let fail=0;
for(const text of cases){
  const qr = PGQR.encode(text);
  try{
    const back = decode(qr);
    const ok = back===text;
    console.log((ok?"PASS":"FAIL"), "len="+text.length, "version="+qr.version, JSON.stringify(text.slice(0,40)));
    if(!ok) fail++;
  }catch(e){ console.log("FAIL", text.slice(0,40), e.message); fail++; }
}
console.log(fail===0 ? "ALL QR ROUND-TRIP TESTS PASSED" : fail+" FAILURES");
process.exit(fail?1:0);
