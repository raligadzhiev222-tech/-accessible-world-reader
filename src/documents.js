import {normalizeText,decodePlainText,MAX_FILE_BYTES,MAX_TEXT_CHARS} from './core.js';

function ensureText(text) {
  const clean=normalizeText(text);
  if(!clean)throw new Error('В документе не найден читаемый текст. Возможно, это скан или пустой файл.');
  if(clean.length>MAX_TEXT_CHARS)throw new Error('Документ слишком длинный. Разделите его на части до миллиона символов.');
  return clean;
}
export async function extractFile(file,onProgress=()=>{}) {
  if(!file || file.size>MAX_FILE_BYTES)throw new Error('Выберите файл размером до 20 МБ.');
  const ext=file.name.toLowerCase().split('.').pop();
  const data=new Uint8Array(await file.arrayBuffer());
  if(ext==='txt'||ext==='md') return ensureText(decodePlainText(data));
  if(ext==='docx'){
    const {unzipSync}=await import('./vendor/fflate.mjs');
    let documentSizeError=false;
    const entries=unzipSync(data,{filter:f=>{
      if(f.name!=='word/document.xml')return false;
      if(f.originalSize>12*1024*1024){documentSizeError=true;return false;}
      return true;
    }});
    if(documentSizeError)throw new Error('Текст Word слишком большой для безопасного открытия.');
    const xml=entries['word/document.xml'];if(!xml)throw new Error('Не удалось найти текст Word. Проверьте формат DOCX.');
    const xmlText=new TextDecoder().decode(xml);
    if(/<!DOCTYPE|<!ENTITY/i.test(xmlText))throw new Error('Небезопасный XML в документе Word.');
    const dom=new DOMParser().parseFromString(xmlText,'application/xml');
    if(dom.querySelector('parsererror'))throw new Error('Документ Word повреждён.');
    const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const paragraphs=Array.from(dom.getElementsByTagNameNS(ns,'p'));
    return ensureText(paragraphs.map(p=>Array.from(p.getElementsByTagNameNS(ns,'t')).map(n=>n.textContent).join('')).join('\n'));
  }
  if(ext==='pdf'){
    const pdfjs=await import('./vendor/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.mjs',import.meta.url).href;
    const root=new URL('./vendor/',import.meta.url);
    const task=pdfjs.getDocument({data,isEvalSupported:false,cMapUrl:new URL('cmaps/',root).href,cMapPacked:true,standardFontDataUrl:new URL('standard_fonts/',root).href,wasmUrl:new URL('wasm/',root).href,enableXfa:false});
    let pdf;
    try{
      pdf=await task.promise;
      if(pdf.numPages>500)throw new Error('PDF содержит более 500 страниц. Разделите файл на части.');
      const pages=[];let total=0;
      for(let n=1;n<=pdf.numPages;n++){
        onProgress('Читаю страницу '+n+' из '+pdf.numPages);
        const page=await pdf.getPage(n);const content=await page.getTextContent();
        const text=content.items.map(item=>typeof item.str==='string'?item.str+(item.hasEOL?'\n':' '):'').join('').trim();
        total+=text.length;if(total>MAX_TEXT_CHARS)throw new Error('PDF содержит слишком много текста. Разделите файл.');
        if(text)pages.push(text);
        page.cleanup();
      }
      return ensureText(pages.join('\n\n'));
    }catch(e){if(e?.name==='PasswordException')throw new Error('PDF защищён паролем. Откройте незашифрованную копию.');throw e;}
    finally{await task.destroy().catch(()=>{});}
  }
  throw new Error('Поддерживаются TXT, MD, DOCX и PDF.');
}
