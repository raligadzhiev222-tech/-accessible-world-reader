import {splitSpeech,MAX_TEXT_CHARS} from './core.js';
import {extractFile} from './documents.js';

const $=id=>document.getElementById(id);
const input=$('text'),voice=$('voice'),engine=window.speechSynthesis;
let voices=[],fragments=[],position=0,mode='idle',current=null,epoch=0,fileEpoch=0;
const AudioCtor=window.AudioContext||window.webkitAudioContext;
let audioContext=null,audioNode=null,localEnginePromise=null,playingFallback=false;
function available(){return voices.length>0||!!AudioCtor;}
async function getLocalEngine(){if(!localEnginePromise)localEnginePromise=import('./vendor/spellophone/dist/browser.js').then(async m=>({module:m,engine:await m.createEspeak({dataUrl:new URL('./vendor/spellophone/espeak-ng-data/',import.meta.url),languages:['ru'],fallback:()=>import('./vendor/spellophone/dist/wasm2js.js')})})).catch(e=>{localEnginePromise=null;throw e;});return localEnginePromise;}
function ensureAudio(){if(!AudioCtor)return;audioContext??=new AudioCtor();return audioContext.resume();}
const say=s=>{$('status').textContent=s;};
function refreshButtons(){
  $('play').disabled=!input.value.trim()||!available()||mode==='speaking';
  $('pause').disabled=mode!=='speaking'&&mode!=='paused';
  $('pause').textContent=mode==='paused'?'Продолжить':'Пауза';
  $('stop').disabled=mode==='idle'&&position===0;
  $('prev').disabled=!available()||!fragments.length||position<=0;
  $('next').disabled=!available()||!fragments.length||position>=fragments.length-1;
}
function updateProgress(done=false){
  const percent=fragments.length?Math.round((done?fragments.length:position)/fragments.length*100):0;
  $('progress').value=percent;$('progress-value').textContent=percent+'%';
  $('reading-current').hidden=!fragments.length||mode==='idle';
  $('chunk').textContent=fragments[position]??'';
  refreshButtons();
}
function loadVoices(){
  const old=voice.value;
  voices=engine?engine.getVoices().filter(v=>v.localService===true):[];
  voice.replaceChildren();
  voices.forEach(v=>voice.add(new Option(v.name+' · '+v.lang,'system:'+v.voiceURI)));
  if(AudioCtor){voice.add(new Option('Русский · резервный локальный голос','fallback:ru'));voice.add(new Option('English · offline backup voice','fallback:en-us'));}
  if(!available()){voice.add(new Option('Нет доступных голосов',''));$('speech-info').textContent='Этот браузер не поддерживает локальное озвучивание. Откройте приложение в другом браузере.';}
  else {
    const ru=voices.find(v=>/^ru\b/i.test(v.lang));
    const selected=Array.from(voice.options).some(o=>o.value===old)?old:ru?'system:'+ru.voiceURI:AudioCtor?'fallback:ru':'system:'+voices[0].voiceURI;
    voice.value=selected;
    $('speech-info').textContent='Озвучивание происходит на устройстве. Резервный голос звучит более механически, зато не требует установки или отправки текста в облако.';
  }
  refreshButtons();
}
if(engine){engine.addEventListener('voiceschanged',loadVoices);loadVoices();setTimeout(loadVoices,500);}else loadVoices();
function cancelCurrent(){epoch++;mode='idle';current=null;if(engine)engine.cancel();if(audioNode){audioNode.onended=null;try{audioNode.stop();}catch{}audioNode.disconnect();audioNode=null;}playingFallback=false;}
function reset(textChanged=false){
  cancelCurrent();position=0;fragments=textChanged?splitSpeech(input.value):[];updateProgress();
}
function inputChanged(){if(input.value.length>MAX_TEXT_CHARS){input.value=input.value.slice(0,MAX_TEXT_CHARS);say('Текст ограничен миллионом символов.');}
 else say(input.value.trim()?'Текст готов. Нажмите «Читать».':'Добавьте текст.');
 $('counter').textContent=input.value.length.toLocaleString('ru-RU')+' символов';reset(true);
}
function advance(token){
  if(token!==epoch)return;
  if(position+1<fragments.length)speakAt(position+1);
  else{mode='idle';current=null;audioNode=null;position=0;updateProgress(true);say('Чтение завершено.');}
}
function fail(token){if(token!==epoch)return;cancelCurrent();updateProgress();say('Не удалось озвучить текст. Попробуйте выбрать другой голос.');}
async function speakAt(i){
  if(!available()||i<0||i>=fragments.length)return;
  cancelCurrent();position=i;mode='speaking';const token=epoch;
  updateProgress();say('Чтение: фрагмент '+(position+1)+' из '+fragments.length+'.');
  if(voice.value.startsWith('fallback:')){
    playingFallback=true;
    try{
      const language=voice.value.slice(9);
      if(!audioContext)throw new Error('Audio unavailable');
      const pack=await getLocalEngine();
      if(token!==epoch)return;
      await pack.engine.loadVoice(language);
      if(token!==epoch)return;
      const result=pack.engine.synthesize(fragments[position],{rate:Math.round(175*Number($('rate').value))});
      const pcm=pack.module.toFloat32(result.samples);
      const buffer=audioContext.createBuffer(1,pcm.length,result.sampleRate);buffer.copyToChannel(pcm,0);
      audioNode=audioContext.createBufferSource();audioNode.buffer=buffer;audioNode.connect(audioContext.destination);
      audioNode.onended=()=>advance(token);audioNode.start();
    }catch(e){fail(token);}
    return;
  }
  const utterance=new SpeechSynthesisUtterance(fragments[position]);current=utterance;
  utterance.voice=voices.find(v=>'system:'+v.voiceURI===voice.value)??voices[0];utterance.lang=utterance.voice.lang;utterance.rate=Number($('rate').value);
  utterance.onend=()=>advance(token);utterance.onerror=()=>fail(token);
  try{engine.speak(utterance);}catch{fail(token);}
}
function play(){
  if(!input.value.trim()||!available())return;
  if(mode==='paused'){pause();return;}
  if(mode==='speaking')return;
  if(!fragments.length)fragments=splitSpeech(input.value);
  if(voice.value.startsWith('fallback:'))ensureAudio()?.catch(()=>say('Не удалось включить звук. Нажмите «Читать» повторно.'));
  speakAt(position);
}
function pause(){
  if(mode==='speaking'){if(playingFallback)audioContext?.suspend().catch(()=>{});else engine?.pause();mode='paused';say('Пауза.');}
  else if(mode==='paused'){if(playingFallback)audioContext?.resume().catch(()=>{});else engine?.resume();mode='speaking';say('Чтение продолжено.');}
  updateProgress();
}
function stop(){cancelCurrent();position=0;updateProgress();say('Чтение остановлено.');}
function seek(delta){if(fragments.length&&available()){if(voice.value.startsWith('fallback:'))ensureAudio()?.catch(()=>{});speakAt(Math.max(0,Math.min(fragments.length-1,position+delta)));}}
// Only a real edit invalidates an import; programmatic import completion calls inputChanged directly.
input.addEventListener('input',()=>{fileEpoch++;inputChanged();});
$('play').addEventListener('click',play);$('pause').addEventListener('click',pause);$('stop').addEventListener('click',stop);
$('prev').addEventListener('click',()=>seek(-1));$('next').addEventListener('click',()=>seek(1));
$('sample').addEventListener('click',()=>{fileEpoch++;$('file').value='';input.value='Добро пожаловать в Доступный мир! Это бесплатный помощник для чтения вслух. Откройте любой поддерживаемый документ или вставьте текст письма. Выберите удобный голос, скорость и размер шрифта. Вы можете читать в своём темпе.';inputChanged();input.focus();});
$('sample-pdf').addEventListener('click',async()=>{const id=++fileEpoch;stop();$('file').value='';say('Открываю учебный PDF…');try{const res=await fetch('./sample.pdf');if(id!==fileEpoch)return;if(!res.ok)throw new Error('Не удалось открыть пример PDF.');const blob=await res.blob();if(id!==fileEpoch)return;const file=new File([blob],'sample.pdf',{type:'application/pdf'});const text=await extractFile(file,m=>{if(id===fileEpoch)say(m);});if(id!==fileEpoch)return;input.value=text;inputChanged();say('Учебный PDF открыт. Можно начинать чтение.');input.focus();}catch(e){if(id===fileEpoch)say(e instanceof Error?e.message:'PDF не открылся.');}});
$('clear').addEventListener('click',()=>{fileEpoch++;$('file').value='';input.value='';inputChanged();input.focus();});
$('file').addEventListener('change',async()=>{
 const file=$('file').files[0];if(!file)return;
 // Keep the File object, but reset the picker so the same file can be selected again.
 $('file').value='';const id=++fileEpoch;stop();
 say('Открываю документ: '+file.name);
 try{const text=await extractFile(file,m=>{if(fileEpoch===id)say(m);});if(id!==fileEpoch)return;input.value=text;inputChanged();say('Документ открыт: '+file.name+'. Можно начинать чтение.');input.focus();}
 catch(e){if(id===fileEpoch)say(e instanceof Error?e.message:'Не удалось открыть файл.');}
});
voice.addEventListener('change',()=>{if(mode!=='idle')stop();});
$('rate').addEventListener('input',()=>{$('rate-value').textContent=Number($('rate').value).toLocaleString('ru-RU',{minimumFractionDigits:1})+'×';});
$('size').addEventListener('input',()=>{document.documentElement.style.setProperty('--reader-size',$('size').value+'px');$('size-value').textContent=$('size').value;});
$('theme').addEventListener('change',()=>{document.documentElement.dataset.theme=$('theme').value;});
document.addEventListener('keydown',e=>{if(!e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;const k=e.key.toLowerCase();if(k==='p'||k==='з'){e.preventDefault();mode==='speaking'?pause():play();}else if(k==='s'||k==='ы'){e.preventDefault();stop();}});
window.addEventListener('pagehide',cancelCurrent);refreshButtons();
