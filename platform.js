'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let me=null,view='jobs',jobs=[],applications=[],messages=[],saved=[],demoAccounts=[],selectedConversation='',conditionFilter='Todas las vacantes';
const ADJUSTMENT_GROUPS=[
 ['Comunicación',[
  ['Comunicación escrita','Recibir instrucciones y coordinación 100 % en texto, sin llamadas telefónicas obligatorias.'],
  ['Entrevista escrita o con apoyo de voz','Participar en entrevistas por chat escrito, preguntas asíncronas o comunicador texto a voz (CAA).']
 ]],
 ['Auditivo y lengua de señas',[
  ['Subtítulos o intérprete de lengua de señas','Reuniones y entrevistas con subtítulos en vivo o intérprete de Lengua de Señas (LSEC).'],
  ['Inducción accesible','Formación paso a paso con videos subtitulados, transcripción y guías claras por escrito.']
 ]],
 ['Visual y lectura',[
  ['Documentos accesibles','Software, documentos y herramientas compatibles con lectores de pantalla y teclado.'],
  ['Pruebas técnicas accesibles','Evaluaciones sin CAPTCHA visual, con formato accesible y tiempo adecuado.']
 ]],
 ['Físico y entorno',[
  ['Acceso sin escalones','Ruta de entrada, rampa, circulación y espacios sin escalones o con ascensor.'],
  ['Baño adaptado','Servicios higiénicos accesibles y adaptados en las instalaciones.'],
  ['Puesto ajustable','Adaptar altura, distribución o equipamiento ergonómico del puesto de trabajo.']
 ]],
 ['Tiempo y concentración',[
  ['Horarios flexibles','Acordar horarios de inicio, pausas regulares o distribución flexible de la jornada.']
 ]]
];
const ADJUSTMENT_CATALOG=ADJUSTMENT_GROUPS.flatMap(([,items])=>items);
const CONDITION_FILTERS=['Todas las vacantes','Horarios flexibles','Comunicación escrita','Documentos accesibles','Inducción accesible','Acceso sin escalones'];
const normText=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const VALID_VIEWS=new Set(['home','login','register','how','dashboard','publish','jobs','profile','adjustments','applications','messages','reviews','company','preferences']);
function getTitle(v){
 return ({
  home:tr('Inicio','Home'),
  login:tr('Iniciar sesión','Sign in'),
  register:tr('Crear cuenta','Create account'),
  how:tr('Cómo funciona','How it works'),
  dashboard:tr('Mi resumen','My overview'),
  publish:tr('Publicar vacante','Post a job'),
  jobs:tr('Explorar vacantes','Explore jobs'),
  profile:tr('Mi perfil y currículum','My profile & resume'),
  adjustments:tr('Mis ajustes razonables','My workplace accommodations'),
  preferences:tr('Ajustes de accesibilidad','Accessibility settings'),
  applications:tr('Mis postulaciones','My applications'),
  messages:tr('Mensajes','Messages'),
  reviews:tr('Ayuda y revisión humana','Help & human review'),
  company:tr('Espacio para empresas','Company workspace')
 })[v]||tr('Explorar vacantes','Explore jobs');
}
let lastNonStatusFocus=null;
function clearStatus(){$('#status').hidden=true;$('#status-text').textContent=''}
function say(s){
 if(!s){clearStatus();return}
 $('#status-text').textContent=s;$('#status').hidden=false;
 const live=$('#status-live');live.textContent='';requestAnimationFrame(()=>{live.textContent=s});
}
$('#dismiss-status').onclick=()=>{clearStatus();(lastNonStatusFocus&&lastNonStatusFocus.isConnected?lastNonStatusFocus:$('#content')).focus()};
let confirmResolver=null,confirmTrigger=null;
function askConfirm({title=tr('Confirmar acción','Confirm action'),message,confirmLabel=tr('Confirmar','Confirm'),cancelLabel=tr('Cancelar','Cancel')}){
 const dialog=$('#confirm-dialog');if(dialog.open)dialog.close();
 confirmTrigger=document.activeElement;
 $('#confirm-title').textContent=title;$('#confirm-message').textContent=message;
 $('#confirm-accept').textContent=confirmLabel;$('#confirm-cancel').textContent=cancelLabel;
 return new Promise(resolve=>{confirmResolver=resolve;dialog.showModal();$('#confirm-title').focus()});
}
function finishConfirm(result){
 const dialog=$('#confirm-dialog'),resolve=confirmResolver;confirmResolver=null;
 if(dialog.open)dialog.close();
 if(confirmTrigger&&confirmTrigger.isConnected)confirmTrigger.focus();
 confirmTrigger=null;resolve?.(result);
}
$('#confirm-accept').onclick=()=>finishConfirm(true);
$('#confirm-cancel').onclick=()=>finishConfirm(false);
$('#confirm-dialog').addEventListener('cancel',e=>{e.preventDefault();finishConfirm(false)});
const heading=(eyebrow,title,description)=>`<div class="intro-heading"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p class="lead">${description}</p></div>`;
const hero=()=>`<section class="hero"><div><span class="eyebrow">${esc(tr('El siguiente paso empieza contigo','Your next step starts with you'))}</span><h1>${esc(tr('Hay un lugar para tu talento.','There is a place for your talent.'))}</h1><p class="lead">${esc(tr('Encuentra oportunidades que conectan con lo que sabes hacer y con las condiciones que necesitas para dar lo mejor.','Find opportunities that match what you can do and the workplace conditions you need to thrive.'))}</p><a class="text" href="#${me?'profile':'jobs'}">${esc(me?tr('Completar mi perfil','Complete my profile'):tr('Explorar oportunidades','Explore opportunities'))} <span aria-hidden="true">→</span></a></div><div class="hero-art" aria-hidden="true"><span>↗</span><small>${esc(tr('Habilidades que abren puertas','Skills that open doors'))}</small></div></section>`;
async function api(url,method='GET',body){const r=await fetch('/api/'+url,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw Error(data.error||tr('Error de conexión','Connection error'));return data}
const EYE_OPEN_SVG='<svg class="eye-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_CLOSED_SVG='<svg class="eye-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.7 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.7 17.7 0 0 1-3.3 4.4"/><path d="M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M14.1 14.1a3 3 0 0 1-4.2-4.2"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';
const field=(name,label,value='',type='text')=>{
 if(type==='password'){
  const id='platform-field-'+(++fieldId);
  const showLabel=tr('Mostrar contraseña','Show password');
  return `<div class="field password-field"><label for="${id}">${label} <span aria-hidden="true">*</span></label><div class="password-wrap"><input id="${id}" name="${name}" type="password" value="${esc(value)}" autocomplete="current-password" required maxlength="200"><button type="button" class="secondary password-toggle" data-toggle-password="${id}" aria-pressed="false" aria-label="${esc(showLabel)}" title="${esc(showLabel)}">${EYE_OPEN_SVG}</button></div></div>`;
 }
 return `<label class="field"><span>${label} <span aria-hidden="true">*</span></span><input name="${name}" type="${type}" value="${esc(value)}" autocomplete="${type==='email'?'email':name==='name'?'name':'off'}" required maxlength="${name==='title'?120:name==='name'?90:type==='email'?254:4000}"></label>`;
};
const area=(name,label,value='',required=true,dictate=false,example='')=>`<label class="field full"><span>${label}${required?' <span aria-hidden="true">*</span>':''}</span><textarea name="${name}" maxlength="15000" ${required?'required':''} ${dictate?'data-dictate="true"':''}>${esc(value)}</textarea>${example?`<small class="help">${esc(tr('Ejemplo:','Example:'))} ${esc(example)}</small>`:''}</label>`;
function conditionsFields(existing=''){
 const parts=String(existing||'').split(',').map(s=>s.trim()).filter(Boolean);
 const catalogNorm=new Set(ADJUSTMENT_CATALOG.map(([n])=>normText(n)));
 const matched=new Set(parts.map(normText).filter(n=>catalogNorm.has(n)));
 const extras=parts.filter(p=>!catalogNorm.has(normText(p))).join(', ');
 return `<fieldset class="field full conditions-checklist"><legend>${esc(tr('Ajustes disponibles en este puesto','Accommodations available in this role'))} <span aria-hidden="true">*</span></legend><p class="help">${esc(tr('Marca las condiciones accesibles agrupadas por necesidad o añade detalles adicionales debajo.','Select accessible conditions grouped by need or add extra details below.'))}</p>${ADJUSTMENT_GROUPS.map(([group,items])=>`<fieldset class="conditions-group"><legend>${esc(adjGroupLabel(group))}</legend><div class="conditions-grid">${items.map(([name,desc])=>`<label><input type="checkbox" name="conditionsCheck" value="${esc(name)}" ${matched.has(normText(name))?'checked':''}><span><strong>${esc(adjLabel(name))}</strong><small>${esc(adjDesc(name,desc))}</small></span></label>`).join('')}</div></fieldset>`).join('')}</fieldset>${area('conditionsExtra',tr('Otros ajustes o detalles adicionales (opcional)','Other accommodations or extra details (optional)'),extras,false,true,tr('Software compatible con NVDA, estacionamiento accesible o pausas adicionales.','NVDA-compatible software, accessible parking, or extra breaks.'))}`;
}
function collectConditions(form){
 const checked=[...form.querySelectorAll('input[name="conditionsCheck"]:checked')].map(el=>el.value.trim());
 const extra=(form.elements.conditionsExtra?.value||'').split(',').map(s=>s.trim()).filter(Boolean);
 return [...new Set([...checked,...extra])].join(', ');
}
const formData=f=>Object.fromEntries(new FormData(f));
function readFormState(f){
 const state={};
 for(const el of f.elements){
  if(!el.name)continue;
  if(el.type==='checkbox'){
   if(f.querySelectorAll(`input[type="checkbox"][name="${CSS.escape(el.name)}"]`).length>1){
    if(!Array.isArray(state[el.name]))state[el.name]=[];
    if(el.checked)state[el.name].push(el.value);
   }else state[el.name]=el.checked;
  }else state[el.name]=el.value;
 }
 return state;
}
function restoreFormState(f,draft){
 for(const el of f.elements){
  if(!el.name||!Object.hasOwn(draft,el.name))continue;
  if(el.type==='checkbox'){
   el.checked=Array.isArray(draft[el.name])?draft[el.name].includes(el.value):Boolean(draft[el.name]);
  }else el.value=draft[el.name];
 }
}
function demoCards(){
 return demoAccounts.length?`<section class="demo-accounts" aria-labelledby="demo-accounts-title"><span class="eyebrow">${esc(tr('Explora la plataforma','Explore the platform'))}</span><h2 id="demo-accounts-title">${esc(tr('Prueba con un perfil de ejemplo','Try with a demo profile'))}</h2><p class="help">${esc(tr('Selecciona un cuadro para completar los datos. Luego pulsa «Entrar a mi espacio».','Select a card to fill in the credentials. Then click "Sign in to my space".'))}</p><div class="demo-account-grid">${demoAccounts.map((account,i)=>`<button type="button" class="demo-account demo-account-${esc(account.role)}" data-demo-account="${i}" aria-pressed="false"><span class="demo-account-icon" aria-hidden="true">${{candidate:'◉',company:'▦',reviewer:'♧'}[account.role]}</span><strong>${esc({candidate:tr('Candidata','Candidate'),company:tr('Empresa','Company'),reviewer:tr('Revisor','Reviewer')}[account.role])}</strong><span>${esc(account.name.split(' · ')[0])}</span><small>${esc(account.email)}</small></button>`).join('')}</div><p class="help demo-warning">${esc(tr('Cuentas compartidas de demostración. No introduzcas datos personales ni información sensible; otros visitantes pueden acceder a estos perfiles.','Shared demo accounts. Do not enter personal or sensitive data; other visitors can access these profiles.'))}</p></section>`:'';
}
function bindDemoCards(){document.querySelectorAll('[data-demo-account]').forEach(button=>button.onclick=()=>{
 const account=demoAccounts[Number(button.dataset.demoAccount)],form=document.querySelector('form[data-action="login"]');if(!account||!form)return;
 form.elements.email.value=account.email;form.elements.password.value=account.password;
 for(const input of [form.elements.email,form.elements.password]){input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))}
 document.querySelectorAll('[data-demo-account]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
 say(tr('Datos de '+account.name+' completados. Pulsa «Entrar a mi espacio» para continuar.','Credentials for '+account.name+' filled in. Click "Sign in to my space" to continue.'));
 form.querySelector('button[type=submit],button:not([type])')?.focus();
})}
const formDrafts=new Map();
const draftActions=new Set(['profile','adjustments','job','edit-job','message','review']);
const draftKey=f=>[me?.id||'',view,f.dataset.action,f.dataset.id||''].join(':');
function persistDrafts(){try{if(formDrafts.size)localStorage.setItem('tsb-form-drafts',JSON.stringify([...formDrafts.entries()]));else localStorage.removeItem('tsb-form-drafts')}catch{}}
function loadDrafts(){try{const raw=JSON.parse(localStorage.getItem('tsb-form-drafts')||'[]');if(Array.isArray(raw))for(const [k,v] of raw)if(typeof k==='string'&&v&&typeof v==='object')formDrafts.set(k,v)}catch{}}
function clearAllDrafts(){formDrafts.clear();persistDrafts()}
loadDrafts();
document.addEventListener('input',e=>{const f=e.target.closest('form');if(!f||!draftActions.has(f.dataset.action))return;const value=JSON.stringify(readFormState(f));if(value===f.dataset.baseline)formDrafts.delete(f.dataset.draftKey);else formDrafts.set(f.dataset.draftKey,readFormState(f));persistDrafts()});
document.addEventListener('change',e=>{if(e.target.closest('form'))e.target.dispatchEvent(new Event('input',{bubbles:true}))});
window.addEventListener('beforeunload',e=>{if(formDrafts.size){e.preventDefault();e.returnValue=''}});
let fieldId=0;
function formErrors(form,errors){
 form.querySelector('.form-errors')?.remove();if(!errors.length)return;
 const summary=document.createElement('div');summary.className='form-errors';summary.setAttribute('role','alert');summary.tabIndex=-1;
 summary.innerHTML=`<h2>${esc(tr('Revisa los datos antes de continuar','Review the details before continuing'))}</h2><ul>`+errors.map(({input,message})=>`<li>${input?`<a href="#${input.id}">${esc(message)}</a>`:esc(message)}</li>`).join('')+'</ul>';
 summary.querySelectorAll('a').forEach(link=>link.onclick=e=>{e.preventDefault();document.getElementById(link.hash.slice(1))?.focus()});form.prepend(summary);summary.focus();
}
function validateForm(form){
 const errors=[];
 form.querySelectorAll('.fieldset-error').forEach(el=>el.remove());
 for(const input of form.querySelectorAll('input,textarea,select')){
  input.removeAttribute('aria-invalid');document.getElementById(input.id+'-error')?.remove();
  const description=(input.getAttribute('aria-describedby')||'').split(' ').filter(id=>id&&id!==input.id+'-error').join(' ');if(description)input.setAttribute('aria-describedby',description);else input.removeAttribute('aria-describedby');
  let message='';const label=(input.labels?.[0]?.textContent||input.closest('label')?.childNodes[0]?.textContent||'').trim().replace(/\s*\*$/,'')||tr('Este campo','This field');
  if(input.required&&!input.value.trim())message=label+tr(': completa este campo.',': please complete this field.');
  else if(input.validity.typeMismatch)message=label+tr(': introduce un formato válido.',': enter a valid format.');
  else if(input.minLength>0&&input.value.length<input.minLength)message=label+tr(': escribe al menos '+input.minLength+' caracteres.',': enter at least '+input.minLength+' characters.');
  else if(input.maxLength>0&&input.value.length>input.maxLength)message=label+tr(': el máximo es '+input.maxLength+' caracteres.',': maximum length is '+input.maxLength+' characters.');
  else if((input.name==='portfolio'||input.name==='mediaLink')&&input.value.trim()&&!/^https?:\/\//i.test(input.value.trim()))message=label+tr(': usa una dirección que empiece por https:// o http://.',': use a URL starting with https:// or http://.');
  else if(input.name==='skills'&&input.required&&!input.value.split(',').some(s=>s.trim()))message=tr('Competencias: añade al menos una habilidad.','Skills: add at least one skill.');
  if(message){input.setAttribute('aria-invalid','true');const note=document.createElement('small');note.id=input.id+'-error';note.className='field-error';note.textContent=message;(input.closest('.password-wrap')||input).after(note);const described=(input.getAttribute('aria-describedby')||'').split(' ').filter(s=>s&&s!==note.id);input.setAttribute('aria-describedby',[...described,note.id].join(' '));errors.push({input,message})}
 }
 const firstCondition=form.querySelector('input[name="conditionsCheck"]');
 if(firstCondition&&!collectConditions(form)){
  const message=tr('Ajustes disponibles: selecciona al menos una condición o describe otra.','Available accommodations: select at least one condition or describe another.');
  const note=document.createElement('small');note.className='field-error fieldset-error';note.textContent=message;
  firstCondition.closest('fieldset').append(note);errors.push({input:firstCondition,message});
 }
 formErrors(form,errors);return !errors.length;
}
function bindForms(){document.querySelectorAll('form:not([data-bound])').forEach(f=>{
 f.dataset.bound='true';f.noValidate=true;
 if(f.querySelector('[required],.conditions-checklist')){const hint=document.createElement('p');hint.className='help required-hint';hint.textContent=tr('Los campos marcados con * son obligatorios.','Fields marked with * are required.');f.prepend(hint)}
 f.querySelectorAll('label').forEach(label=>{if(!label.querySelector('input[type=checkbox]')&&!label.closest('.password-field'))label.classList.add('field')});
 f.querySelectorAll('input,textarea,select').forEach(input=>{if(!input.id)input.id='platform-field-'+(++fieldId)});
 f.querySelectorAll('[data-toggle-password]').forEach(btn=>{
  btn.onclick=()=>{
   const input=document.getElementById(btn.dataset.togglePassword);if(!input)return;
   const visible=input.type==='password';
   input.type=visible?'text':'password';
   const lbl=visible?tr('Ocultar contraseña','Hide password'):tr('Mostrar contraseña','Show password');
   btn.setAttribute('aria-pressed',String(visible));
   btn.setAttribute('aria-label',lbl);btn.title=lbl;
   btn.innerHTML=visible?EYE_CLOSED_SVG:EYE_OPEN_SVG;
  };
 });
 if(draftActions.has(f.dataset.action)){
  f.dataset.draftKey=draftKey(f);f.dataset.baseline=JSON.stringify(readFormState(f));const draft=formDrafts.get(f.dataset.draftKey);
  if(draft){
   restoreFormState(f,draft);
   const note=document.createElement('div');note.className='help draft-note';
   note.innerHTML=`<span>${esc(tr('Borrador recuperado automáticamente en este navegador. Todavía no se ha guardado ni enviado.','Draft automatically restored in this browser. It has not been saved or sent yet.'))}</span><button type="button" class="secondary" data-discard-draft>${esc(tr('Descartar borrador','Discard draft'))}</button>`;
   note.querySelector('[data-discard-draft]').onclick=()=>{restoreFormState(f,JSON.parse(f.dataset.baseline));formDrafts.delete(f.dataset.draftKey);persistDrafts();note.remove();say(tr('Borrador descartado.','Draft discarded.'))};
   f.prepend(note);
  }
 }
 if(f.dataset.action==='register'){const input=f.elements.password;input.autocomplete='new-password';input.minLength=12}
 f.addEventListener('submit',async e=>{e.preventDefault();if(!validateForm(f))return;const b=f.querySelector('button[type=submit],button:not([type])');if(!b||b.disabled)return;const text=b.textContent;const busyText=tr('Procesando…','Processing…');b.disabled=true;b.textContent=busyText;f.setAttribute('aria-busy','true');
 const draft=formDrafts.get(f.dataset.draftKey);formDrafts.delete(f.dataset.draftKey);persistDrafts();
 try{await handlers[f.dataset.action](f);if(f.isConnected){f.dataset.baseline=JSON.stringify(readFormState(f));f.querySelector('.draft-note')?.remove()}}catch(error){if(draft){formDrafts.set(f.dataset.draftKey,draft);persistDrafts()}formErrors(f,[{message:error.message}]);say(error.message)}finally{if(b.isConnected){b.disabled=b.dataset.complete==='true';if(b.textContent===busyText)b.textContent=text;f.removeAttribute('aria-busy')}}
 });
})}
function renderProfileView(){
 const p=me.profile||{};
 if(me.role==='company'){
  $('#content').innerHTML=heading(tr('Identidad empresarial','Company identity'),tr('Presenta tu empresa.','Present your company.'),tr('Completa la información que ayuda a conocer tu organización.','Complete the details that help candidates learn about your organization.'))+`<form class="panel" data-action="profile"><h2>${esc(tr('Información de la empresa','Company information'))}</h2><div class="form-grid">${area('headline',tr('Actividad o sector','Industry or activity'),p.headline,false)}${area('skills',tr('Especialidades (opcional)','Specialties (optional)'),p.skills,false)}${area('interests',tr('Áreas de talento de interés','Talent areas of interest'),p.interests,false)}${area('bio',tr('Sobre la empresa','About the company'),p.bio,false,true)}${area('portfolio',tr('Sitio web o portafolio HTTP/HTTPS','Website or portfolio HTTP/HTTPS'),p.portfolio,false)}${area('mediaLink',tr('Enlace a video institucional en Lengua de Señas o accesible (opcional, HTTP/HTTPS)','Link to institutional sign language or accessible video (optional, HTTP/HTTPS)'),p.mediaLink,false)}${area('mediaTranscript',tr('Transcripción del video institucional (opcional)','Transcript of institutional video (optional)'),p.mediaTranscript,false,true)}</div><div class="actions"><button>${esc(tr('Guardar perfil','Save profile'))}</button></div></form>`;
  return;
 }
 const checks=[Boolean(p.headline),Boolean(p.skills),Boolean(p.bio),Boolean(p.communicationChannel),Boolean(p.portfolio||p.mediaLink)];
 const done=checks.filter(Boolean).length,pct=Math.round((done/checks.length)*100);
 const sampleSkills=isEn()
  ?['Customer support','Communication','Excel','Organization','Digital tools','Writing','Accessibility']
  :['Atención al cliente','Comunicación','Excel','Organización','Herramientas digitales','Redacción','Accesibilidad'];
 $('#content').innerHTML=heading(tr('Lo que sabes hacer','What you can do'),tr('Tu talento, en tus palabras.','Your talent, in your own words.'),tr('Presenta tu experiencia sin revelar diagnósticos ni información médica.','Present your experience without disclosing diagnoses or medical information.'))
 +`<section class="profile-progress" aria-labelledby="progress-heading"><div class="section-line"><h2 id="progress-heading">${esc(tr(`Progreso de tu perfil: ${done} de ${checks.length} bloques (${pct} %)`,`Profile progress: ${done} of ${checks.length} sections (${pct}%)`))}</h2><button type="button" class="secondary" id="toggle-stepper" aria-pressed="false">${esc(tr('Activar modo paso a paso','Enable step-by-step mode'))}</button></div><div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(tr('Progreso del perfil profesional','Professional profile progress'))}"><div class="progress-fill" style="width:${pct}%"></div></div><div class="step-bar" id="profile-step-bar" hidden><button type="button" class="secondary step-tab" data-step="1" aria-current="step">${esc(tr('1. Presentación','1. Overview'))}</button><button type="button" class="secondary step-tab" data-step="2">${esc(tr('2. Experiencia','2. Experience'))}</button><button type="button" class="secondary step-tab" data-step="3">${esc(tr('3. Comunicación y video','3. Communication & video'))}</button></div></section>`
 +`<form class="panel" data-action="profile"><div class="profile-step" data-step-panel="1"><h2>${esc(tr('1. Tu presentación y competencias','1. Your overview & skills'))}</h2><div class="form-grid">${area('headline',tr('Título profesional o puesto que buscas','Professional headline or target role'),p.headline,false,false,tr('Asistente administrativa, soporte escrito al cliente o analista de datos','Administrative assistant, written customer support, or data analyst'))}${area('skills',tr('Competencias separadas por comas','Skills separated by commas'),p.skills,true,false,tr('Atención al cliente, Excel, redacción clara, organización','Customer support, Excel, clear writing, organization'))}<div class="field full"><span class="help">${esc(tr('Ejemplos rápidos (pulsa para añadir a tus competencias):','Quick examples (click to add to your skills):'))}</span><div class="skill-chips">${sampleSkills.map(s=>`<button type="button" class="secondary skill-chip" data-add-skill="${esc(s)}">+ ${esc(s)}</button>`).join('')}</div></div></div></div><div class="profile-step" data-step-panel="2"><h2>${esc(tr('2. Experiencia e intereses','2. Experience & interests'))}</h2><div class="form-grid">${area('interests',tr('Intereses laborales','Career interests'),p.interests,false,false,tr('Trabajo remoto, administración, atención por chat o accesibilidad digital','Remote work, administration, chat support, or digital accessibility'))}${area('bio',tr('Currículum en texto (experiencia, formación y proyectos)','Text resume (experience, education, and projects)'),p.bio,false,true,tr('2 años atendiendo consultas por correo y chat, organizando reportes en Excel y coordinando citas.','2 years handling email and chat inquiries, organizing Excel reports, and scheduling appointments.'))}${area('portfolio',tr('Portafolio HTTP/HTTPS','Portfolio URL (HTTP/HTTPS)'),p.portfolio,false,false,'https://mi-portafolio.ejemplo.org')}</div></div><div class="profile-step" data-step-panel="3"><h2>${esc(tr('3. Comunicación preferida y video en Lengua de Señas','3. Preferred communication & sign language video'))}</h2><div class="form-grid"><label class="field full"><span>${esc(tr('Canal preferido para entrevistas y coordinación (privado salvo confirmación al postular)','Preferred channel for interviews and coordination (private unless shared when applying)'))}</span><select name="communicationChannel">${COMMUNICATION_CHANNELS.map(c=>`<option value="${esc(c)}" ${(p.communicationChannel||'')===c?'selected':''}>${esc(channelLabel(c))}</option>`).join('')}</select></label>${area('mediaLink',tr('Enlace a tu videopresentación en Lengua de Señas (LSEC) o video accesible (opcional, HTTP/HTTPS)','Link to your sign language (LSEC/ASL) or accessible intro video (optional, HTTP/HTTPS)'),p.mediaLink,false,false,'https://video-accesible.ejemplo.org/mi-presentacion')}${area('mediaTranscript',tr('Transcripción escrita de tu video (opcional)','Written transcript of your video (optional)'),p.mediaTranscript,false,true,tr('Hola, soy Ana. Tengo experiencia en gestión documental y prefiero entrevistas por chat escrito.','Hi, I am Ana. I have experience in document management and prefer written chat interviews.'))}</div></div><p class="help">${esc(tr('Tu canal preferido y tus ajustes permanecen privados salvo confirmación expresa en cada postulación.','Your preferred channel and accommodations remain private unless explicitly shared on each application.'))}</p><div class="actions"><button type="button" class="secondary" id="prev-step" hidden><span aria-hidden="true">←</span> ${esc(tr('Paso anterior','Previous step'))}</button><button type="button" class="secondary" id="next-step" hidden>${esc(tr('Siguiente paso','Next step'))} <span aria-hidden="true">→</span></button><button>${esc(tr('Guardar perfil','Save profile'))}</button></div></form>`
 +`<section class="panel" aria-labelledby="local-media-heading"><h2 id="local-media-heading">${esc(tr('Presentación multimedia local (LSEC / Audio con subtítulos)','Local media intro (Sign language / Captioned audio)'))}</h2><p class="help">${esc(tr('Puedes guardar un video en Lengua de Señas o un audio en este dispositivo con transcripción obligatoria y subtítulos WebVTT (.vtt). No se analiza voz, rostro ni emociones. El archivo permanece en este navegador.','You can save a sign language video or audio file on this device with a required transcript and WebVTT (.vtt) captions. No voice, face, or emotion analysis is performed. The file stays in this browser.'))}</p><form id="local-media-form" class="form-grid"><label class="field"><span>${esc(tr('Archivo de video o audio','Video or audio file'))}</span><input id="local-media-file" type="file" accept="audio/*,video/*"><small>${esc(tr('Máximo 30 MB. Se conserva en este navegador.','Max 30 MB. Stored locally in this browser.'))}</small></label><label class="field"><span>${esc(tr('Subtítulos WebVTT (obligatorio para video)','WebVTT captions (required for video)'))}</span><input id="local-media-captions" type="file" accept=".vtt,text/vtt"><small>${esc(tr('Archivo .vtt con pistas de tiempo.','Timed captions .vtt file.'))}</small></label><label class="field full"><span>${esc(tr('Transcripción escrita accesible','Accessible written transcript'))}</span><textarea id="local-media-transcript" data-dictate="true" maxlength="15000" placeholder="${esc(tr('Escribe el contenido completo de tu video o audio.','Write the full content of your video or audio.'))}"></textarea></label><div class="actions"><button type="submit">${esc(tr('Guardar presentación local','Save local intro'))}</button><button type="button" class="secondary" id="remove-local-media">${esc(tr('Eliminar presentación local','Remove local intro'))}</button></div></form><div id="local-media-preview"></div></section>`;
 document.querySelectorAll('[data-add-skill]').forEach(btn=>btn.onclick=()=>{
  const box=document.querySelector('form[data-action="profile"] [name="skills"]');if(!box)return;
  const current=box.value.split(',').map(s=>s.trim()).filter(Boolean);
  if(!current.some(s=>normText(s)===normText(btn.dataset.addSkill))){current.push(btn.dataset.addSkill);box.value=current.join(', ');box.dispatchEvent(new Event('input',{bubbles:true}));say(tr(`Competencia «${btn.dataset.addSkill}» añadida.`,`Skill "${btn.dataset.addSkill}" added.`))}
 });
 let stepMode=false,currentStep=1;
 const syncSteps=()=>{
  $('#profile-step-bar').hidden=!stepMode;
  $('#prev-step').hidden=!stepMode||currentStep<=1;
  $('#next-step').hidden=!stepMode||currentStep>=3;
  $('#toggle-stepper').setAttribute('aria-pressed',String(stepMode));
  $('#toggle-stepper').textContent=stepMode?tr('Ver todo en una sola página','View all on one page'):tr('Activar modo paso a paso','Enable step-by-step mode');
  document.querySelectorAll('[data-step-panel]').forEach(p=>p.dataset.stepHidden=stepMode&&Number(p.dataset.stepPanel)!==currentStep?'true':'false');
  document.querySelectorAll('.step-tab').forEach(t=>{if(Number(t.dataset.step)===currentStep)t.setAttribute('aria-current','step');else t.removeAttribute('aria-current')});
 };
 $('#toggle-stepper').onclick=()=>{stepMode=!stepMode;syncSteps();say(stepMode?tr('Modo paso a paso activado. Mostrando paso 1 de 3.','Step-by-step mode enabled. Showing step 1 of 3.'):tr('Mostrando todo el perfil en una sola página.','Showing the entire profile on one page.'))};
 document.querySelectorAll('.step-tab').forEach(t=>t.onclick=()=>{currentStep=Number(t.dataset.step);syncSteps()});
 $('#prev-step').onclick=()=>{if(currentStep>1){currentStep--;syncSteps()}};
 $('#next-step').onclick=()=>{if(currentStep<3){currentStep++;syncSteps()}};
 bindLocalMediaSection(me.id);
}
async function render(){
 releaseLocalMediaURLs();
 syncNavigation();
 const pageTitle=getTitle(view);
 $('#breadcrumb').textContent=tr('Mi espacio','My space')+' / '+pageTitle;document.title=pageTitle+' · TalentoSinBarreras';
 $('#account').innerHTML=me?`<span class="account-name">${esc(me.name)}</span><span class="avatar" aria-label="${esc(roleLabel(me.role))}">${esc(me.name.charAt(0).toUpperCase())}</span><button id="logout" class="secondary">${esc(tr('Salir','Sign out'))}</button>`:`<a class="text" href="#login">${esc(tr('Iniciar sesión','Sign in'))}</a><a class="button-link" href="#register">${esc(tr('Crear cuenta','Create account'))}</a>`;
 if(me)$('#logout').onclick=async()=>{try{if(formDrafts.size&&!(await askConfirm({title:tr('Hay borradores sin guardar','Unsaved drafts'),message:tr('Si cierras sesión ahora, se descartarán los borradores que todavía no has guardado.','If you sign out now, unsaved drafts in this browser will be discarded.'),confirmLabel:tr('Cerrar sesión y descartar','Sign out & discard'),cancelLabel:tr('Seguir editando','Keep editing')})))return;await api('logout','POST',{});clearAllDrafts();me=null;messages=[];resetGuestPreferences();history.replaceState(null,'','#home');await navigate();say(tr('Sesión cerrada.','Signed out.'))}catch(e){say(e.message)}};
 document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 if(view==='preferences')$('#access-link').setAttribute('aria-current','page');else $('#access-link').removeAttribute('aria-current');
 if(view==='preferences'){renderPreferencesView();return}
 if(!me){await renderPublic();return}
 try{
  const [jobList,savedList,msgList]=await Promise.all([api('jobs'),api('saved'),me.role!=='reviewer'?api('messages'):Promise.resolve([])]);
  jobs=jobList;saved=savedList;messages=msgList;
  syncNavigation();
  document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(view==='dashboard'){await renderDashboard();return}
  if(view==='publish'){renderPublish();return}
  if(view==='profile'){
   renderProfileView();
  }else if(view==='adjustments'){
   const savedItems=Array.isArray(me.profile?.adjustmentItems)?me.profile.adjustmentItems:[];
   $('#content').innerHTML=heading(tr('Las condiciones que necesitas','The conditions you need'),tr('Tus ajustes. Tu decisión.','Your accommodations. Your choice.'),tr('Activa los ajustes que necesitas por categoría, descríbelos a tu manera y elige uno por uno si podrán compartirse al postular.','Enable the accommodations you need by category, describe them in your own words, and decide one by one whether they may be shared when applying.'))+`<form data-action="adjustments">${ADJUSTMENT_GROUPS.map(([group,items])=>`<fieldset class="adjust-group"><legend>${esc(adjGroupLabel(group))}</legend><div class="adjust-grid">${items.map(([name,desc])=>{const i=ADJUSTMENT_CATALOG.findIndex(([n])=>n===name);const item=savedItems.find(a=>a.name===name);return `<section class="adjust"><label><input type="checkbox" name="enabled-${i}" ${item?'checked':''}><span><strong>${esc(adjLabel(name))}</strong></span></label><p class="help">${esc(adjDesc(name,desc))}</p><label class="field"><span class="help">${esc(tr('Describe qué necesitas (opcional)','Describe what you need (optional)'))}</span><textarea name="notes-${i}" maxlength="1000" placeholder="${esc(tr('Puedes personalizar este ajuste','You can customize this accommodation'))}">${esc(item?.notes||'')}</textarea></label><label class="field"><span class="help">${esc(tr('Visibilidad','Visibility'))}</span><select name="visibility-${i}"><option value="private" ${item?.visibility!=='application'?'selected':''}>${esc(tr('Solo yo · oculto a empresas','Only me · hidden from companies'))}</option><option value="application" ${item?.visibility==='application'?'selected':''}>${esc(tr('Disponible para compartir al postular, con mi confirmación','Available to share when applying, with my confirmation'))}</option></select></label></section>`}).join('')}</div></fieldset>`).join('')}<div class="panel">${area('adjustments',tr('Otro ajuste personalizado (privado por defecto)','Other custom accommodation (private by default)'),me.profile?.adjustments,false,true,tr('Luz suave en el puesto, pausas cada 90 minutos o lector de pantalla NVDA.','Soft lighting at desk, breaks every 90 minutes, or NVDA screen reader.'))}<p class="help">${esc(tr('Antes de cada postulación podrás elegir exactamente qué ajustes compartir. No incluyas diagnósticos ni información médica.','Before each application you can choose exactly which accommodations to share. Do not include diagnoses or medical information.'))}</p><div class="actions"><button>${esc(tr('Guardar mis ajustes','Save my accommodations'))}</button></div></div></form>${glossaryHtml()}`;
  }else if(view==='jobs'||view==='company'){
   $('#content').innerHTML=(view==='jobs'?hero():heading(tr('Espacio empresarial','Company workspace'),tr('Mis vacantes','My jobs'),tr('Gestiona tus publicaciones y consulta sus candidaturas.','Manage your job postings and review their applications.')))+(view==='company'?`<div class="actions"><a class="button-link" href="#publish"><span aria-hidden="true">＋</span> ${esc(tr('Publicar una vacante','Post a job'))}</a><a class="text" href="#applications">${esc(tr('Ver candidaturas recibidas','View received applications'))} <span aria-hidden="true">→</span></a></div>`:'')+`<div class="search"><label class="field"><span class="sr-only">${esc(tr('Buscar por cargo, empresa, ciudad o competencia','Search by role, company, city, or skill'))}</span><input id="search" type="search" data-dictate="true" placeholder="${esc(tr('¿Qué te gustaría hacer? Cargo o habilidad','What would you like to do? Role or skill'))}"></label><label class="field"><span class="sr-only">${esc(tr('Modalidad','Work mode'))}</span><select id="mode"><option value="Todas">${esc(modeLabel('Todas'))}</option><option value="Remoto">${esc(modeLabel('Remoto'))}</option><option value="Híbrido">${esc(modeLabel('Híbrido'))}</option><option value="Presencial">${esc(modeLabel('Presencial'))}</option></select></label><button id="search-button" type="button">${esc(tr('Buscar oportunidades','Search opportunities'))}</button></div><div class="filters"><span class="filter-label">${esc(tr('Filtrar por','Filter by'))}</span>${CONDITION_FILTERS.map(s=>`<button type="button" class="filter" data-condition="${esc(s)}" aria-pressed="${conditionFilter===s}">${esc(s==='Todas las vacantes'?tr('Todas las vacantes','All jobs'):adjLabel(s))}</button>`).join('')}<label class="filter"><span class="sr-only">${esc(tr('Más condiciones de accesibilidad','More accessibility conditions'))}</span><select id="condition-select" aria-label="${esc(tr('Filtrar por condición de accesibilidad','Filter by accessibility condition'))}"><option value="Todas las vacantes">${esc(tr('Más condiciones accesibles…','More accessible conditions…'))}</option>${ADJUSTMENT_GROUPS.map(([group,items])=>`<optgroup label="${esc(adjGroupLabel(group))}">${items.map(([n])=>`<option value="${esc(n)}" ${conditionFilter===n?'selected':''}>${esc(adjLabel(n))}</option>`).join('')}</optgroup>`).join('')}</select></label><label class="filter"><input id="saved-only" type="checkbox"> <span aria-hidden="true">☆</span> ${esc(tr('Guardadas','Saved'))}</label></div><p id="jobs-live-count" class="sr-only" role="status" aria-live="polite"></p><div class="results-layout"><section aria-label="${esc(tr('Resultados','Results'))}"><div class="section-line"><h2>${esc(view==='company'?tr('Mis publicaciones','My postings'):tr('Oportunidades para ti','Opportunities for you'))} <span id="result-count"></span></h2><small>${esc(tr('Ordenadas por afinidad con tu perfil','Sorted by match with your profile'))}</small></div><div id="results" class="cards"></div>${glossaryHtml()}</section><div class="rail"><section class="rail-card purple"><span class="tiny-label">${esc(tr('Tú tienes el control','You are in control'))}</span><h3>${esc(tr('Un perfil que habla de tus habilidades.','A profile that highlights your skills.'))}</h3><p>${esc(tr('Añade tus competencias para encontrar coincidencias más útiles.','Add your skills to discover more relevant matches.'))}</p><div class="tags">${(me.profile?.skills||tr('Tus habilidades','Your skills')).split(',').slice(0,3).map(s=>`<span class="tag">${esc(s.trim())}</span>`).join('')}</div><a class="text" href="#profile">${esc(tr('Editar mi perfil','Edit my profile'))} <span aria-hidden="true">→</span></a></section><section class="rail-card"><span class="eyebrow">${esc(tr('Diseñado para incluir','Designed for inclusion'))}</span><h3>${esc(tr('Una búsqueda a tu manera','A search, your way'))}</h3><ul><li>${esc(tr('Recomendaciones explicadas','Explained recommendations'))}</li><li>${esc(tr('Ajustes bajo tu control','Accommodations under your control'))}</li><li>${esc(tr('Canal de revisión humana','Human review channel'))}</li></ul><a class="text" href="#adjustments">${esc(tr('Configurar mis ajustes','Configure my accommodations'))} <span aria-hidden="true">→</span></a></section><p class="help">${esc(tr('Las coincidencias orientan tu búsqueda; nunca deciden una contratación.','Matches guide your search; they never make hiring decisions.'))}</p></div></div>`;
   const list=(announce=false)=>{
    const query=normText($('#search').value);const mode=$('#mode').value;
    const skills=(me.profile?.skills||'').split(',').map(normText).filter(Boolean);
    const matching=j=>j.skills.split(',').map(s=>s.trim()).filter(s=>skills.includes(normText(s)));
    const filtered=jobs.filter(j=>(conditionFilter==='Todas las vacantes'||normText(j.conditions).includes(normText(conditionFilter)))&&(view!=='company'||j.ownerId===me.id)&&(!$('#saved-only').checked||saved.includes(j.id))&&(j.active||j.ownerId===me.id)&&normText([j.title,j.company,j.skills,j.city].join(' ')).includes(query)&&(mode==='Todas'||j.mode===mode)).sort((a,b)=>matching(b).length-matching(a).length);
    $('#result-count').textContent='('+filtered.length+')';
    const summaryText=isEn()
     ?`Showing ${filtered.length} ${filtered.length===1?'opportunity':'opportunities'}${conditionFilter!=='Todas las vacantes'?' with '+adjLabel(conditionFilter):''}${mode!=='Todas'?' in '+modeLabel(mode)+' mode':''}.`
     :`Mostrando ${filtered.length} ${filtered.length===1?'oportunidad':'oportunidades'}${conditionFilter!=='Todas las vacantes'?' con '+conditionFilter:''}${mode!=='Todas'?' en modalidad '+mode:''}.`;
    $('#jobs-live-count').textContent=summaryText;
    if(announce)say(summaryText);
    const editLabels={title:tr('Puesto','Role'),city:tr('Ciudad','City'),mode:tr('Modalidad: Remoto, Híbrido o Presencial','Work mode: Remoto, Híbrido, or Presencial'),salary:tr('Salario','Salary'),functions:tr('Funciones','Essential duties'),skills:tr('Competencias','Skills'),environment:tr('Entorno','Work environment')};
    $('#results').innerHTML=filtered.map(j=>`<article class="job"><div class="job-top"><span class="company-icon" aria-hidden="true">${esc(j.company.charAt(0).toLowerCase())}</span><div><div class="company-name">${esc(j.company)}</div><div class="company-category">${esc(j.active?tr('Oportunidad laboral','Job opportunity'):tr('Vacante retirada','Closed job'))}</div></div><div class="job-top-actions">${jobAudioButtonHtml(j)}${me.role==='candidate'?`<button class="saved" data-save="${esc(j.id)}" aria-label="${esc(saved.includes(j.id)?tr('Quitar de guardadas','Remove from saved'):tr('Guardar','Save'))} ${esc(j.title)}" aria-pressed="${saved.includes(j.id)}"><span aria-hidden="true">${saved.includes(j.id)?'★':'☆'}</span></button>`:''}</div></div><h2>${esc(j.title)}</h2><div class="job-meta"><span><span aria-hidden="true">⌖</span> ${esc(j.city)} · ${esc(modeLabel(j.mode))}</span></div><div class="tags">${j.conditions.split(',').slice(0,2).map(s=>`<span class="tag">${esc(adjLabel(s.trim()))}</span>`).join('')}<span class="tag purple">${esc(j.skills.split(',')[0])}</span>${j.mediaLink?`<span class="tag">${esc(tr('Video LSEC / accesible','Sign language / accessible video'))}</span>`:''}</div><div class="reason"><b><span aria-hidden="true">✧</span> ${esc(tr('Por qué aparece para ti','Why this appears for you'))}</b><br>${matching(j).length?esc(tr('Comparte '+matching(j).length+' competencias: ','Matches '+matching(j).length+' skills: ')+matching(j).join(', ')+'.'):esc(tr('Puedes explorarla; aún no hay competencias coincidentes en tu perfil.','You can explore it; no matching skills are in your profile yet.'))}</div><div class="job-actions"><span>${esc(j.salary)}</span><button type="button" data-detail="${esc(j.id)}">${esc(tr('Ver oportunidad','View opportunity'))} <span aria-hidden="true">↗</span></button></div>${j.ownerId===me.id&&j.active&&view==='company'?`<details class="job-management"><summary>${esc(tr('Gestionar esta vacante','Manage this job'))}</summary><button type="button" class="secondary" data-retire="${esc(j.id)}">${esc(tr('Retirar vacante','Close job'))}</button><form data-action="edit-job" data-id="${esc(j.id)}">${['title','city','mode','salary','functions','skills','environment'].map(k=>area(k,editLabels[k],j[k])).join('')}${conditionsFields(j.conditions)}${area('mediaLink',tr('Enlace a video LSEC / accesible (opcional, HTTP/HTTPS)','Link to sign language / accessible video (optional, HTTP/HTTPS)'),j.mediaLink||'',false)}${area('mediaTranscript',tr('Transcripción del video (opcional)','Video transcript (optional)'),j.mediaTranscript||'',false)}<div class="actions"><button>${esc(tr('Guardar cambios','Save changes'))}</button></div></form></details>`:''}</article>`).join('')||`<div class="empty"><h3>${esc(tr('Aún no hay oportunidades con estos criterios','No opportunities match these filters yet'))}</h3><p>${esc(tr('Prueba otra búsqueda o vuelve cuando las empresas publiquen nuevas vacantes.','Try another search or check back when companies post new jobs.'))}</p></div>`;
    bindJobAudioButtons($('#results'));
    document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>openOpportunity(b.dataset.detail));
    document.querySelectorAll('[data-save]').forEach(b=>b.onclick=async()=>{try{await api('saved','POST',{jobId:b.dataset.save});saved=await api('saved');list();const target=[...document.querySelectorAll('[data-save]')].find(el=>el.dataset.save===b.dataset.save);(target||$('#saved-only')).focus();say(saved.includes(b.dataset.save)?tr('Vacante guardada.','Job saved.'):tr('Vacante quitada de guardadas.','Job removed from saved.'))}catch(e){say(e.message)}});
    document.querySelectorAll('[data-retire]').forEach(b=>b.onclick=async()=>{if(await askConfirm({title:tr('Retirar vacante','Close job'),message:tr('La vacante dejará de mostrarse para nuevas postulaciones. Se conservarán las candidaturas ya recibidas.','This job will stop accepting new applications. Existing applications will be preserved.'),confirmLabel:tr('Sí, retirar vacante','Yes, close job'),cancelLabel:tr('Cancelar','Cancel')}))try{await api('jobs/'+b.dataset.retire,'DELETE',{});await render();say(tr('Vacante retirada.','Job closed.'))}catch(e){say(e.message)}});bindForms();
   };
   document.querySelectorAll('[data-condition]').forEach(b=>b.onclick=()=>{conditionFilter=b.dataset.condition;document.querySelectorAll('[data-condition]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));$('#condition-select').value=ADJUSTMENT_CATALOG.some(([n])=>n===conditionFilter)?conditionFilter:'Todas las vacantes';list(true)});
   $('#condition-select').onchange=e=>{conditionFilter=e.target.value;document.querySelectorAll('[data-condition]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.condition===conditionFilter)));list(true)};
   $('#search').oninput=()=>list();$('#mode').onchange=()=>list(true);$('#saved-only').onchange=()=>list(true);$('#search-button').onclick=()=>list(true);list();DictationTool.attach($('#content'));return;
  }else if(view==='messages'){
   applications=await api('applications');
   $('#content').innerHTML=heading(tr('Conversaciones accesibles','Accessible conversations'),tr('Mensajes','Messages'),tr('Conversa por escrito, usa respuestas rápidas o apóyate en el comunicador Texto a Voz.','Communicate in writing, use quick replies, or use the Text-to-Speech communicator.'))+(applications.length?`<section class="panel"><label class="field">${esc(tr('Seleccionar conversación','Select conversation'))}<select id="conversation">${applications.map(a=>{const u=MessageAlerts.unreadCount(me.id,messages,a.id);return `<option value="${esc(a.id)}" ${selectedConversation===a.id?'selected':''}>${esc(jobs.find(j=>j.id===a.jobId)?.title||tr('Vacante retirada','Closed job'))} · ${esc(a.candidateName)}${u?` (${u} ${u===1?tr('nuevo','new'):tr('nuevos','new')})`:''}</option>`}).join('')}</select></label><div id="conversation-content"></div></section>`:`<div class="empty"><h2>${esc(tr('Todavía no hay conversaciones','No conversations yet'))}</h2><p>${esc(tr('Se habilitan cuando existe una postulación.','Conversations become available once an application exists.'))}</p><a href="#applications">${esc(tr('Ver postulaciones','View applications'))} <span aria-hidden="true">→</span></a></div>`);
   if(applications.length){
    const show=()=>{
     const id=$('#conversation').value;selectedConversation=id;
     const appObj=applications.find(a=>a.id===id);
     MessageAlerts.markSeen(me.id,id,messages);syncNavigation();
     document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
     const thread=messages.filter(m=>m.applicationId===id);
     const replies=getQuickReplies(me.role);
     $('#conversation-content').innerHTML=`<div class="section-line"><h2>${esc(tr('Conversación','Conversation'))}</h2><div class="speech-controls"><button type="button" class="secondary" id="read-conversation">${esc(tr('Escuchar conversación','Listen to conversation'))}</button><button type="button" class="secondary" id="stop-conversation-speech">${esc(tr('Detener voz','Stop speech'))}</button></div></div>`
      +(appObj?.sharedCommunicationChannel?`<div class="channel-callout"><strong>${esc(tr('Canal de entrevista preferido compartido:','Shared preferred interview channel:'))}</strong> ${esc(channelLabel(appObj.sharedCommunicationChannel))}</div>`:'')
      +(thread.map(m=>`<div class="message"><strong>${esc(m.fromName)}</strong><p>${esc(m.body)}</p><small>${esc(new Date(m.createdAt).toLocaleString(isEn()?'en':'es'))}</small></div>`).join('')||`<p class="help">${esc(tr('Aún no hay mensajes en esta conversación.','No messages in this conversation yet.'))}</p>`)
      +`<div class="quick-replies" role="group" aria-label="${esc(tr('Respuestas rápidas','Quick replies'))}">${replies.map(([label],i)=>`<button type="button" class="secondary quick-reply-btn" data-quick-reply="${i}">${esc(label)}</button>`).join('')}</div>`
      +`<form data-action="message" data-id="${esc(id)}">${area('body',tr('Tu mensaje','Your message'),'',true,true)}<div class="actions"><button>${esc(tr('Enviar mensaje','Send message'))}</button><button type="button" class="secondary" id="open-aac-message">${esc(tr('Comunicador Texto a Voz','Text-to-Speech Communicator'))}</button><button type="button" class="secondary" id="refresh-messages">${esc(tr('Actualizar conversación','Refresh conversation'))}</button></div></form>`;
     bindForms();DictationTool.attach($('#conversation-content'));
     $('#conversation-content').querySelectorAll('[data-quick-reply]').forEach(btn=>btn.onclick=()=>{
      const ta=$('#conversation-content textarea[name="body"]');if(!ta)return;
      const text=replies[Number(btn.dataset.quickReply)][1];
      ta.value=ta.value.trim()?ta.value.trim()+'\n'+text:text;
      ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus();say(tr('Respuesta rápida insertada. Puedes editarla antes de enviar.','Quick reply inserted. You can edit it before sending.'));
     });
     $('#open-aac-message').onclick=()=>openAacDialog($('#conversation-content textarea[name="body"]'));
     $('#read-conversation').onclick=()=>SpeechTool.speak(thread.length?thread.map(m=>tr(`Mensaje de ${m.fromName}: ${m.body}`,`Message from ${m.fromName}: ${m.body}`)).join('. '):tr('No hay mensajes en esta conversación.','There are no messages in this conversation.'));
     $('#stop-conversation-speech').onclick=()=>{SpeechTool.stop();say(tr('Lectura detenida.','Speech stopped.'))};
     $('#refresh-messages').onclick=async()=>{try{const input=$('#conversation-content textarea');if(input)input.dispatchEvent(new Event('input',{bubbles:true}));messages=await api('messages');show();say(tr('Conversación actualizada sin descartar el borrador.','Conversation refreshed without discarding your draft.'))}catch(e){say(e.message)}};
    };
    $('#conversation').onchange=show;show();
   }
  }else if(view==='applications'){
   applications=await api('applications');
   $('#content').innerHTML=heading(tr('Tu siguiente paso','Your next step'),tr('Cada oportunidad, en un lugar.','Every opportunity, in one place.'),tr('Consulta tus postulaciones, sus estados claros y conversa por escrito dentro del portal.','Track your applications, their clear statuses, and communicate in writing inside the portal.'))+(applications.map(a=>{const unread=MessageAlerts.unreadCount(me.id,messages,a.id);return `<article class="list-record"><h2>${esc(jobs.find(j=>j.id===a.jobId)?.title||tr('Vacante retirada','Closed job'))}</h2><p>${esc(a.candidateName)} · ${statusBadgeHtml(a.status)}</p>${a.sharedCommunicationChannel?`<div class="channel-callout"><strong>${esc(tr('Canal de entrevista preferido:','Preferred interview channel:'))}</strong> ${esc(channelLabel(a.sharedCommunicationChannel))}</div>`:''}${me.role==='company'?`<details><summary>${esc(tr('Perfil compartido en la postulación','Profile shared in application'))}</summary><p>${esc(Object.values(a.profile||{}).filter(v=>typeof v==='string'&&v).join('\n'))}</p><p>${esc(tr('Ajustes autorizados:','Authorized accommodations:'))} ${esc(a.sharedAdjustments||tr('Ninguno','None'))}</p></details>`:''}${a.status!=='withdrawn'?`<form data-action="app-status" data-id="${esc(a.id)}"><label>${esc(tr('Cambiar estado','Change status'))}<select name="status">${(me.role==='candidate'?[['withdrawn',tr('Retirar postulación','Withdraw application')]]:[['reviewing',tr('En revisión','In review')],['accepted',tr('Aceptar','Accept')],['rejected',tr('No seleccionada','Not selected')]]).map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join('')}</select></label><button>${esc(tr('Confirmar cambio','Confirm change'))}</button></form>`:''}<div class="actions"><a class="text" href="#messages" data-conversation="${esc(a.id)}">${esc(tr('Abrir conversación','Open conversation'))}${unread?` (${unread} ${unread===1?tr('nuevo','new'):tr('nuevos','new')})`:''} <span aria-hidden="true">→</span></a></div></article>`}).join('')||`<p>${esc(tr('No hay postulaciones.','No applications yet.'))}</p>`);
  }else{
   const reviews=await api('reviews');$('#content').innerHTML=`<h1>${esc(tr('Ayuda y revisión humana','Help & human review'))}</h1><p>${esc(tr('La solicitud llega a la bandeja del revisor de esta instalación. La respuesta depende de que el operador tenga personal asignado; no hay respuesta automática ni correo.','Your request goes to the reviewer queue on this instance. Response depends on assigned human staff; there is no automated reply or email.'))}</p><form class="panel" data-action="review">${area('body',tr('Solicitud, apelación o barrera encontrada','Request, appeal, or accessibility barrier found'),'',true,true)}<button>${esc(tr('Enviar solicitud','Submit request'))}</button></form>`+reviews.map(r=>`<article class="list-record"><h2>${esc(r.status==='pending'?tr('Pendiente','Pending'):tr('Resuelta','Resolved'))}</h2><p>${esc(tr('Referencia:','Reference:'))} ${esc(r.id)}\n${esc(r.body)}</p><p>${esc(r.resolution)}</p>${me.role==='reviewer'&&r.status==='pending'?`<form data-action="resolve" data-id="${esc(r.id)}">${area('resolution',tr('Respuesta del revisor','Reviewer response'),'',true,true)}<button>${esc(tr('Resolver','Resolve'))}</button></form>`:''}</article>`).join('')+glossaryHtml();
  }
  bindForms();DictationTool.attach($('#content'));
 }catch(e){say(e.message)}
}
function jobSpeechText(j){
 return isEn()
  ?`Opportunity: ${j.title} at ${j.company}. Location: ${j.city}, ${modeLabel(j.mode)} mode. Salary: ${j.salary}. Essential duties: ${j.functions}. Work environment: ${j.environment}. Skills: ${j.skills}. Available accommodations: ${j.conditions}.`
  :`Oportunidad: ${j.title} en ${j.company}. Ubicación: ${j.city}, modalidad ${j.mode}. Salario: ${j.salary}. Funciones esenciales: ${j.functions}. Entorno de trabajo: ${j.environment}. Competencias: ${j.skills}. Ajustes disponibles: ${j.conditions}.`;
}
function jobAudioButtonHtml(j){
 const active=SpeechTool.speaking&&SpeechTool.activeKey==='job:'+j.id;
 const lbl=active?tr('Detener lectura de ','Stop reading ')+j.title:tr('Escuchar vacante ','Listen to job ')+j.title;
 return `<button type="button" class="secondary job-audio" data-speak-job="${esc(j.id)}" aria-label="${esc(lbl)}" title="${esc(lbl)}" aria-pressed="${String(active)}">${active?AUDIO_STOP_SVG:AUDIO_PLAY_SVG}</button>`;
}
function syncJobAudioButtons(){
 document.querySelectorAll('[data-speak-job]').forEach(btn=>{
  const id=btn.dataset.speakJob,j=jobs.find(item=>item.id===id);
  const active=SpeechTool.speaking&&SpeechTool.activeKey==='job:'+id;
  const lbl=active?tr('Detener lectura de ','Stop reading ')+(j?.title||''):tr('Escuchar vacante ','Listen to job ')+(j?.title||'');
  btn.setAttribute('aria-pressed',String(active));
  btn.setAttribute('aria-label',lbl.trim());btn.title=lbl.trim();
  btn.innerHTML=active?AUDIO_STOP_SVG:AUDIO_PLAY_SVG;
 });
}
SpeechTool.listeners.add(syncJobAudioButtons);
function bindJobAudioButtons(root=document){
 root.querySelectorAll('[data-speak-job]').forEach(btn=>btn.onclick=()=>{
  const id=btn.dataset.speakJob,j=jobs.find(item=>item.id===id);if(!j)return;
  if(SpeechTool.speaking&&SpeechTool.activeKey==='job:'+id){SpeechTool.stop();say(tr('Lectura detenida.','Speech stopped.'));return}
  SpeechTool.speak(jobSpeechText(j),null,'job:'+id);
 });
}
let opportunityTrigger=null;
function openOpportunity(id){
 const j=jobs.find(j=>j.id===id);if(!j)return;
 opportunityTrigger=document.activeElement;
 const shareable=(Array.isArray(me?.profile?.adjustmentItems)?me.profile.adjustmentItems:[]).filter(a=>a.visibility==='application');
 const customAdjustment=(me?.profile?.adjustments||'').trim();
 const commChannel=(me?.profile?.communicationChannel||'').trim();
 const adjustmentsBlock=shareable.length||customAdjustment||commChannel
  ?`<fieldset class="apply-adjustments"><legend>${esc(tr('Elige qué ajustes o preferencias de comunicación compartir','Choose which accommodations or communication preferences to share'))}</legend>${commChannel?`<label><input type="checkbox" name="shareChannel"><span><strong>${esc(tr('Compartir mi canal preferido de entrevista','Share my preferred interview channel'))}</strong><small>${esc(channelLabel(commChannel))}</small></span></label>`:''}${shareable.map(a=>`<label><input type="checkbox" name="shareItem" value="${esc(a.name)}"><span><strong>${esc(adjLabel(a.name))}</strong>${a.notes?`<small>${esc(a.notes)}</small>`:''}</span></label>`).join('')}${customAdjustment?`<label><input type="checkbox" name="shareCustom"><span><strong>${esc(tr('Compartir mi ajuste personalizado','Share my custom accommodation'))}</strong><small>${esc(customAdjustment)}</small></span></label>`:''}</fieldset>`
  :`<p class="help">${esc(tr('No tienes ajustes marcados para compartir. Tus ajustes privados permanecerán ocultos.','You have no accommodations marked for sharing. Your private accommodations will remain hidden.'))} <a href="#adjustments" id="opportunity-adjustments-link">${esc(tr('Configurar mis ajustes','Configure my accommodations'))}</a></p>`;
 const mediaBlock=j.mediaLink||j.mediaTranscript?`<h3>${esc(tr('Video en Lengua de Señas / Explicación accesible','Sign language video / Accessible explanation'))}</h3>${j.mediaLink?`<p><a href="${esc(j.mediaLink)}" target="_blank" rel="noopener noreferrer">${esc(tr('Abrir video accesible de la vacante','Open accessible job video'))} <span aria-hidden="true">↗</span></a></p>`:''}${j.mediaTranscript?`<details open><summary>${esc(tr('Transcripción / lectura clara','Transcript / plain-language summary'))}</summary><p style="white-space:pre-wrap">${esc(j.mediaTranscript)}</p></details>`:''}`:'';
 $('#opportunity-content').innerHTML=`<div class="opportunity-header"><div><span class="eyebrow">${esc(j.company)}</span><h2 id="opportunity-title" tabindex="-1">${esc(j.title)}</h2></div><button type="button" class="dialog-close secondary" data-close-opportunity aria-label="${esc(tr('Cerrar detalle de oportunidad','Close job details'))}"><span aria-hidden="true">✕</span></button></div><div class="speech-controls"><button type="button" class="secondary" id="read-opportunity">${AUDIO_PLAY_SVG} ${esc(tr('Escuchar esta vacante','Listen to this job'))}</button><button type="button" class="secondary" id="stop-opportunity-speech">${esc(tr('Detener voz','Stop speech'))}</button></div><p>${esc(j.city)} · ${esc(modeLabel(j.mode))}<br>${esc(j.salary)}</p><h3>${esc(tr('Funciones esenciales','Essential duties'))}</h3><p>${esc(j.functions)}</p><h3>${esc(tr('Entorno de trabajo','Work environment'))}</h3><p>${esc(j.environment)}</p><h3>${esc(tr('Competencias del puesto','Required skills'))}</h3><p>${esc(j.skills)}</p><h3>${esc(tr('Ajustes disponibles','Available accommodations'))}</h3><p>${esc(j.conditions.split(',').map(s=>adjLabel(s.trim())).join(', '))}</p>${mediaBlock}<p class="notice">${esc(tr('La afinidad compara competencias; no decide una contratación ni utiliza información médica.','Match compares skills; it does not make hiring decisions or use medical information.'))}</p>${me?.role==='candidate'&&j.active?`<form data-action="apply" data-id="${esc(j.id)}"><h3>${esc(tr('Antes de postular','Before applying'))}</h3><p>${esc(tr('Se compartirá una copia de tu perfil profesional. Tus ajustes y canal preferido solo se incluirán si los seleccionas.','A copy of your professional profile will be shared. Your accommodations and preferred channel are only included if you select them.'))}</p>${adjustmentsBlock}<div class="actions"><button>${esc(tr('Confirmar postulación','Confirm application'))}</button></div></form>`:!me?`<div class="actions"><a class="button-link" href="#login">${esc(tr('Iniciar sesión para postular','Sign in to apply'))}</a><a class="text" href="#register">${esc(tr('Crear mi cuenta','Create my account'))}</a></div>`:''}`;
 $('#opportunity').showModal();$('#opportunity-title').focus();
 $('#opportunity [data-close-opportunity]')?.addEventListener('click',()=>$('#opportunity').close());
 $('#opportunity-adjustments-link')?.addEventListener('click',()=>$('#opportunity').close());
 $('#read-opportunity')?.addEventListener('click',()=>SpeechTool.speak(jobSpeechText(j),null,'job:'+j.id));
 $('#stop-opportunity-speech')?.addEventListener('click',()=>{SpeechTool.stop();say(tr('Lectura detenida.','Speech stopped.'))});
 bindForms();
}
$('#close-opportunity').onclick=()=>$('#opportunity').close();
$('#opportunity').addEventListener('close',()=>{SpeechTool.stop();if(opportunityTrigger&&opportunityTrigger.isConnected)opportunityTrigger.focus();opportunityTrigger=null});
const handlers={
 async login(f){await api('login','POST',formData(f));me=await api('me');syncPreferencesFromAccount();history.pushState(null,'','#dashboard');await navigate();say(tr('Sesión iniciada.','Signed in.'))},
 async register(f){const {name,email,password,role,disabilityType}=formData(f);await api('register','POST',{name,email,password,role,disabilityType:role==='candidate'?(disabilityType||''):'',preferences:collectRegistrationPreferences(f)});me=await api('me');syncPreferencesFromAccount();history.pushState(null,'','#dashboard');await navigate();say(tr('Cuenta creada. Tus preferencias se guardaron en tu cuenta.','Account created. Your preferences were saved to your account.'))},
 async profile(f){await api('profile','PUT',{...me.profile,...formData(f)});me=await api('me');f.querySelector('.form-feedback')?.remove();const feedback=document.createElement('p');feedback.className='form-feedback';feedback.setAttribute('role','status');feedback.textContent=tr('Perfil guardado en el servidor.','Profile saved on the server.');f.append(feedback);say(tr('Perfil guardado en el servidor.','Profile saved on the server.'))},
 async adjustments(f){
  const fd=new FormData(f);
  const adjustmentItems=ADJUSTMENT_CATALOG.flatMap(([name],i)=>fd.has('enabled-'+i)?[{name,notes:(fd.get('notes-'+i)||'').trim(),visibility:fd.get('visibility-'+i)==='application'?'application':'private'}]:[]);
  const adjustments=(fd.get('adjustments')||'').trim();
  await api('profile','PUT',{...me.profile,adjustmentItems,adjustments});
  me=await api('me');
  f.querySelector('.form-feedback')?.remove();
  const feedback=document.createElement('p');feedback.className='form-feedback';feedback.setAttribute('role','status');
  feedback.textContent=tr('Ajustes guardados en el servidor. Solo se compartirán los que confirmes en cada postulación.','Accommodations saved on the server. Only those you confirm on each application will be shared.');
  f.querySelector('.panel').append(feedback);
  say(tr('Ajustes guardados en el servidor.','Accommodations saved on the server.'));
 },
 async job(f){const data=formData(f);data.conditions=collectConditions(f);await api('jobs','POST',data);history.pushState(null,'','#company');await navigate();say(tr('Vacante publicada.','Job posted.'))},
 async 'edit-job'(f){const data=formData(f);data.conditions=collectConditions(f);await api('jobs/'+f.dataset.id,'PUT',data);await render();say(tr('Vacante actualizada.','Job updated.'))},
 async apply(f){
  const selectedAdjustments=[...f.querySelectorAll('input[name="shareItem"]:checked')].map(el=>el.value);
  const shareCustomAdjustment=Boolean(f.elements.shareCustom?.checked);
  const shareCommunicationChannel=Boolean(f.elements.shareChannel?.checked);
  await api('applications','POST',{jobId:f.dataset.id,selectedAdjustments,shareCustomAdjustment,shareCommunicationChannel});
  say(tr('Postulación recibida por la empresa.','Application received by the company.'));f.querySelector('button').textContent=tr('Postulación registrada','Application submitted');f.querySelector('button').dataset.complete='true';
 },
 async 'app-status'(f){
  const nextLabel=f.elements.status.selectedOptions[0]?.textContent||tr('nuevo estado','new status');
  if(!(await askConfirm({title:tr('Confirmar cambio de estado','Confirm status change'),message:tr(`¿Deseas cambiar esta postulación a «${nextLabel}»?`,`Do you want to change this application to "${nextLabel}"?`),confirmLabel:tr('Sí, cambiar estado','Yes, change status'),cancelLabel:tr('Cancelar','Cancel')})))return;
  await api('applications/'+f.dataset.id,'PUT',formData(f));await render();say(tr('Estado actualizado.','Status updated.'));
 },
 async message(f){await api('messages','POST',{...formData(f),applicationId:f.dataset.id});await render();$('#conversation-content textarea')?.focus();say(tr('Mensaje entregado en la bandeja del destinatario.','Message delivered to the recipient inbox.'))},
 async review(f){await api('reviews','POST',formData(f));await render();say(tr('Solicitud recibida en el servidor.','Request received on the server.'))},
 async resolve(f){await api('reviews/'+f.dataset.id,'PUT',formData(f));await render();say(tr('Solicitud resuelta.','Request resolved.'))}
};
async function navigate(){SpeechTool.stop();DictationTool.stop();clearStatus();view=VALID_VIEWS.has(location.hash.slice(1))?location.hash.slice(1):(me?'dashboard':'home');if($('#opportunity').open)$('#opportunity').close();await render();applyPreferences();$('#content').focus()}
document.addEventListener('focusin',e=>{
 const status=$('#status');
 if(!status.contains(e.target))lastNonStatusFocus=e.target;
 if(status.hidden||status.contains(e.target))return;
 const a=status.getBoundingClientRect(),b=e.target.getBoundingClientRect();
 if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)clearStatus();
});
document.addEventListener('click',e=>{const link=e.target.closest('[data-conversation]');if(link)selectedConversation=link.dataset.conversation});
window.addEventListener('hashchange',navigate);
view=VALID_VIEWS.has(location.hash.slice(1))?location.hash.slice(1):'home';

// Accessibility Presets, Themes, Text Scale, Read Aloud & 11 Unique Granular Preferences (no duplicates)
function getAccessPresets(){
 return {
  'low-vision':{label:tr('Texto grande y contraste claro','Large text and light contrast'),desc:tr('Texto 125 %, contraste claro, enlaces subrayados y foco reforzado.','125% text, light contrast, underlined links, and strong focus.'),prefs:{theme:'contrast',contrast:true,textScale:'125',large:true,underlined:true,'strong-focus':true}},
  'colorblind':{label:tr('Colores y enlaces distinguibles','Distinct colors and links'),desc:tr('Paleta azul y ámbar, enlaces subrayados y foco reforzado.','Blue and amber palette, underlined links, and strong focus.'),prefs:{theme:'colorblind-safe',underlined:true,'strong-focus':true}},
  'deaf':{label:tr('Avisos visibles y lectura clara','Visible alerts and clear reading'),desc:tr('Avisos visuales reforzados, tipografía sencilla, más espacio y enlaces subrayados.','Stronger visual alerts, simple font, extra spacing, and underlined links.'),prefs:{'simple-font':true,spaced:true,'left-aligned':true,underlined:true,'strong-focus':true}},
  'photophobia':{label:tr('Pantalla oscura y quieta','Dark and still display'),desc:tr('Contraste oscuro, menos movimiento y sin adornos.','Dark contrast, less motion, and no decorations.'),prefs:{theme:'dark-contrast','reduce-motion':true,'hide-decorations':true}},
  'dyslexia':{label:tr('Lectura cómoda','Comfortable reading'),desc:tr('Fondo cálido, tipografía sencilla, más espaciado, líneas cortas y guía de lectura.','Warm background, simple font, extra spacing, short lines, and reading guide.'),prefs:{theme:'warm-theme','simple-font':true,spaced:true,'left-aligned':true,'short-lines':true,'reading-guide':true}},
  'easy-read':{label:tr('Sin distracciones','Fewer distractions'),desc:tr('Oculta adornos, acorta líneas, muestra guía de lectura y reduce movimiento.','Hides decorations, shortens lines, shows a reading guide, and reduces motion.'),prefs:{'simple-font':true,spaced:true,'short-lines':true,'left-aligned':true,'hide-decorations':true,'reduce-motion':true,'easy-read':true,'reading-guide':true}},
  'motor':{label:tr('Controles grandes y foco visible','Large controls and visible focus'),desc:tr('Botones de 54 px, foco reforzado y menos movimiento.','54px buttons, stronger focus, and less motion.'),prefs:{'strong-focus':true,'large-targets':true,'reduce-motion':true}},
  'senior':{label:tr('Texto muy grande','Extra-large text'),desc:tr('Texto 150 %, botones de 54 px, más espaciado y enlaces subrayados.','150% text, 54px buttons, extra spacing, and underlined links.'),prefs:{textScale:'150',large:true,'large-targets':true,spaced:true,underlined:true,'simple-font':true,'strong-focus':true}}
 };
}
function getPreferenceGroups(){
 return [
  [tr('Lectura y comprensión','Reading & comprehension'),[
   ['spaced',tr('Más espaciado','Extra spacing'),tr('Aumenta el espacio entre líneas, letras, palabras y párrafos.','Increases spacing between lines, letters, words, and paragraphs.')],
   ['simple-font',tr('Tipografía sencilla','Simple font'),tr('Cambia la fuente a Arial, de trazos uniformes y legibles.','Switches to Arial for clean, uniform letter shapes.')],
   ['left-aligned',tr('Alinear a la izquierda','Left-align text'),tr('Alinea los bloques de texto al margen izquierdo.','Aligns text blocks to the left margin.')],
   ['short-lines',tr('Líneas cortas','Short line length'),tr('Limita párrafos a ~60 caracteres para seguir mejor cada renglón.','Limits paragraphs to ~60 characters for easier line tracking.')],
   ['reading-guide',tr('Guía de lectura horizontal','Horizontal reading guide'),tr('Muestra una franja visual suave que sigue el foco o puntero para no perder el renglón.','Displays a soft horizontal guide following focus or pointer to keep your line.')],
   ['easy-read',tr('Modo lectura fácil / sin distracciones','Easy-read / distraction-free mode'),tr('Oculta paneles promocionales y deja columnas limpias con más espacio.','Hides promotional panels and keeps clean, spacious columns.')]
  ]],
  [tr('Visibilidad y orientación','Visibility & orientation'),[
   ['underlined',tr('Subrayar enlaces','Underline links'),tr('Muestra todos los enlaces subrayados sin depender solo del color.','Underlines all links so they never rely on color alone.')],
   ['strong-focus',tr('Foco reforzado','Strong focus outline'),tr('Hace más visible el contorno del elemento activo al usar teclado.','Makes the active keyboard focus outline thicker and easier to spot.')],
   ['large-targets',tr('Objetivos táctiles extra grandes','Extra-large touch targets'),tr('Amplía botones, casillas y enlaces a 54 px con más separación para precisión motriz.','Enlarges buttons, checkboxes, and links to 54 px with extra spacing for motor precision.')]
  ]],
  [tr('Movimiento y distracciones','Motion & distractions'),[
   ['hide-decorations',tr('Ocultar adornos','Hide decorative visuals'),tr('Oculta ilustraciones decorativas sin quitar información útil.','Hides decorative artwork without removing useful content.')],
   ['reduce-motion',tr('Reducir movimiento','Reduce motion'),tr('Desactiva animaciones y transiciones.','Turns off animations and transitions.')]
  ]]
 ];
}
function loadGuestPreferences(){try{const saved=JSON.parse(localStorage.getItem('tsb-platform-guest-visual')||'{}');return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}}catch{return {}}}
function resetGuestPreferences(){visual={lang:currentLang};activePresetId='';try{localStorage.removeItem('tsb-platform-guest-visual');localStorage.setItem('tsb-platform-guest-lang',currentLang)}catch{}applyStaticI18n();applyPreferences()}
let visual=loadGuestPreferences();
if(typeof visual!=='object'||Array.isArray(visual))visual={};
let activePresetId=typeof visual.preset==='string'&&Object.hasOwn(getAccessPresets(),visual.preset)?visual.preset:'';
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
const THEME_CLASSES=['contrast','dark-contrast','warm-theme','colorblind-safe'];
const GRANULAR_PREFERENCES=getPreferenceGroups().flatMap(([,items])=>items.map(([key])=>key));
function previewFrameSource(){
 const baseHref=location.origin&&location.origin!=='null'?`<base href="${esc(location.origin+'/')}">`:'';
 return `<!doctype html><html lang="${currentLang}"><head><meta charset="utf-8">${baseHref}<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tr('Muestra de ajustes de accesibilidad','Accessibility settings sample'))}</title><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/accessibility.css"><link rel="stylesheet" href="/platform.css"><style>
 body{min-width:0}.preview-main{padding:18px!important;min-height:0!important}.preview-main .hero{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:16px;margin:0 0 12px}.preview-main .hero h1{font-size:1.5rem;margin:0 0 8px}.preview-main .hero p{margin:0}.preview-main .hero-art{display:grid;flex:none;width:52px;height:52px;border-radius:50%;background:#d8e9df;border:2px solid #17614f}.preview-main .hero-art:before{content:'✦';display:grid;place-items:center;width:100%;height:100%;font-size:27px;color:#17614f}.preview-main .results-layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(130px,1fr);gap:12px}.preview-main .job,.preview-main .rail-card{margin:0;padding:14px}.preview-main .job h2{margin:0 0 8px}.preview-main .demo-copy{text-align:center;max-width:none}.preview-main .demo-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px}.preview-main #status{position:static;transform:none;display:block;max-width:none;margin:12px 0 0;box-shadow:none}.preview-main .demo-motion{display:flex;align-items:center;gap:12px;margin-top:12px}.preview-main .demo-motion span{display:inline-block;animation:previewMove 1.5s ease-in-out infinite alternate}@keyframes previewMove{to{transform:translateX(22px)}}body.dark-contrast .preview-main .hero-art{background:#203830;border-color:#7ee3bd}body.dark-contrast .preview-main .hero-art:before{color:#7ee3bd}
 @media(max-width:480px){.preview-main{display:flex;flex-direction:column;padding:6px!important}.preview-main .hero{padding:8px;margin-bottom:6px}.preview-main .hero h1{font-size:1rem!important;line-height:1.3;margin:0}.preview-main .hero p{display:none}.preview-main .hero-art{width:24px;height:24px}.preview-main .hero-art:before{font-size:13px}.preview-main .results-layout{grid-template-columns:1fr;order:1}.preview-main .rail{display:block}.preview-main .demo-wide-copy{order:2}.preview-main .job{display:flex;flex-direction:column;padding:8px}.preview-main .rail-card{padding:10px}.preview-main .job h2{font-size:1rem;line-height:1.2;margin:0 0 4px}.preview-main .job .demo-actions{order:1;gap:4px;margin:4px 0}.preview-main .job .demo-copy{order:2}.preview-main .job #status{order:3}.preview-main .job .demo-motion{order:4}.preview-main .job .demo-actions :is(a,button){padding:5px 7px;font-size:.8rem}}
 </style></head><body><div id="reading-guide-bar" aria-hidden="true"></div><main class="preview-main" aria-label="${esc(tr('Contenido de muestra','Sample content'))}"><section class="hero"><div><h1>${esc(tr('Una oportunidad para ti','An opportunity for you'))}</h1><p>${esc(tr('Prueba cómo se presenta el contenido.','See how the content is presented.'))}</p></div><div class="hero-art" aria-hidden="true"></div></section><p class="demo-wide-copy">${esc(tr('Esta línea de ejemplo ocupa el ancho de la página para que puedas comparar su longitud, alineación y espaciado al activar cada ajuste de lectura.','This sample line spans the page so you can compare its length, alignment, and spacing as you change reading settings.'))}</p><div class="results-layout"><article class="job"><h2>${esc(tr('Analista de soporte','Support analyst'))}</h2><p class="demo-copy">${esc(tr('Lee esta oportunidad con calma. Comprueba el espaciado, la longitud de línea, la tipografía y la alineación del texto antes de guardar tus preferencias.','Read this opportunity at your pace. Check the spacing, line length, font, and text alignment before saving your preferences.'))}</p><div class="demo-actions"><a class="button-link secondary" data-preview-link href="#ejemplo">${esc(tr('Ejemplo de enlace','Sample link'))}</a><button type="button">${esc(tr('Probar foco','Try focus'))}</button></div><div id="status">${esc(tr('Aviso visible de ejemplo','Sample visual alert'))}</div><p class="demo-motion"><span aria-hidden="true">●</span>${esc(tr('Movimiento de ejemplo','Sample movement'))}</p></article><aside class="rail" aria-label="${esc(tr('Panel secundario de muestra','Sample secondary panel'))}"><div class="rail-card"><strong>${esc(tr('Panel secundario','Secondary panel'))}</strong><p>${esc(tr('Se oculta en lectura fácil.','Hidden in easy-read mode.'))}</p></div></aside></div></main></body></html>`;
}
function preferencePreviewHtml(id,title,level=3){
 const heading=id==='registration-preview'?tr('Vista previa','Preview'):title;
 return `<div class="preference-preview"><div class="preview-header"><h${level}>${esc(heading)}</h${level}><button type="button" class="secondary preview-toggle" data-toggle-preview="${id}" aria-expanded="true" aria-controls="${id}">${esc(tr('Ocultar vista previa','Hide preview'))}</button></div><p class="help">${esc(tr('Los cambios se muestran aquí. Usa Tab para probar el foco y desplázate dentro para ver más.','Changes appear here. Use Tab to check focus and scroll inside to see more.'))}</p><iframe id="${id}" title="${esc(title)}"></iframe></div>`;
}
function mountPreferencePreview(frame,getPrefs){
 if(!frame)return;
 const doc=frame.contentDocument;
 if(doc&&(!doc.body||!doc.body.querySelector('.results-layout')||doc.documentElement.lang!==currentLang)){
  try{
   doc.open();doc.write(previewFrameSource());doc.close();
   doc.querySelectorAll('link[rel="stylesheet"]').forEach(link=>link.addEventListener('load',()=>updatePreferencePreview(frame,getPrefs()),{once:true}));
  }catch{
   frame.srcdoc=previewFrameSource();
  }
 }
 updatePreferencePreview(frame,getPrefs());
}
function bindPreviewToggles(root=document){
 root.querySelectorAll('[data-toggle-preview]').forEach(btn=>{
  if(btn.dataset.bound==='true')return;
  btn.dataset.bound='true';
  btn.onclick=()=>{
   const frame=document.getElementById(btn.dataset.togglePreview);if(!frame)return;
   const nextHidden=!frame.hidden;
   frame.hidden=nextHidden;
   btn.setAttribute('aria-expanded',String(!nextHidden));
   btn.textContent=nextHidden?tr('Mostrar vista previa','Show preview'):tr('Ocultar vista previa','Hide preview');
   btn.closest('.preference-preview')?.classList.toggle('is-collapsed',nextHidden);
  };
 });
}
function updatePreferencePreview(frame,prefs){
 if(!frame)return;
 const theme=prefs.theme||(prefs.contrast?'contrast':'default'),scale=String(prefs.textScale||(prefs.large?'125':'100'));
 frame.dataset.theme=theme;frame.dataset.scale=scale;
 const doc=frame.contentDocument,body=doc?.body;
 if(!body||!body.querySelector('.results-layout')){
  if(doc&&frame.dataset.mounting!=='true'){
   frame.dataset.mounting='true';
   try{doc.open();doc.write(previewFrameSource());doc.close()}catch{}
   frame.dataset.mounting='';
  }
  const retryBody=frame.contentDocument?.body;
  if(!retryBody||!retryBody.querySelector('.results-layout'))return;
 }
 const activeDoc=frame.contentDocument,activeBody=activeDoc.body;
 activeBody.className=[theme!=='default'?theme:'',scale==='125'?'large':scale==='150'?'text-scale-150':'',...GRANULAR_PREFERENCES.filter(key=>prefs[key]===true||(key==='reduce-motion'&&systemMotion.matches)),prefs.preset==='deaf'?'preset-deaf':''].filter(Boolean).join(' ');
 activeDoc.documentElement.lang=currentLang;
 if(typeof initReadingGuide==='function')initReadingGuide(activeDoc);
 const sampleLink=activeBody.querySelector('[data-preview-link]');
 if(sampleLink)sampleLink.onclick=event=>event.preventDefault();
 if(frame.hidden)return;
 const registration=frame.id==='registration-preview';
 const limit=innerWidth<=900?Math.min(210,Math.max(160,innerHeight*.25)):(registration?Math.min(380,Math.max(340,innerHeight-410)):Math.min(460,Math.max(360,innerHeight-280)));
 frame.style.height=Math.min(Math.max(activeBody.scrollHeight+4,innerWidth<=900?160:340),limit)+'px';
}
function getDisabilityTypes(){
 return [
  ['',tr('Prefiero no indicarlo','Prefer not to say')],
  ['visual',tr('Visual (baja visión, ceguera o daltonismo)','Visual (low vision, blindness, or colorblindness)')],
  ['auditiva',tr('Auditiva (persona sorda o hipoacusia)','Hearing (deaf or hard of hearing)')],
  ['motriz',tr('Física o motriz','Physical or motor')],
  ['intelectual',tr('Intelectual o cognitiva','Intellectual or cognitive')],
  ['psicosocial',tr('Psicosocial o neurodivergente (TDAH, TEA, etc.)','Psychosocial or neurodivergent (ADHD, autism, etc.)')],
  ['habla',tr('Del habla o comunicación','Speech or communication')],
  ['multiple',tr('Múltiple','Multiple')],
  ['otra',tr('Otra','Other')]
 ];
}
function disabilityFieldHtml(selected=''){
 return `<label class="field full" id="register-disability-field"><span>${esc(tr('Tipo de discapacidad (opcional y privado)','Type of disability (optional and private)'))}</span><select name="disabilityType">${getDisabilityTypes().map(([v,lbl])=>`<option value="${esc(v)}" ${selected===v?'selected':''}>${esc(lbl)}</option>`).join('')}</select><small class="help">${esc(tr('Dato opcional para adaptar mejor tu experiencia. Nunca se comparte con las empresas.','Optional information to better tailor your experience. Never shared with employers.'))}</small></label>`;
}
function registrationPreferencesHtml(){
 const theme=visual.theme||(visual.contrast?'contrast':'default'),scale=String(visual.textScale||(visual.large?'125':'100'));
 const themes=[['default',tr('Predeterminado','Default')],['contrast',tr('Contraste claro','Light contrast')],['dark-contrast',tr('Contraste oscuro','Dark contrast')],['warm-theme',tr('Fondo cálido','Warm background')],['colorblind-safe',tr('Azul y ámbar','Blue and amber')]];
 const presets=Object.entries(getAccessPresets()).map(([id,p])=>`<button type="button" class="preset-btn" data-reg-preset="${id}" aria-pressed="${String(activePresetId===id)}"><span class="preset-title">${esc(p.label)}</span><small>${esc(p.desc)}</small></button>`).join('');
 const groups=getPreferenceGroups().map(([legend,items])=>`<fieldset class="registration-preference-group"><legend>${esc(legend)}</legend><div class="registration-preference-checks">${items.map(([key,label,desc])=>`<label><input type="checkbox" name="pref-${key}" ${visual[key]===true?'checked':''}><span><strong>${esc(label)}</strong><small>${esc(desc)}</small></span></label>`).join('')}</div></fieldset>`).join('');
 return `<fieldset class="registration-preferences"><legend>${esc(tr('Cómo prefieres usar la plataforma (opcional)','How you prefer to use the platform (optional)'))}</legend><div class="registration-layout"><div class="registration-primary-controls"><p class="help">${esc(tr('Elige funciones que te sirvan y combínalas. No necesitas indicar un diagnóstico. Puedes cambiarlas después en «Ajustes de accesibilidad»; no se comparten con empresas.','Choose and combine features that help you. You do not need to disclose a diagnosis. You can change them later in “Accessibility settings”; employers cannot see them.'))}</p><details class="registration-quick-presets"><summary>${esc(tr('Opciones rápidas (opcional)','Quick combinations (optional)'))}</summary><div class="access-presets" role="group" aria-label="${esc(tr('Opciones rápidas','Quick combinations'))}">${presets}</div></details><div class="registration-preference-grid"><label>${esc(tr('Tema visual','Visual theme'))}<select name="prefTheme">${themes.map(([value,label])=>`<option value="${value}" ${theme===value?'selected':''}>${esc(label)}</option>`).join('')}</select></label><label>${esc(tr('Tamaño de texto','Text size'))}<select name="prefScale"><option value="100" ${scale==='100'?'selected':''}>100 %</option><option value="125" ${scale==='125'?'selected':''}>125 %</option><option value="150" ${scale==='150'?'selected':''}>150 %</option></select></label></div></div><div class="registration-preview-column">${preferencePreviewHtml('registration-preview',tr('Vista previa de tus opciones','Preview of your options'),2)}<p id="registration-preview-summary" class="help" role="status"></p></div><div class="registration-granular-controls">${groups}</div></div></fieldset>`;
}
function applyRegistrationPreferencesToForm(f,prefs){
 const theme=prefs.theme||(prefs.contrast?'contrast':'default'),scale=String(prefs.textScale||(prefs.large?'125':'100'));
 f.elements.prefTheme.value=theme;
 f.elements.prefScale.value=['100','125','150'].includes(scale)?scale:'100';
 for(const key of GRANULAR_PREFERENCES)f.elements['pref-'+key].checked=prefs[key]===true;
 f.dataset.activePreset=typeof prefs.preset==='string'&&Object.hasOwn(getAccessPresets(),prefs.preset)?prefs.preset:'';
 f.querySelectorAll('[data-reg-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.regPreset===f.dataset.activePreset)));
}
function collectRegistrationPreferences(f){
 const next={lang:currentLang};
 const theme=f.elements.prefTheme.value,scale=f.elements.prefScale.value;
 if(theme!=='default')next.theme=theme;
 if(theme==='contrast')next.contrast=true;
 if(scale!=='100'){next.textScale=scale;next.large=true}
 if(f.dataset.activePreset&&Object.hasOwn(getAccessPresets(),f.dataset.activePreset))next.preset=f.dataset.activePreset;
 for(const key of GRANULAR_PREFERENCES)if(f.elements['pref-'+key].checked)next[key]=true;
 return next;
}
function bindRegistrationPreferences(){
 const f=$('form[data-action="register"]');if(!f)return;
 f.dataset.activePreset=activePresetId||'';
 const syncRoleDisability=()=>{
  const box=$('#register-disability-field');if(!box)return;
  const isCandidate=(f.elements.role?.value||'candidate')==='candidate';
  box.hidden=!isCandidate;
  if(!isCandidate&&f.elements.disabilityType)f.elements.disabilityType.value='';
 };
 f.elements.role?.addEventListener('change',syncRoleDisability);
 syncRoleDisability();
 const preview=$('#registration-preview'),summary=$('#registration-preview-summary');
 const update=()=>{
  const prefs=collectRegistrationPreferences(f);
  updatePreferencePreview(preview,prefs);
  const count=GRANULAR_PREFERENCES.filter(key=>prefs[key]).length;
  summary.textContent=tr(`Vista previa actualizada: ${count} ajustes individuales activos.`,`Preview updated: ${count} individual settings enabled.`);
 };
 f.querySelectorAll('.registration-preferences input,.registration-preferences select').forEach(el=>el.addEventListener('change',()=>{
  f.dataset.activePreset='';
  f.querySelectorAll('[data-reg-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));
  update();
 }));
 f.querySelectorAll('[data-reg-preset]').forEach(btn=>btn.onclick=()=>{
  const id=btn.dataset.regPreset,preset=getAccessPresets()[id];if(!preset)return;
  if(f.dataset.activePreset===id)applyRegistrationPreferencesToForm(f,{});
  else applyRegistrationPreferencesToForm(f,{...preset.prefs,preset:id});
  update();
 });
 bindPreviewToggles(f);
 preview.addEventListener('load',update);
 mountPreferencePreview(preview,()=>collectRegistrationPreferences(f));
}
function renderPreferencesView(){
 $('#content').innerHTML=heading(tr('A tu manera','Your way'),tr('Ajustes de accesibilidad','Accessibility settings'),tr('Estas preferencias solo cambian cómo ves y usas este sitio. No se comparten con las empresas ni son ajustes para el puesto de trabajo.','These preferences only change how you see and use this site. They are not shared with employers or workplace accommodations.'))+`
 <section id="access-panel" aria-labelledby="access-title"><div class="access-inner"><div class="access-heading"><div><h2 id="access-title">${esc(tr('Opciones disponibles','Available options'))}</h2><p id="access-description">${esc(me?tr('Los cambios se guardan solo en tu cuenta y se aplican al iniciar sesión.','Changes are saved only to your account and apply when you sign in.'):tr('Puedes adaptar la página antes de crear una cuenta. Los cambios se guardan en este navegador.','You can adapt the page before creating an account. Changes are saved in this browser.'))}</p></div></div>
 <div class="access-body"><div class="preferences-layout"><div class="preferences-controls"><h3 id="access-presets-heading" class="access-section-title">${esc(tr('Opciones rápidas','Quick options'))}</h3><div id="access-presets" class="access-presets" role="group" aria-labelledby="access-presets-heading"></div><div id="access-quick-controls" class="access-quick-controls"></div><div id="preference-options" class="access-groups"></div></div><div class="preferences-preview-column">${preferencePreviewHtml('settings-preview',tr('Vista previa de tus preferencias','Preview of your preferences'))}</div></div><div class="access-footer"><p>${esc(tr('También puedes usar el zoom y las herramientas de accesibilidad de tu navegador.','You can also use your browser zoom and built-in accessibility tools.'))}</p><div class="access-footer-actions"><button id="open-aac-tool" class="secondary" type="button">${esc(tr('Comunicador Texto a Voz','Text-to-Speech Communicator'))}</button><button id="open-a11y-help" class="secondary" type="button">${esc(tr('Guía de teclado y glosario','Keyboard guide & glossary'))}</button><button id="reset-preferences" class="secondary" type="button">${esc(tr('Restablecer preferencias','Reset preferences'))}</button></div></div></div></div></section>`;
 bindPreviewToggles($('#access-panel'));
 const settingsPreview=$('#settings-preview');
 settingsPreview.addEventListener('load',()=>updatePreferencePreview(settingsPreview,visual));
 mountPreferencePreview(settingsPreview,()=>visual);
 renderPreferenceControls();applyPreferences();
}
function renderPreferenceSurface({presetsEl,quickEl,optionsEl,presetAttr,prefAttr,themeId,scaleId,readId,stopId,rateId,voiceId,aacId,helpId,resetId}){
 if(!presetsEl||!quickEl||!optionsEl)return;
 const presets=getAccessPresets();
 presetsEl.innerHTML=Object.entries(presets).map(([id,p])=>`<button type="button" class="preset-btn" ${presetAttr}="${id}" aria-pressed="${String(activePresetId===id)}"><span class="preset-title">${esc(p.label)}</span><small>${esc(p.desc)}</small></button>`).join('');
 quickEl.innerHTML=`<label class="field"><span>${esc(tr('Tema visual','Visual theme'))}</span><select id="${themeId}"><option value="default">${esc(tr('Predeterminado','Default'))}</option><option value="contrast">${esc(tr('Alto contraste claro','Light high contrast'))}</option><option value="dark-contrast">${esc(tr('Alto contraste oscuro','Dark high contrast'))}</option><option value="warm-theme">${esc(tr('Fondo cálido / sepia','Warm / sepia background'))}</option><option value="colorblind-safe">${esc(tr('Paleta azul y ámbar','Blue and amber palette'))}</option></select></label><label class="field"><span>${esc(tr('Tamaño de texto','Text size'))}</span><select id="${scaleId}"><option value="100">${esc(tr('Normal (100 %)','Normal (100%)'))}</option><option value="125">${esc(tr('Grande (125 %)','Large (125%)'))}</option><option value="150">${esc(tr('Muy grande (150 %)','Extra large (150%)'))}</option></select></label><div class="field"><span>${esc(tr('Lectura en voz alta','Read aloud'))}</span><div class="speech-controls"><button type="button" class="secondary" id="${readId}">${esc(tr('Escuchar pantalla','Listen to page'))}</button><button type="button" class="secondary" id="${stopId}">${esc(tr('Detener','Stop'))}</button><label class="sr-only" for="${rateId}">${esc(tr('Velocidad de lectura','Reading speed'))}</label><select id="${rateId}" aria-label="${esc(tr('Velocidad de lectura en voz alta','Read-aloud speed'))}"><option value="0.8" ${SpeechTool.rate===0.8?'selected':''}>0.8x</option><option value="1" ${SpeechTool.rate===1?'selected':''}>1x</option><option value="1.25" ${SpeechTool.rate===1.25?'selected':''}>1.25x</option><option value="1.5" ${SpeechTool.rate===1.5?'selected':''}>1.5x</option></select></div><label class="speech-voice-label" for="${voiceId}"><span>${esc(tr('Tipo de voz','Voice type'))}</span><select id="${voiceId}" class="speech-voice-select">${SpeechTool.voiceOptionsHtml()}</select></label></div>`;
 optionsEl.innerHTML=getPreferenceGroups().map(([legend,items])=>`<fieldset class="access-group"><legend>${esc(legend)}</legend><div class="access-options">${items.map(([key,label,desc])=>`<label class="access-option"><input type="checkbox" ${prefAttr}="${key}"><span><strong>${esc(label)}</strong><small>${esc(desc)}</small></span></label>`).join('')}</div></fieldset>`).join('');
 $('#'+readId).onclick=()=>SpeechTool.speak($('#content')?.innerText||'');
 $('#'+stopId).onclick=()=>{SpeechTool.stop();say(tr('Lectura en voz alta detenida.','Read aloud stopped.'))};
 $('#'+rateId).onchange=e=>{SpeechTool.rate=Number(e.target.value)||1;document.querySelectorAll('#speech-rate,#drawer-speech-rate').forEach(s=>s.value=String(SpeechTool.rate));say(tr(`Velocidad de lectura ajustada a ${SpeechTool.rate}x.`,`Reading speed set to ${SpeechTool.rate}x.`))};
 $('#'+voiceId).onchange=e=>{SpeechTool.setVoice(e.target.value);say(`${tr('Tipo de voz','Voice type')}: ${e.target.selectedOptions[0]?.textContent||tr('Voz predeterminada','Default voice')}.`)};
 presetsEl.querySelectorAll(`[${presetAttr}]`).forEach(btn=>btn.onclick=()=>{
  const id=btn.getAttribute(presetAttr),preset=getAccessPresets()[id];if(!preset)return;
  if(activePresetId===id){
   activePresetId='';
   visual={lang:currentLang};
   savePreferences(tr(`Perfil «${preset.label}» desactivado.`,`Profile "${preset.label}" disabled.`));
   return;
  }
  activePresetId=id;
  if(id==='deaf')SpeechTool.stop();
  visual={...preset.prefs,preset:id,lang:currentLang};
  savePreferences(tr(`Perfil rápido «${preset.label}» aplicado.`,`Quick preset "${preset.label}" applied.`));
 });
 $('#'+themeId).onchange=e=>{
  const val=e.target.value;activePresetId='';delete visual.preset;
  visual.theme=val;visual.contrast=val==='contrast';
  savePreferences(`${tr('Tema visual','Visual theme')}: ${e.target.selectedOptions[0].textContent}.`);
 };
 $('#'+scaleId).onchange=e=>{
  const val=e.target.value;activePresetId='';delete visual.preset;
  visual.textScale=val;visual.large=val!=='100';
  savePreferences(`${tr('Tamaño de texto','Text size')}: ${e.target.selectedOptions[0].textContent}.`);
 };
 optionsEl.querySelectorAll(`[${prefAttr}]`).forEach(el=>el.onchange=()=>{
  const key=el.getAttribute(prefAttr);activePresetId='';delete visual.preset;
  visual[key]=el.checked;
  const label=el.closest('label').querySelector('strong').textContent;
  savePreferences(`${label}: ${el.checked?tr('activado','enabled'):tr('desactivado','disabled')}.`);
 });
 if($('#'+aacId))$('#'+aacId).onclick=()=>openAacDialog(null);
 if($('#'+helpId))$('#'+helpId).onclick=()=>openA11yHelp();
 if($('#'+resetId))$('#'+resetId).onclick=()=>{activePresetId='';visual={lang:currentLang};savePreferences(tr('Preferencias restablecidas.','Preferences reset.'))};
}
function renderPreferenceControls(){
 renderPreferenceSurface({presetsEl:$('#access-presets'),quickEl:$('#access-quick-controls'),optionsEl:$('#preference-options'),presetAttr:'data-preset',prefAttr:'data-preference',themeId:'pref-theme',scaleId:'pref-scale',readId:'read-page-btn',stopId:'stop-page-speech',rateId:'speech-rate',voiceId:'speech-voice',aacId:'open-aac-tool',helpId:'open-a11y-help',resetId:'reset-preferences'});
 renderPreferenceSurface({presetsEl:$('#drawer-presets'),quickEl:$('#drawer-quick-controls'),optionsEl:$('#drawer-preference-options'),presetAttr:'data-drawer-preset',prefAttr:'data-drawer-preference',themeId:'drawer-theme',scaleId:'drawer-scale',readId:'drawer-read-page-btn',stopId:'drawer-stop-page-speech',rateId:'drawer-speech-rate',voiceId:'drawer-speech-voice',aacId:'drawer-aac-tool',helpId:'drawer-a11y-help',resetId:'drawer-reset-preferences'});
}
function applyPreferences(){
 const theme=visual.theme||(visual.contrast?'contrast':'default');
 const scale=String(visual.textScale||(visual.large?'125':'100'));
 updatePreferencePreview($('#settings-preview'),visual);
 for(const cls of THEME_CLASSES)document.body.classList.toggle(cls,cls===theme);
 document.body.classList.toggle('large',scale==='125');
 document.body.classList.toggle('text-scale-150',scale==='150');
 document.body.classList.toggle('preset-deaf',activePresetId==='deaf');
 for(const key of GRANULAR_PREFERENCES){
  const system=key==='reduce-motion'&&systemMotion.matches;
  document.body.classList.toggle(key,system||visual[key]===true);
 }
 for(const sel of ['#pref-theme','#drawer-theme']){const el=$(sel);if(el)el.value=THEME_CLASSES.includes(theme)?theme:'default'}
 for(const sel of ['#pref-scale','#drawer-scale']){const el=$(sel);if(el)el.value=['100','125','150'].includes(scale)?scale:'100'}
 document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===activePresetId)));
 document.querySelectorAll('[data-drawer-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.drawerPreset===activePresetId)));
 for(const el of document.querySelectorAll('[data-preference],[data-drawer-preference]')){
  const key=el.dataset.preference||el.dataset.drawerPreference;
  const system=key==='reduce-motion'&&systemMotion.matches;
  const checked=system||visual[key]===true;
  el.checked=checked;el.disabled=system;
  if(key==='reduce-motion')el.closest('label').querySelector('small').textContent=system?tr('Activado automáticamente por la preferencia de tu sistema operativo.','Automatically enabled by your operating system preference.'):tr('Desactiva animaciones y transiciones.','Turns off animations and transitions.');
 }
}
function syncPreferencesFromAccount(){
 if(me){
  visual=me.preferences&&typeof me.preferences==='object'&&!Array.isArray(me.preferences)?{...me.preferences}:{};
  activePresetId=typeof visual.preset==='string'&&Object.hasOwn(getAccessPresets(),visual.preset)?visual.preset:'';
  currentLang=visual.lang==='en'?'en':'es';
  applyStaticI18n();
  renderPreferenceControls();
  applyPreferences();
 }
}
async function setLanguage(lang){
 const next=lang==='en'?'en':'es';
 if(next===currentLang)return;
 SpeechTool.stop();DictationTool.stop();
 const regForm=view==='register'?$('form[data-action="register"]'):null;
 const regSnapshot=regForm?{name:regForm.elements.name?.value||'',email:regForm.elements.email?.value||'',password:regForm.elements.password?.value||'',role:regForm.elements.role?.value||'candidate',disabilityType:regForm.elements.disabilityType?.value||'',prefs:collectRegistrationPreferences(regForm)}:null;
 currentLang=next;
 visual.lang=next;
 if(!me){try{localStorage.setItem('tsb-platform-guest-lang',next);localStorage.setItem('tsb-platform-guest-visual',JSON.stringify(visual))}catch{}}
 applyStaticI18n();
 renderPreferenceControls();
 applyPreferences();
 if(me){try{await api('preferences','PUT',visual);me.preferences={...visual}}catch{}}
 await render();
 if(regSnapshot){
  const restored=$('form[data-action="register"]');
  if(restored){
   if(restored.elements.name)restored.elements.name.value=regSnapshot.name;
   if(restored.elements.email)restored.elements.email.value=regSnapshot.email;
   if(restored.elements.password)restored.elements.password.value=regSnapshot.password;
   if(restored.elements.role){restored.elements.role.value=regSnapshot.role;restored.elements.role.dispatchEvent(new Event('change'))}
   if(restored.elements.disabilityType&&regSnapshot.role==='candidate')restored.elements.disabilityType.value=regSnapshot.disabilityType;
   applyRegistrationPreferencesToForm(restored,regSnapshot.prefs);
   const preview=$('#registration-preview');
   const refresh=()=>updatePreferencePreview(preview,collectRegistrationPreferences(restored));
   preview?.addEventListener('load',refresh,{once:true});
   refresh();
  }
 }
 say(tr('Idioma cambiado a español.','Language switched to English.'));
}
document.querySelectorAll('[data-lang]').forEach(btn=>btn.onclick=()=>setLanguage(btn.dataset.lang));
systemMotion.addEventListener('change',applyPreferences);
let resizeFrame=0;
window.addEventListener('resize',()=>{
 if(resizeFrame)return;
 resizeFrame=requestAnimationFrame(()=>{
  resizeFrame=0;
  const f=$('form[data-action="register"]');
  if(f)updatePreferencePreview($('#registration-preview'),collectRegistrationPreferences(f));
  if($('#settings-preview'))updatePreferencePreview($('#settings-preview'),visual);
 });
});
let accessCloseTimer=null;
function setAccessDrawer(open,{restoreFocus=true}={}){
 const panel=$('#access-drawer'),btn=$('#access-button');if(!panel||!btn)return;
 if(accessCloseTimer){clearTimeout(accessCloseTimer);accessCloseTimer=null}
 const instant=document.body.classList.contains('reduce-motion')||systemMotion.matches;
 btn.setAttribute('aria-expanded',String(open));
 if(open){
  panel.classList.remove('is-closing');
  panel.hidden=false;panel.inert=false;
  void panel.offsetWidth;
  panel.classList.add('is-open');
  $('#access-drawer-title')?.focus();
 }else{
  panel.classList.remove('is-open');
  panel.inert=true;
  if(instant||panel.hidden){panel.classList.remove('is-closing');panel.hidden=true}
  else{panel.classList.add('is-closing');accessCloseTimer=setTimeout(()=>{panel.hidden=true;panel.classList.remove('is-closing');accessCloseTimer=null},180)}
  if(restoreFocus)btn.focus();
 }
}
if($('#access-drawer'))$('#access-drawer').inert=true;
$('#access-button')?.addEventListener('click',()=>setAccessDrawer($('#access-button').getAttribute('aria-expanded')!=='true'));
$('#close-access-drawer')?.addEventListener('click',()=>setAccessDrawer(false));
$('#drawer-open-preferences')?.addEventListener('click',()=>setAccessDrawer(false,{restoreFocus:false}));
$('#access-drawer')?.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setAccessDrawer(false)}});
$('#access-button')?.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#access-button').getAttribute('aria-expanded')==='true'){e.preventDefault();setAccessDrawer(false)}});
document.addEventListener('click',e=>{
 if($('#access-button')?.getAttribute('aria-expanded')!=='true')return;
 if(document.querySelector('dialog[open]'))return;
 if(e.target.closest('.access-widget')||e.target.closest('#status')||e.target.closest('dialog'))return;
 setAccessDrawer(false,{restoreFocus:false});
});
$('#skip-preferences')?.addEventListener('click',()=>{if(location.hash==='#preferences')$('#content').focus();else location.hash='#preferences'});
$('#footer-a11y-help').onclick=()=>openA11yHelp();
$('#back-to-top').onclick=e=>{e.preventDefault();window.scrollTo({top:0,behavior:document.body.classList.contains('reduce-motion')||systemMotion.matches?'auto':'smooth'});$('#content').focus()};
async function savePreferences(announcement){
 applyPreferences();
 let localSaved=false;
 if(!me){try{localStorage.setItem('tsb-platform-guest-visual',JSON.stringify({...visual,lang:currentLang}));localSaved=true}catch{}}
 let serverSaved=false;
 if(me){try{await api('preferences','PUT',visual);me.preferences={...visual};serverSaved=true}catch{}}
 const suffix=serverSaved
  ?tr('Preferencias guardadas en tu cuenta.','Preferences saved to your account.')
  :localSaved?tr('Preferencias guardadas en este navegador.','Preferences saved in this browser.')
  :tr('Preferencias aplicadas solo durante esta sesión.','Preferences applied for this session only.');
 say((announcement?announcement+' ':'')+suffix);
}
applyStaticI18n();
renderPreferenceControls();
applyPreferences();
Promise.all([api('me'),api('demo-accounts').catch(()=>[])]).then(([user,accounts])=>{me=user;demoAccounts=accounts;syncPreferencesFromAccount();if(!location.hash)view=me?'dashboard':'home';return render().then(applyPreferences)}).catch(e=>say(tr('No se pudo conectar al servidor: ','Could not connect to server: ')+e.message));
