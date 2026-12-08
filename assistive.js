'use strict';
// Assistive and disability-centered usability tools for TalentoSinBarreras (ES/EN).
const COMMUNICATION_CHANNELS=[
 '',
 'Solo comunicación escrita (chat y correo, sin llamadas telefónicas)',
 'Videollamada escuchando con respuestas por chat escrito',
 'Entrevista escrita asíncrona (preguntas y respuestas por texto)',
 'Comunicación con apoyo de texto a voz (CAA)',
 'Entrevista con intérprete de Lengua de Señas (LSEC) o subtítulos en vivo'
];

function getQuickReplies(role){
 if(isEn()){
  return role==='company'?[
   ['100% written','Hello. We can handle all coordination and the interview 100% in writing, with no phone calls.'],
   ['Captions & chat','Hello. The video call will have live captions enabled and written chat available at all times.'],
   ['Questions in advance','Hello. We can share the main interview questions in writing beforehand and agree on breaks.']
  ]:[
   ['Written interview','Hello. I prefer coordinating the process and doing the interview in writing, without phone calls.'],
   ['Chat on video call','Hello. I can join a video call listening and replying through written chat. Would that work?'],
   ['Captions or interpreter','Hello. For the interview I need live captions or a sign language interpreter.'],
   ['Confirm accommodations','Hello. I am sharing the reasonable accommodations I need to participate on equal terms. Happy to follow up in writing.']
  ];
 }
 return role==='company'?[
  ['Todo por escrito','Hola. Podemos realizar toda la coordinación y la entrevista 100 % por escrito, sin llamadas telefónicas.'],
  ['Subtítulos y chat','Hola. La videollamada contará con subtítulos en vivo activados y chat escrito disponible en todo momento.'],
  ['Preguntas anticipadas','Hola. Te compartimos por escrito las preguntas principales y podemos acordar pausas durante la entrevista.']
 ]:[
  ['Entrevista por escrito','Hola. Prefiero coordinar el proceso y realizar la entrevista por comunicación escrita, sin llamadas telefónicas.'],
  ['Chat en videollamada','Hola. Puedo participar en videollamada escuchando y respondiendo por chat escrito. ¿Es posible?'],
  ['Subtítulos o LSEC','Hola. Para la entrevista necesito subtítulos en vivo o intérprete de Lengua de Señas (LSEC).'],
  ['Confirmar ajustes','Hola. Comparto los ajustes razonables que necesito para participar en igualdad de condiciones. Quedo atento por escrito.']
 ];
}

function getGlossaryTerms(){
 if(isEn()){
  return [
   ['Reasonable accommodations','Adjustments or supports in the job or hiring process (such as written communication, captions, screen-reader tools, or an adjustable desk) to work on equal terms.'],
   ['Granular consent','You choose one by one which accommodations to share in each application. Items kept private are never sent to employers.'],
   ['Skills match','Shows how many skills on your profile match the job. It is only a guide: it never decides hiring and never uses medical data.'],
   ['Remote, hybrid, or on-site','Remote: work from home. Hybrid: some days on-site and some at home. On-site: every day at the workplace.'],
   ['Sign language & transcript','Video presentations can use sign language (LSEC/ASL). A transcript is the written text of a video or audio so anyone can follow it.'],
   ['Human review','You can ask a real person to review a question, accessibility barrier, or portal outcome.'],
   ['Appeal','A formal request asking a human reviewer to re-examine a recommendation, result, or barrier you encountered.']
  ];
 }
 return [
  ['Ajustes razonables','Cambios o apoyos en el puesto o proceso (como comunicación escrita, subtítulos, lector de pantalla o puesto ajustable) para trabajar en igualdad de condiciones.'],
  ['Consentimiento granular','Tú eliges uno por uno qué ajustes compartir en cada postulación. Los que marques como privados nunca se envían a las empresas.'],
  ['Afinidad por competencias','Indica cuántas habilidades de tu perfil coinciden con la vacante. Es solo una guía: nunca decide una contratación ni usa datos médicos.'],
  ['Modalidad remota, híbrida o presencial','Remoto: trabajas desde casa. Híbrido: algunos días en oficina y otros en casa. Presencial: todos los días en la oficina.'],
  ['LSEC y transcripción','LSEC es la Lengua de Señas Ecuatoriana. La transcripción es el texto escrito de un video o audio para que cualquier persona pueda entenderlo.'],
  ['Revisión humana','Puedes pedir que una persona real revise una duda, barrera de accesibilidad o resultado del portal.'],
  ['Apelación','Solicitud formal para que una persona revise de nuevo un resultado, recomendación o dificultad que encontraste en el portal.']
 ];
}

const STATUS_META={
 submitted:{icon:'●',es:'Registrada',en:'Submitted',cls:'status-submitted'},
 reviewing:{icon:'◔',es:'En revisión',en:'In review',cls:'status-reviewing'},
 accepted:{icon:'✓',es:'Aceptada',en:'Accepted',cls:'status-accepted'},
 rejected:{icon:'✕',es:'No seleccionada',en:'Not selected',cls:'status-rejected'},
 withdrawn:{icon:'↩',es:'Retirada',en:'Withdrawn',cls:'status-withdrawn'}
};

function statusBadgeHtml(status){
 const m=STATUS_META[status]||{icon:'●',es:status,en:status,cls:'status-submitted'};
 return `<span class="status-pill ${m.cls}"><span aria-hidden="true">${m.icon}</span> ${esc(isEn()?m.en:m.es)}</span>`;
}

function glossaryHtml(open=false){
 return `<details class="glossary-card" ${open?'open':''}><summary><span aria-hidden="true">?</span> ${esc(tr('Glosario en lenguaje claro','Plain-language glossary'))}</summary><dl class="glossary-list">${getGlossaryTerms().map(([term,def])=>`<div><dt>${esc(term)}</dt><dd>${esc(def)}</dd></div>`).join('')}</dl></details>`;
}

// 1. Speech synthesis (Read Aloud, Voice Selection & AAC Voice)
const AUDIO_PLAY_SVG='<svg class="audio-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';
const AUDIO_STOP_SVG='<svg class="audio-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const SpeechTool={
 rate:1,
 voiceURI:(()=>{try{return localStorage.getItem('tsb-speech-voice')||''}catch{return ''}})(),
 speaking:false,
 activeKey:'',
 listeners:new Set(),
 supported(){return typeof window!=='undefined'&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined'},
 getVoices(){
  if(!this.supported())return [];
  try{
   const list=window.speechSynthesis.getVoices()||[];
   const langPrefix=isEn()?'en':'es';
   return [...list].sort((a,b)=>{
    const aMatch=String(a.lang||'').toLowerCase().startsWith(langPrefix)?0:1;
    const bMatch=String(b.lang||'').toLowerCase().startsWith(langPrefix)?0:1;
    if(aMatch!==bMatch)return aMatch-bMatch;
    return String(a.name||'').localeCompare(String(b.name||''));
   });
  }catch{return []}
 },
 selectedVoice(){
  if(!this.voiceURI)return null;
  return this.getVoices().find(v=>v.voiceURI===this.voiceURI||v.name===this.voiceURI)||null;
 },
 setVoice(uri){
  this.voiceURI=String(uri||'');
  try{if(this.voiceURI)localStorage.setItem('tsb-speech-voice',this.voiceURI);else localStorage.removeItem('tsb-speech-voice')}catch{}
  document.querySelectorAll('.speech-voice-select').forEach(s=>{s.value=this.voiceURI});
 },
 voiceOptionsHtml(){
  const voices=this.getVoices();
  const langPrefix=isEn()?'en':'es';
  const primary=voices.filter(v=>String(v.lang||'').toLowerCase().startsWith(langPrefix));
  const other=voices.filter(v=>!String(v.lang||'').toLowerCase().startsWith(langPrefix));
  const opt=v=>`<option value="${esc(v.voiceURI||v.name)}" ${(this.voiceURI===v.voiceURI||this.voiceURI===v.name)?'selected':''}>${esc(v.name)}${v.lang?` (${esc(v.lang)})`:''}</option>`;
  return `<option value="">${esc(tr('Voz predeterminada','Default voice'))}</option>`
   +(primary.length?`<optgroup label="${esc(tr('Español','English'))}">${primary.map(opt).join('')}</optgroup>`:'')
   +(other.length?`<optgroup label="${esc(tr('Otras voces disponibles','Other available voices'))}">${other.map(opt).join('')}</optgroup>`:'');
 },
 syncVoiceSelects(){
  const sels=document.querySelectorAll('.speech-voice-select');
  if(!sels.length||typeof esc!=='function')return;
  const html=this.voiceOptionsHtml();
  sels.forEach(sel=>{sel.innerHTML=html;sel.value=this.voiceURI});
 },
 notify(){this.listeners.forEach(fn=>{try{fn(this.activeKey,this.speaking)}catch{}})},
 stop(){
  if(this.supported()){try{window.speechSynthesis.cancel()}catch{}}
  this.speaking=false;this.activeKey='';this.notify();
 },
 speak(text,onDone,key=''){
  const clean=String(text||'').replace(/\s+/g,' ').trim();
  if(!clean){say(tr('No hay texto para leer en voz alta.','There is no text to read aloud.'));return}
  if(!this.supported()){say(tr('Tu navegador no dispone de síntesis de voz integrada.','Your browser does not support built-in speech synthesis.'));return}
  this.stop();
  try{
   const u=new SpeechSynthesisUtterance(clean);
   const voice=this.selectedVoice();
   if(voice){u.voice=voice;u.lang=voice.lang||speechLang()}else u.lang=speechLang();
   u.rate=this.rate;
   this.speaking=true;this.activeKey=key;this.notify();
   const finish=()=>{if(this.activeKey===key){this.speaking=false;this.activeKey='';this.notify()}onDone?.()};
   u.onend=finish;u.onerror=finish;
   window.speechSynthesis.speak(u);
  }catch{
   this.speaking=false;this.activeKey='';this.notify();
   say(tr('No se pudo iniciar la lectura en voz alta.','Could not start read aloud.'));
  }
 }
};
if(typeof window!=='undefined'&&'speechSynthesis' in window){
 try{window.speechSynthesis.addEventListener?.('voiceschanged',()=>SpeechTool.syncVoiceSelects())}catch{}
}

// 2. Voice dictation (Web Speech Recognition with live interim preview & robust error handling)
const DictationTool={
 activeRec:null,
 activeBtn:null,
 activeInput:null,
 manualStop:false,
 getCtor(){return typeof window!=='undefined'&&(window.SpeechRecognition||window.webkitSpeechRecognition)||null},
 resetButton(btn){
  if(!btn)return;
  btn.setAttribute('aria-pressed','false');
  const lbl=btn.querySelector('.dictate-label');
  if(lbl)lbl.textContent=tr('Dictar','Dictate');
 },
 stop(announce=false){
  this.manualStop=true;
  const rec=this.activeRec,btn=this.activeBtn;
  this.activeRec=null;this.activeBtn=null;this.activeInput=null;
  this.resetButton(btn);
  if(rec){try{rec.stop()}catch{}}
  if(announce)say(tr('Dictado detenido.','Dictation stopped.'));
 },
 toggle(input,btn){
  if(this.activeBtn===btn){this.stop(true);return}
  this.stop(false);
  const Ctor=this.getCtor();
  if(!Ctor){
   say(tr('Tu navegador no incluye dictado web. En Windows puedes pulsar Win + H para dictar en cualquier campo.','Your browser does not include web dictation. On Windows press Win + H (or macOS Dictation) to dictate into any field.'));
   return;
  }
  try{
   const rec=new Ctor();
   rec.lang=speechLang();
   rec.continuous=true;
   rec.interimResults=true;
   rec.maxAlternatives=1;
   this.activeRec=rec;this.activeBtn=btn;this.activeInput=input;this.manualStop=false;
   const baseText=input.value;
   const joinText=(a,b)=>a&&b?(a.replace(/\s+$/,'')+' '+b.trim()):(a||b.trim());
   let committed='';
   btn.setAttribute('aria-pressed','true');
   btn.querySelector('.dictate-label').textContent=tr('Detener','Stop');
   rec.onstart=()=>{
    say(tr('Escuchando… Habla cerca del micrófono y pulsa «Detener» cuando termines.','Listening… Speak near your microphone and click "Stop" when done.'));
   };
   rec.onresult=e=>{
    let finals='',interim='';
    for(let i=0;i<e.results.length;i++){
     const txt=(e.results[i][0]?.transcript||'').trim();
     if(!txt)continue;
     if(e.results[i].isFinal)finals+=(finals?' ':'')+txt;
     else interim+=(interim?' ':'')+txt;
    }
    committed=finals;
    const combined=[committed,interim].filter(Boolean).join(' ');
    input.value=joinText(baseText,combined);
    input.dispatchEvent(new Event('input',{bubbles:true}));
   };
   rec.onerror=e=>{
    const code=e?.error||'unknown';
    const messages={
     'not-allowed':tr('Permiso de micrófono denegado. Habilita el micrófono en la barra de direcciones del navegador.','Microphone permission denied. Enable microphone access in your browser address bar.'),
     'service-not-allowed':tr('Este navegador bloquea el servicio de dictado web. Prueba en Chrome/Edge o usa Win + H en Windows.','This browser blocks the web speech service. Try Chrome/Edge or press Win + H on Windows.'),
     'audio-capture':tr('No se detectó ningún micrófono disponible en tu dispositivo.','No available microphone was detected on your device.'),
     'no-speech':tr('No se detectó voz. Habla más cerca del micrófono e inténtalo de nuevo.','No speech was detected. Speak closer to your microphone and try again.'),
     'network':tr('El dictado web requiere conexión al servicio de voz de Chrome/Edge. Como alternativa, pulsa Win + H en Windows.','Web dictation requires access to the Chrome/Edge speech service. Alternatively, press Win + H on Windows.'),
     'aborted':tr('Dictado detenido.','Dictation stopped.')
    };
    this.stop(false);
    say(messages[code]||tr('No se pudo completar el dictado por voz ('+code+'). Puedes usar Win + H en Windows.','Voice dictation could not complete ('+code+'). You can use Win + H on Windows.'));
   };
   rec.onend=()=>{
    if(this.activeRec===rec){
     const hadText=Boolean(committed);
     this.activeRec=null;this.activeBtn=null;this.activeInput=null;
     this.resetButton(btn);
     if(!this.manualStop&&hadText)say(tr('Dictado finalizado y añadido al campo.','Dictation finished and added to the field.'));
    }
   };
   rec.start();
  }catch{
   this.stop(false);
   say(tr('No se pudo iniciar el micrófono. Verifica los permisos del navegador o usa Win + H en Windows.','Could not start microphone. Check browser permissions or use Win + H on Windows.'));
  }
 },
 attach(root=document){
  root.querySelectorAll('[data-dictate="true"]:not([data-dictate-bound])').forEach(input=>{
   input.dataset.dictateBound='true';
   const btn=document.createElement('button');
   btn.type='button';btn.className='secondary dictate-btn';btn.setAttribute('aria-pressed','false');
   const fieldName=input.closest('label')?.childNodes[0]?.textContent?.trim().replace(/\s*\*$/,'')||tr('este campo','this field');
   btn.setAttribute('aria-label',tr('Dictar por voz en ','Voice dictate into ')+fieldName);
   btn.innerHTML=`<span class="dictate-label">${esc(tr('Dictar','Dictate'))}</span>`;
   btn.addEventListener('mousedown',e=>e.preventDefault());
   btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();this.toggle(input,btn)});
   input.after(btn);
  });
 }
};

// 3. AAC Text-to-Speech Communicator Dialog
function defaultAacPhrases(){
 return isEn()?[
  'Hello, I communicate using text-to-speech or written chat.',
  'One moment please, I am typing my response.',
  'Could you share that question in writing in the chat?',
  'Thank you. I have the skills and experience for this role.'
 ]:[
  'Hola, me comunico mediante texto a voz o chat escrito.',
  'Un momento por favor, estoy escribiendo mi respuesta.',
  '¿Puede compartir esa pregunta por escrito en el chat?',
  'Gracias. Cuento con la experiencia y habilidades para este puesto.'
 ];
}
let aacTrigger=null,aacTargetInput=null;
function loadAacPhrases(){
 try{
  const saved=JSON.parse(localStorage.getItem('tsb-aac-phrases:'+currentLang)||'null');
  if(Array.isArray(saved)&&saved.length&&saved.every(s=>typeof s==='string'))return saved.slice(0,12);
 }catch{}
 return defaultAacPhrases();
}
function saveAacPhrases(list){try{localStorage.setItem('tsb-aac-phrases:'+currentLang,JSON.stringify(list.slice(0,12)))}catch{}}
function renderAacPhrases(){
 const box=$('#aac-phrases');if(!box)return;
 const list=loadAacPhrases();
 box.innerHTML=list.map((p,i)=>`<div class="aac-phrase-row"><button type="button" class="secondary aac-use" data-aac-use="${i}">${esc(p)}</button><button type="button" class="secondary aac-speak-item" data-aac-speak="${i}" aria-label="${esc(tr('Leer en voz alta: ','Speak aloud: ')+p)}">${esc(tr('Leer','Speak'))}</button>${list.length>1?`<button type="button" class="secondary aac-remove-item" data-aac-remove="${i}" aria-label="${esc(tr('Quitar frase: ','Remove phrase: ')+p)}"><span aria-hidden="true">✕</span></button>`:''}</div>`).join('');
 box.querySelectorAll('[data-aac-use]').forEach(b=>b.onclick=()=>{const t=$('#aac-input');if(t){t.value=list[Number(b.dataset.aacUse)];t.focus()}});
 box.querySelectorAll('[data-aac-speak]').forEach(b=>b.onclick=()=>SpeechTool.speak(list[Number(b.dataset.aacSpeak)]));
 box.querySelectorAll('[data-aac-remove]').forEach(b=>b.onclick=()=>{
  const next=list.filter((_,idx)=>idx!==Number(b.dataset.aacRemove));
  saveAacPhrases(next.length?next:defaultAacPhrases());
  renderAacPhrases();
  say(tr('Frase quitada de tus frases frecuentes.','Phrase removed from frequent phrases.'));
 });
}
function openAacDialog(targetInput=null){
 const dialog=$('#aac-dialog');if(!dialog)return;
 aacTrigger=document.activeElement;aacTargetInput=targetInput;
 const insertBtn=$('#aac-insert');
 if(insertBtn)insertBtn.hidden=!targetInput;
 renderAacPhrases();
 dialog.showModal();$('#aac-title').focus();
}

// 4. Keyboard & Accessibility Help Dialog
let a11yHelpTrigger=null;
function openA11yHelp(){
 const dialog=$('#a11y-help-dialog');if(!dialog)return;
 a11yHelpTrigger=document.activeElement;
 const body=$('#a11y-help-body');
 if(body){
  body.innerHTML=isEn()?`<p>This platform is designed to work with keyboard navigation, screen readers, visual scaling, written communication, and voice support.</p>
  <h3>Keyboard navigation</h3>
  <ul>
   <li><strong>Tab / Shift+Tab:</strong> move forward or backward through links, buttons, and fields.</li>
   <li><strong>Enter or Space:</strong> activate buttons, checkboxes, and open job details.</li>
   <li><strong>Escape:</strong> close the accessibility widget or any dialog and return focus to the previous control.</li>
   <li><strong>Skip links:</strong> at the start of every page you can jump directly to main content or accessibility preferences.</li>
  </ul>
  <h3>Built-in tools by need</h3>
  <ul>
   <li><strong>Read aloud:</strong> listen to jobs, conversations, or the current screen at adjustable speed.</li>
   <li><strong>Themes & easy read:</strong> enable light or dark high contrast (photophobia), warm background, colorblind-safe palette, reading guide, and distraction-free mode.</li>
   <li><strong>Written communication & AAC:</strong> set your preferred interview channel, use quick replies in Messages, or open the Text-to-Speech Communicator.</li>
   <li><strong>Voice dictation & large targets:</strong> dictate into supported fields or enlarge buttons and checkboxes for easier motor precision.</li>
  </ul>
  ${glossaryHtml(true)}`:`<p>Esta plataforma está diseñada para usarse con teclado, lector de pantalla, ampliación visual, comunicación escrita o apoyo de voz.</p>
  <h3>Navegación por teclado</h3>
  <ul>
   <li><strong>Tab / Mayús+Tab:</strong> avanzar o retroceder entre enlaces, botones y campos.</li>
   <li><strong>Enter o Espacio:</strong> activar botones, casillas y abrir detalles de vacantes.</li>
   <li><strong>Escape:</strong> cerrar el widget de accesibilidad o cualquier diálogo y devolver el foco al control anterior.</li>
   <li><strong>Enlaces de salto:</strong> al inicio de cada página puedes saltar directo al contenido principal o a las preferencias de accesibilidad.</li>
  </ul>
  <h3>Herramientas integradas por necesidad</h3>
  <ul>
   <li><strong>Lectura en voz alta:</strong> escucha vacantes, conversaciones o la pantalla actual con velocidad ajustable.</li>
   <li><strong>Temas y lectura fácil:</strong> activa alto contraste claro u oscuro (fotofobia), fondo cálido, paleta para daltonismo, guía de lectura horizontal y modo sin distracciones.</li>
   <li><strong>Comunicación escrita y CAA:</strong> define tu canal de entrevista preferido, usa respuestas rápidas en Mensajes o abre el Comunicador Texto a Voz.</li>
   <li><strong>Dictado por voz y objetivos grandes:</strong> dicta en campos compatibles o amplía el tamaño de botones y casillas para facilitar la precisión motriz.</li>
  </ul>
  ${glossaryHtml(true)}`;
 }
 dialog.showModal();$('#a11y-help-title').focus();
}

// 5. Horizontal Reading Guide (supports main document and preview iframes)
function initReadingGuide(doc=document){
 if(!doc||!doc.documentElement||doc.documentElement.dataset.readingGuideBound==='true')return;
 const bar=doc.getElementById('reading-guide-bar');if(!bar)return;
 doc.documentElement.dataset.readingGuideBound='true';
 const win=doc.defaultView||window;
 const move=y=>{if(!doc.body.classList.contains('reading-guide'))return;bar.style.top=Math.max(0,Math.min(win.innerHeight-56,y-28))+'px'};
 doc.addEventListener('pointermove',e=>move(e.clientY),{passive:true});
 doc.addEventListener('focusin',e=>{if(!doc.body.classList.contains('reading-guide'))return;const r=e.target.getBoundingClientRect?.();if(r&&r.height)move(r.top+r.height/2)});
}

// 6. Local Accessible Media Presentation (IndexedDB: LSEC video + WebVTT + mandatory transcript)
let localMediaURLs=[],localMediaVersion=0;
function releaseLocalMediaURLs(){localMediaVersion++;localMediaURLs.forEach(u=>URL.revokeObjectURL(u));localMediaURLs=[]}
function openLocalMediaDB(action,key,value){
 return new Promise((resolve,reject)=>{
  if(!window.indexedDB)return reject(Error('No IndexedDB'));
  const req=indexedDB.open('tsb-platform-media',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('files');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result;
   const tx=db.transaction('files',action==='get'?'readonly':'readwrite');
   const store=tx.objectStore('files');
   const op=action==='get'?store.get(key):action==='delete'?store.delete(key):store.put(value,key);
   let out;op.onsuccess=()=>out=op.result;
   tx.oncomplete=()=>{db.close();resolve(out)};
   tx.onerror=()=>{db.close();reject(tx.error)};
  };
 });
}
async function renderLocalMediaPreview(userId){
 const preview=$('#local-media-preview');if(!preview)return;
 const ver=localMediaVersion;
 try{
  const data=await openLocalMediaDB('get','presentation:'+userId);
  if(ver!==localMediaVersion||!$('#local-media-preview'))return;
  if(!data){preview.innerHTML='';return}
  releaseLocalMediaURLs();
  const u=URL.createObjectURL(data.file);localMediaURLs.push(u);
  const isVideo=data.file.type.startsWith('video/');
  let track='';
  if(data.captions){const t=URL.createObjectURL(new Blob([data.captions],{type:'text/vtt'}));localMediaURLs.push(t);track=`<track kind="captions" srclang="${currentLang}" label="${esc(tr('Español','English'))}" src="${t}" default>`}
  preview.innerHTML=`<h3>${esc(tr('Presentación local guardada','Saved local presentation'))}</h3><p class="help">${esc(data.file.name)}</p><${isVideo?'video':'audio'} controls preload="metadata" src="${u}">${track}</${isVideo?'video':'audio'}><details open><summary>${esc(tr('Transcripción accesible','Accessible transcript'))}</summary><p style="white-space:pre-wrap">${esc(data.transcript)}</p></details>`;
  const tEl=$('#local-media-transcript');if(tEl&&!tEl.value)tEl.value=data.transcript;
 }catch{if($('#local-media-preview'))$('#local-media-preview').innerHTML=`<p class="help">${esc(tr('El almacenamiento multimedia local no está disponible en este navegador.','Local media storage is not available in this browser.'))}</p>`}
}
function bindLocalMediaSection(userId){
 const form=$('#local-media-form');if(!form)return;
 renderLocalMediaPreview(userId);
 form.onsubmit=async e=>{
  e.preventDefault();
  const file=$('#local-media-file').files[0],cap=$('#local-media-captions').files[0],transcript=$('#local-media-transcript').value.trim();
  if(!file)return say(tr('Selecciona un archivo de video o audio.','Select a video or audio file.'));
  if(!transcript)return say(tr('Añade una transcripción escrita con contenido.','Add a written transcript.'));
  if(!/^(audio|video)\//.test(file.type))return say(tr('Selecciona un archivo de audio o video compatible.','Select a compatible audio or video file.'));
  if(file.size>30*1024*1024)return say(tr('El archivo supera el límite de 30 MB.','File exceeds the 30 MB limit.'));
  if(file.type.startsWith('video/')&&!cap)return say(tr('Adjunta subtítulos en formato .vtt para el video.','Attach .vtt captions for video files.'));
  if(cap&&(cap.size>1024*1024||!(await cap.text()).trimStart().startsWith('WEBVTT')))return say(tr('Los subtítulos deben ser WebVTT válidos y menores de 1 MB.','Captions must be valid WebVTT under 1 MB.'));
  try{
   await openLocalMediaDB('put','presentation:'+userId,{file,captions:cap,transcript});
   await renderLocalMediaPreview(userId);
   say(tr('Presentación accesible guardada en este dispositivo.','Accessible presentation saved on this device.'));
  }catch{say(tr('No se pudo guardar el archivo multimedia en este navegador.','Could not save the media file in this browser.'))}
 };
 $('#remove-local-media')?.addEventListener('click',async()=>{
  try{
   await openLocalMediaDB('delete','presentation:'+userId);
   releaseLocalMediaURLs();
   if($('#local-media-preview'))$('#local-media-preview').innerHTML='';
   if($('#local-media-transcript'))$('#local-media-transcript').value='';
   say(tr('Presentación multimedia eliminada de este dispositivo.','Local media presentation removed from this device.'));
  }catch{say(tr('No se pudo eliminar la presentación multimedia.','Could not remove the local media presentation.'))}
 });
}

// 7. Visual Unread Message Tracking (for deaf/hard-of-hearing visual alerts)
const MessageAlerts={
 key(userId){return 'tsb-seen-msg:'+userId},
 read(userId){try{return JSON.parse(localStorage.getItem(this.key(userId))||'{}')||{}}catch{return {}}},
 markSeen(userId,appId,list){
  if(!userId||!appId)return;
  const seen=this.read(userId);
  const latest=list.filter(m=>m.applicationId===appId).reduce((max,m)=>m.createdAt>max?m.createdAt:max,'');
  seen[appId]=latest||new Date().toISOString();
  try{localStorage.setItem(this.key(userId),JSON.stringify(seen))}catch{}
 },
 unreadCount(userId,list,appId=null){
  if(!userId||!Array.isArray(list))return 0;
  const seen=this.read(userId);
  return list.filter(m=>m.toId===userId&&(!appId||m.applicationId===appId)&&(!seen[m.applicationId]||m.createdAt>seen[m.applicationId])).length;
 }
};

// Bind static assistive dialogs once DOM is ready
document.addEventListener('DOMContentLoaded',()=>{
 initReadingGuide();
 $('#close-aac')?.addEventListener('click',()=>{SpeechTool.stop();$('#aac-dialog')?.close()});
 $('#aac-dialog')?.addEventListener('close',()=>{SpeechTool.stop();if(aacTrigger&&aacTrigger.isConnected)aacTrigger.focus();aacTrigger=null;aacTargetInput=null});
 $('#aac-speak')?.addEventListener('click',()=>SpeechTool.speak($('#aac-input')?.value||''));
 $('#aac-stop')?.addEventListener('click',()=>{SpeechTool.stop();say(tr('Lectura detenida.','Speech stopped.'))});
 $('#aac-copy')?.addEventListener('click',async()=>{
  const text=($('#aac-input')?.value||'').trim();if(!text)return say(tr('Escribe una frase primero.','Type a phrase first.'));
  try{await navigator.clipboard.writeText(text);say(tr('Frase copiada al portapapeles.','Phrase copied to clipboard.'))}catch{say(tr('No se pudo copiar automáticamente; selecciona el texto y cópialo.','Could not copy automatically; select the text and copy it.'))}
 });
 $('#aac-save-phrase')?.addEventListener('click',()=>{
  const text=($('#aac-input')?.value||'').trim();if(!text)return say(tr('Escribe una frase para guardarla.','Type a phrase to save it.'));
  const list=loadAacPhrases();if(!list.includes(text))list.unshift(text);
  saveAacPhrases(list);renderAacPhrases();say(tr('Frase guardada en tus frases frecuentes.','Phrase saved to frequent phrases.'));
 });
 $('#aac-insert')?.addEventListener('click',()=>{
  const text=($('#aac-input')?.value||'').trim();if(!text||!aacTargetInput)return;
  const sep=aacTargetInput.value&&!/\s$/.test(aacTargetInput.value)?'\n':'';
  aacTargetInput.value=aacTargetInput.value+sep+text;
  aacTargetInput.dispatchEvent(new Event('input',{bubbles:true}));
  $('#aac-dialog')?.close();aacTargetInput.focus();say(tr('Frase insertada en tu mensaje.','Phrase inserted into your message.'));
 });
 $('#close-a11y-help')?.addEventListener('click',()=>$('#a11y-help-dialog')?.close());
 $('#a11y-help-dialog')?.addEventListener('close',()=>{if(a11yHelpTrigger&&a11yHelpTrigger.isConnected)a11yHelpTrigger.focus();a11yHelpTrigger=null});
});
