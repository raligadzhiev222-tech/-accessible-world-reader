import {test} from 'node:test';
import assert from 'node:assert/strict';
import {splitSpeech,decodePlainText,normalizeText} from '../src/core.js';
test('empty input',()=>assert.deepEqual(splitSpeech(' \n '),[]));
test('Russian sentences and punctuation',()=>assert.deepEqual(splitSpeech('Добрый день! Как дела? Хорошо.'),['Добрый день!','Как дела?','Хорошо.']));
test('preserves words, bounds and unicode',()=>{const text='📖'.repeat(400)+' привет';const chunks=splitSpeech(text);assert.ok(chunks.every(s=>Array.from(s).length<=180));assert.equal(chunks.join('').replace(/\s/g,''),text.replace(/\s/g,''));});
test('long text',()=>{const t='Проверяем чтение. '.repeat(400);assert.equal(splitSpeech(t).length,400);});
test('normalize text',()=>assert.equal(normalizeText(' \u0000Привет\r\nмир '),'Привет\nмир'));
test('text decoding',()=>assert.equal(decodePlainText(new TextEncoder().encode('Русский текст')),'Русский текст'));
test('legacy Cyrillic',()=>assert.equal(decodePlainText(new Uint8Array([0xcf,0xf0,0xe8,0xe2,0xe5,0xf2])),'Привет'));
test('locally synthesized Russian and English backup voices',async()=>{
  const {createEspeak,encodeWav}=await import('@spelling-creator/spellophone');
  const espeak=await createEspeak({languages:['ru']});
  for(const [language,text] of [['ru','Добрый день!'],['en-us','Hello world!']]){
    await espeak.loadVoice(language);const r=espeak.synthesize(text);
    assert.ok(r.samples.length>1000);assert.ok(r.samples.some(x=>x!==0));
    const wav=encodeWav(r.samples,r.sampleRate);assert.ok(wav.byteLength>1000);
  }
});
