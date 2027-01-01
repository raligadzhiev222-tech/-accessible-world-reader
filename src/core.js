// Splits long text into speech-sized fragments without corrupting Unicode.
export function splitSpeech(text, limit=180) {
  limit=Math.max(16,Math.floor(limit));
  const result=[];
  const normalized=String(text ?? '').replace(/\r\n?/g,'\n').trim();
  if(!normalized) return result;
  const sentences=normalized.match(/[^.!?…\n]+(?:[.!?…]+|(?=\n|$))|[.!?…]+|\n+/gu)??[normalized];
  let pending='';
  const flush=()=>{if(pending.trim())result.push(pending.trim());pending='';};
  for(const sentence of sentences) {
    const words=sentence.trim().match(/\S+/gu)??[];
    for(const word of words){
      const combined=pending?pending+' '+word:word;
      if(Array.from(combined).length<=limit){pending=combined;continue;}
      flush();
      const chars=Array.from(word);
      while(chars.length>limit){result.push(chars.splice(0,limit).join(''));}
      pending=chars.join('');
    }
    if(/[.!?…]$/u.test(sentence.trim())||sentence.includes('\n'))flush();
  }
  flush();return result;
}
export function normalizeText(text){return String(text??'').replace(/\u0000/g,'').replace(/\r\n?/g,'\n').replace(/\n{4,}/g,'\n\n\n').trim();}
export function decodePlainText(bytes) {
  if(bytes[0]===0xff&&bytes[1]===0xfe)return new TextDecoder('utf-16le').decode(bytes);
  if(bytes[0]===0xfe&&bytes[1]===0xff)return new TextDecoder('utf-16be').decode(bytes);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return new TextDecoder('windows-1251').decode(bytes);}
}
export const MAX_FILE_BYTES=20*1024*1024;
export const MAX_TEXT_CHARS=1_000_000;
