import {test} from 'node:test';
import assert from 'node:assert/strict';

// Minimal event surface for the real app handlers; no external documents or voices.
class Element {
  value='';
  textContent='';
  files=[];
  options=[];
  listeners=new Map();
  focusCount=0;
  addEventListener(event,handler){this.listeners.set(event,handler);}
  replaceChildren(){this.options=[];}
  add(option){this.options.push(option);}
  focus(){this.focusCount++;}
  dispatch(event){return this.listeners.get(event)?.({target:this});}
}
const elements=new Map();
const get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
globalThis.document={getElementById:get,addEventListener(){}};
globalThis.window={addEventListener(){}};
globalThis.Option=class {constructor(text,value){this.text=text;this.value=value;}};
await import('../src/app.js');
const input=get('text'),picker=get('file'),status=get('status');
function deferred(){
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  return {promise,resolve,reject};
}
function select(wait,name='document.txt'){
  picker.value=name;
  picker.files=[{name,size:32,arrayBuffer:()=>wait.promise}];
  return picker.dispatch('change');
}
function edit(text){input.value=text;input.dispatch('input');}
function clear(){get('clear').dispatch('click');}
const bytes=text=>new TextEncoder().encode(text).buffer;

test('manual editing preserves newer text, status and focus after a delayed import',async()=>{
  clear();
  const wait=deferred(),loading=select(wait);
  edit('Новая заметка');
  const message=status.textContent,focus=input.focusCount;
  wait.resolve(bytes('Текст из документа'));
  await loading;
  assert.equal(input.value,'Новая заметка');
  assert.equal(status.textContent,message);
  assert.equal(input.focusCount,focus);
  assert.equal(picker.value,'','the same file can be selected again');
});

test('manual editing suppresses a late import error',async()=>{
  clear();
  const wait=deferred(),loading=select(wait);
  edit('Продолжаю печатать');
  const message=status.textContent,focus=input.focusCount;
  wait.reject(new Error('Ошибка чтения'));
  await loading;
  assert.equal(input.value,'Продолжаю печатать');
  assert.equal(status.textContent,message);
  assert.equal(input.focusCount,focus);
});

test('reselecting the same file still loads text when no newer edit exists',async()=>{
  const wait=deferred(),loading=select(wait);
  const focus=input.focusCount;
  wait.resolve(bytes('Открытый документ'));
  await loading;
  assert.equal(input.value,'Открытый документ');
  assert.match(status.textContent,/Документ открыт/);
  assert.equal(input.focusCount,focus+1);
  assert.equal(picker.value,'');
});

test('a late sample PDF download error cannot replace manual edit status',async()=>{
  clear();
  const wait=deferred(),originalFetch=globalThis.fetch;
  globalThis.fetch=()=>wait.promise;
  try{
    const loading=get('sample-pdf').dispatch('click');
    edit('Текст вместо учебного PDF');
    const message=status.textContent,focus=input.focusCount;
    wait.reject(new Error('Учебный файл недоступен'));
    await loading;
    assert.equal(input.value,'Текст вместо учебного PDF');
    assert.equal(status.textContent,message);
    assert.equal(input.focusCount,focus);
  }finally{globalThis.fetch=originalFetch;}
});

test('a late sample PDF download does not start extraction after an edit',async()=>{
  clear();
  const wait=deferred(),originalFetch=globalThis.fetch;
  globalThis.fetch=()=>wait.promise;
  try{
    const loading=get('sample-pdf').dispatch('click');
    edit('Сохраняем введённый текст');
    const message=status.textContent,focus=input.focusCount;
    let readBody=false;
    wait.resolve({ok:true,blob:async()=>{readBody=true;return new Blob();}});
    await loading;
    assert.equal(readBody,false);
    assert.equal(input.value,'Сохраняем введённый текст');
    assert.equal(status.textContent,message);
    assert.equal(input.focusCount,focus);
  }finally{globalThis.fetch=originalFetch;}
});
