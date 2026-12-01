'use strict';
// Lightweight Spanish / English i18n helper for TalentoSinBarreras.
let currentLang='es';
try{const savedLang=localStorage.getItem('tsb-platform-lang');if(savedLang==='en'||savedLang==='es')currentLang=savedLang}catch{}
const isEn=()=>currentLang==='en';
const tr=(es,en)=>currentLang==='en'?en:es;
const speechLang=()=>currentLang==='en'?'en-US':'es-ES';

const MODE_EN={Todas:'All',Remoto:'Remote','Híbrido':'Hybrid',Presencial:'On-site'};
const modeLabel=m=>isEn()?(MODE_EN[m]||m):m;

const ROLE_EN={candidate:'Candidate',company:'Company',reviewer:'Reviewer'};
const ROLE_ES={candidate:'Candidato',company:'Empresa',reviewer:'Revisor'};
const roleLabel=r=>isEn()?(ROLE_EN[r]||r):(ROLE_ES[r]||r);

const ADJUSTMENT_EN={
 'Comunicación escrita':['Written communication','Receive instructions and coordination 100% in text, with no mandatory phone calls.'],
 'Entrevista escrita o con apoyo de voz':['Written or voice-assisted interview','Join interviews via written chat, asynchronous text Q&A, or text-to-speech (AAC).'],
 'Subtítulos o intérprete de lengua de señas':['Live captions or sign language interpreter','Meetings and interviews with live captions or sign language interpreter (LSEC/ASL).'],
 'Inducción accesible':['Accessible onboarding','Step-by-step onboarding with captioned videos, transcripts, and clear written guides.'],
 'Documentos accesibles':['Accessible documents & tools','Software, documents, and workflows compatible with screen readers and keyboard navigation.'],
 'Pruebas técnicas accesibles':['Accessible technical assessments','Assessments without visual CAPTCHAs, in accessible formats and with fair time.'],
 'Acceso sin escalones':['Step-free access','Step-free entry route, ramp, circulation, or elevator access.'],
 'Baño adaptado':['Accessible restroom','Accessible and adapted restroom facilities on site.'],
 'Puesto ajustable':['Adjustable workstation','Adapt workstation height, layout, or ergonomic equipment.'],
 'Horarios flexibles':['Flexible schedule','Agree on start times, regular breaks, or flexible work distribution.']
};
const ADJUSTMENT_GROUP_EN={
 'Comunicación':'Communication',
 'Auditivo y lengua de señas':'Hearing & sign language',
 'Visual y lectura':'Vision & reading',
 'Físico y entorno':'Physical & environment',
 'Tiempo y concentración':'Time & focus'
};
const adjGroupLabel=g=>isEn()?(ADJUSTMENT_GROUP_EN[g]||g):g;
const adjLabel=n=>isEn()?(ADJUSTMENT_EN[n]?.[0]||n):n;
const adjDesc=(n,esDesc)=>isEn()?(ADJUSTMENT_EN[n]?.[1]||esDesc):esDesc;

const CHANNEL_EN={
 '':'No preference specified',
 'Solo comunicación escrita (chat y correo, sin llamadas telefónicas)':'Written communication only (chat & email, no phone calls)',
 'Videollamada escuchando con respuestas por chat escrito':'Video call listening with written chat responses',
 'Entrevista escrita asíncrona (preguntas y respuestas por texto)':'Asynchronous written interview (text Q&A)',
 'Comunicación con apoyo de texto a voz (CAA)':'Text-to-speech assisted communication (AAC)',
 'Entrevista con intérprete de Lengua de Señas (LSEC) o subtítulos en vivo':'Interview with sign language interpreter or live captions'
};
const channelLabel=c=>isEn()?(CHANNEL_EN[c]||c):(c||'Sin preferencia especificada');

function applyStaticI18n(){
 document.documentElement.lang=currentLang;
 const set=(sel,text)=>{const el=document.querySelector(sel);if(el)el.textContent=text};
 const setAttr=(sel,attr,val)=>{const el=document.querySelector(sel);if(el)el.setAttribute(attr,val)};
 set('.skip-links .skip:nth-child(1)',tr('Saltar al contenido','Skip to content'));
 set('.skip-links .skip:nth-child(2)',tr('Ir a preferencias de accesibilidad','Go to accessibility preferences'));
 set('.workspace',tr('MI ESPACIO DE OPORTUNIDADES','MY OPPORTUNITY SPACE'));
 set('.little-note strong',tr('Tu talento va primero','Your talent comes first'));
 set('.little-note p',tr('Tú decides qué compartir. Las oportunidades se conectan con tus habilidades.','You decide what to share. Opportunities match your skills.'));
 set('.version',tr('TalentoSinBarreras · Plataforma CSV','TalentoSinBarreras · CSV Platform'));
 set('.public-nav a[data-view="jobs"]',tr('Vacantes','Jobs'));
 set('.public-nav a[data-view="how"]',tr('Cómo funciona','How it works'));
 set('.public-nav a[data-view="company"]',tr('Para empresas','For companies'));
 setAttr('.public-nav','aria-label',tr('Navegación pública','Public navigation'));
 setAttr('aside nav','aria-label',tr('Navegación principal','Main navigation'));
 setAttr('.access-widget','aria-label',tr('Herramientas de accesibilidad','Accessibility tools'));
 set('.access-fab-label',tr('Accesibilidad','Accessibility'));
 set('.access-kicker',tr('A TU MANERA','YOUR WAY'));
 set('#access-title',tr('Preferencias de accesibilidad','Accessibility preferences'));
 set('#access-description',tr('Elige un perfil rápido o personaliza cada ajuste. Los cambios se guardan en este navegador y, si inicias sesión, en tu cuenta.','Pick a quick preset or customize each setting. Changes are saved in this browser and, when signed in, to your account.'));
 setAttr('#close-access','aria-label',tr('Cerrar preferencias de accesibilidad','Close accessibility preferences'));
 setAttr('#access-presets','aria-label',tr('Perfiles rápidos de accesibilidad','Quick accessibility presets'));
 set('.access-footer>p',tr('También puedes usar el zoom y las herramientas de accesibilidad de tu navegador.','You can also use your browser zoom and built-in accessibility tools.'));
 const aacBtn=document.querySelector('#open-aac-tool');
 if(aacBtn)aacBtn.innerHTML='<span aria-hidden="true">💬</span> '+tr('Comunicador Texto a Voz','Text-to-Speech Communicator');
 const helpBtn=document.querySelector('#open-a11y-help');
 if(helpBtn)helpBtn.innerHTML='<span aria-hidden="true">⌨</span> '+tr('Guía de teclado y glosario','Keyboard guide & glossary');
 set('#reset-preferences',tr('Restablecer preferencias','Reset preferences'));
 set('footer>span',tr('Los registros se guardan en el servidor. Tú decides qué ajustes compartir. Los mensajes se entregan dentro del portal.','Records are saved on the server. You decide which accommodations to share. Messages are delivered inside the portal.'));
 set('#footer-a11y-help',tr('Guía de teclado y glosario','Keyboard guide & glossary'));
 const topLink=document.querySelector('#back-to-top');
 if(topLink)topLink.innerHTML=tr('Volver arriba','Back to top')+' <span aria-hidden="true">↑</span>';
 set('footer a[href="/demo/"]',tr('Demostración académica','Academic demo'));
 setAttr('#status','aria-label',tr('Aviso del sistema','System notice'));
 setAttr('#dismiss-status','aria-label',tr('Cerrar aviso','Dismiss notice'));
 set('#close-opportunity',tr('Cerrar','Close'));
 // AAC Dialog
 set('#aac-dialog .eyebrow',tr('Comunicación asistida (CAA)','Assistive communication (AAC)'));
 set('#aac-title',tr('Comunicador Texto a Voz','Text-to-Speech Communicator'));
 setAttr('#close-aac','aria-label',tr('Cerrar comunicador de voz','Close voice communicator'));
 set('#aac-dialog .help',tr('Escribe una frase o elige una respuesta frecuente para leerla en voz alta, copiarla o insertarla en tu mensaje.','Type a phrase or pick a saved phrase to speak aloud, copy, or insert into your message.'));
 set('#aac-dialog label.field>span',tr('Tu mensaje para hablar o copiar','Your message to speak or copy'));
 setAttr('#aac-input','placeholder',tr('Escribe lo que deseas comunicar...','Type what you want to communicate...'));
 const aacSpeak=document.querySelector('#aac-speak');
 if(aacSpeak)aacSpeak.innerHTML='<span aria-hidden="true">🔊</span> '+tr('Hablar en voz alta','Speak aloud');
 set('#aac-stop',tr('Detener voz','Stop speech'));
 set('#aac-insert',tr('Insertar en mi mensaje','Insert into message'));
 set('#aac-copy',tr('Copiar','Copy'));
 set('#aac-save-phrase',tr('Guardar frase','Save phrase'));
 set('#aac-dialog h3',tr('Frases frecuentes','Frequent phrases'));
 // Help Dialog
 set('#a11y-help-dialog .eyebrow',tr('Ayuda accesible','Accessible help'));
 set('#a11y-help-title',tr('Guía de teclado, voz y lenguaje claro','Keyboard, voice & plain-language guide'));
 setAttr('#close-a11y-help','aria-label',tr('Cerrar guía de accesibilidad','Close accessibility guide'));
 // Navbar language buttons
 document.querySelectorAll('[data-lang]').forEach(btn=>{
  btn.setAttribute('aria-pressed',String(btn.dataset.lang===currentLang));
 });
}
