'use strict';
// Information architecture: public discovery, dedicated authentication, role-specific workspace (ES/EN).
function getRoleMenus(){
 return {
  candidate:[
   ['dashboard',tr('Mi resumen','My overview'),'⌂'],
   ['jobs',tr('Explorar vacantes','Explore jobs'),'⌕'],
   ['applications',tr('Mis postulaciones','My applications'),'▤'],
   ['messages',tr('Mensajes','Messages'),'▱'],
   ['profile',tr('Perfil y currículum','Profile & resume'),'◉'],
   ['adjustments',tr('Ajustes privados','Private accommodations'),'☷'],
   ['preferences',tr('Ajustes de accesibilidad','Accessibility settings'),'◐'],
   ['reviews',tr('Ayuda y revisión','Help & review'),'♧']
  ],
  company:[
   ['dashboard',tr('Resumen de empresa','Company overview'),'⌂'],
   ['company',tr('Mis vacantes','My jobs'),'▤'],
   ['publish',tr('Publicar vacante','Post a job'),'＋'],
   ['applications',tr('Candidaturas recibidas','Applications received'),'◉'],
   ['messages',tr('Mensajes','Messages'),'▱'],
   ['profile',tr('Perfil de empresa','Company profile'),'☷'],
   ['preferences',tr('Ajustes de accesibilidad','Accessibility settings'),'◐'],
   ['reviews',tr('Ayuda','Help'),'♧']
  ],
  reviewer:[
   ['dashboard',tr('Resumen de revisión','Reviewer overview'),'⌂'],
   ['reviews',tr('Solicitudes de revisión','Review requests'),'♧'],
   ['profile',tr('Mi perfil','My profile'),'◉'],
   ['preferences',tr('Ajustes de accesibilidad','Accessibility settings'),'◐']
  ]
 };
}
function syncNavigation(){
 const roleMenus=getRoleMenus();
 document.body.classList.toggle('public-site',!me);
 if(me&&!roleMenus[me.role].some(([key])=>key===view)){view='dashboard';history.replaceState(null,'','#dashboard')}
 if(!me&&!['home','jobs','how','company','login','register','preferences'].includes(view)){view='login';history.replaceState(null,'','#login')}
 document.body.classList.toggle('company-workspace',!!me&&view==='company');
 const nav=document.querySelector('aside nav');
 const unread=me&&typeof MessageAlerts!=='undefined'?MessageAlerts.unreadCount(me.id,messages):0;
 nav.innerHTML=(me?roleMenus[me.role]:[]).map(([key,label,icon])=>`<a href="#${key}" data-view="${key}"><span aria-hidden="true">${icon}</span>${esc(label)}${key==='messages'&&unread?` <span class="nav-badge" aria-label="${unread} ${unread===1?tr('mensaje nuevo','new message'):tr('mensajes nuevos','new messages')}">${unread}</span>`:''}</a>`).join('');
 document.querySelector('.sidebar-bottom>a').hidden=true;
 document.querySelector('.workspace').textContent=me?.role==='company'?tr('ESPACIO DE EMPRESA','COMPANY WORKSPACE'):me?.role==='reviewer'?tr('ESPACIO DE REVISIÓN','REVIEW WORKSPACE'):tr('MI ESPACIO DE OPORTUNIDADES','MY OPPORTUNITY SPACE');
 document.querySelectorAll('.brand').forEach(a=>a.href=me?'#dashboard':'#home');
}
function authForm(register=false){
 return `<form data-action="${register?'register':'login'}"><div class="form-grid">${register?field('name',tr('Nombre o empresa','Name or company')):''}${field('email',tr('Correo electrónico','Email address'),'','email')}${field('password',register?tr('Contraseña (mínimo 12 caracteres)','Password (at least 12 characters)'):tr('Contraseña','Password'),'','password')}${register?`<label class="field">${esc(tr('Tipo de cuenta','Account type'))}<select name="role"><option value="candidate">${esc(tr('Busco empleo','Job seeker'))}</option><option value="company">${esc(tr('Represento a una empresa','Company representative'))}</option></select></label>${disabilityFieldHtml()}`:''}</div>${register?registrationPreferencesHtml():''}<div class="actions"><button>${register?esc(tr('Crear mi cuenta','Create my account')):`${esc(tr('Entrar a mi espacio','Sign in to my space'))} <span aria-hidden="true">→</span>`}</button></div></form>`;
}
function publicJobCard(j){
 return `<article class="job"><div class="job-top"><span class="company-icon" aria-hidden="true">${esc(j.company.charAt(0).toLowerCase())}</span><div><div class="company-name">${esc(j.company)}</div><div class="company-category">${esc(tr('Oportunidad laboral','Job opportunity'))}</div></div><div class="job-top-actions">${jobAudioButtonHtml(j)}</div></div><h2>${esc(j.title)}</h2><div class="job-meta">${esc(j.city)} · ${esc(modeLabel(j.mode))}</div><div class="tags">${j.skills.split(',').slice(0,3).map(s=>`<span class="tag">${esc(s.trim())}</span>`).join('')}</div><div class="job-actions"><span>${esc(j.salary)}</span><button data-public-detail="${esc(j.id)}">${esc(tr('Ver oportunidad','View opportunity'))} <span aria-hidden="true">↗</span></button></div></article>`;
}
async function renderPublic(){
 if(!['home','jobs','how','company','login','register'].includes(view)){history.replaceState(null,'','#login');view='login'}
 if(view==='login'||view==='register'){
  const register=view==='register';
  $('#content').innerHTML=`<div class="auth-page">${heading(tr('Tu próximo paso','Your next step'),register?tr('Crea tu espacio.','Create your space.'):tr('Qué bueno tenerte de vuelta.','Welcome back.'),register?tr('Elige cómo quieres participar en TalentoSinBarreras.','Choose how you want to join TalentoSinBarreras.'):tr('Accede a tus oportunidades, postulaciones y conversaciones.','Access your opportunities, applications, and conversations.'))}<section class="panel">${authForm(register)}${register?`<p class="help">${esc(tr('El perfil de empresa es autodeclarado. No incluyas información médica innecesaria.','Company profiles are self-declared. Do not include unnecessary medical information.'))}</p>`:demoCards()}<p class="help">${register?tr('¿Ya tienes cuenta? <a href="#login">Inicia sesión</a>','Already have an account? <a href="#login">Sign in</a>'):tr('¿Primera vez aquí? <a href="#register">Crea una cuenta</a>','First time here? <a href="#register">Create an account</a>')}</p></section><a class="text" href="#jobs"><span aria-hidden="true">←</span> ${esc(tr('Seguir explorando vacantes','Keep exploring jobs'))}</a></div>`;
  bindForms();bindDemoCards();if(register)bindRegistrationPreferences();return;
 }
 if(view==='how'||view==='company'){
  const company=view==='company';
  const steps=company
   ?[[1,tr('Crea tu cuenta empresarial','Create your company account'),tr('Identifica a tu empresa. El perfil no constituye una verificación de identidad.','Identify your organization. Profiles are self-declared.')],[2,tr('Publica una oportunidad','Post an opportunity'),tr('Describe funciones, competencias, salario y condiciones accesibles.','Describe essential duties, skills, salary, and accessible conditions.')],[3,tr('Gestiona candidaturas','Manage applications'),tr('Revisa perfiles autorizados y conversa por escrito desde el portal.','Review authorized profiles and communicate in writing inside the portal.')]]
   :[[1,tr('Explora oportunidades','Explore opportunities'),tr('Consulta vacantes y condiciones sin necesidad de registrarte.','Browse jobs and workplace accommodations without signing up.')],[2,tr('Presenta tus habilidades','Showcase your skills'),tr('Crea tu perfil y mantén tus ajustes privados hasta decidir compartirlos.','Create your profile and keep accommodations private until you choose to share them.')],[3,tr('Sigue tu proceso','Track your process'),tr('Postula, revisa estados y conversa con la empresa desde tu espacio.','Apply, track statuses, and message employers from your workspace.')]];
  $('#content').innerHTML=heading(company?tr('Para empresas','For companies'):tr('Cómo funciona','How it works'),company?tr('Publica funciones, no barreras.','Post essential duties, not barriers.'):tr('Una búsqueda clara, a tu manera.','A clear search, your way.'),company?tr('Conecta con personas por sus competencias e informa condiciones reales del puesto.','Connect with candidates through skills and share real workplace conditions.'):tr('Explora primero. Crea tu cuenta cuando quieras guardar o postular.','Explore first. Create an account when you are ready to save or apply.'))+`<div class="journey-grid">${steps.map(([n,t,p])=>`<section class="rail-card"><span class="eyebrow">${esc(tr('Paso','Step'))} ${n}</span><h2>${esc(t)}</h2><p>${esc(p)}</p></section>`).join('')}</div><div class="actions"><a class="button-link" href="#register">${esc(company?tr('Crear cuenta de empresa','Create company account'):tr('Crear mi cuenta','Create my account'))}</a><a class="button-link secondary" href="#jobs">${esc(tr('Explorar vacantes','Explore jobs'))}</a></div>${glossaryHtml()}`;return;
 }
 jobs=await api('jobs');
 if(view==='home'){
  $('#content').innerHTML=hero()+`<div class="public-actions"><a class="button-link" href="#jobs">${esc(tr('Explorar vacantes','Explore jobs'))} <span aria-hidden="true">→</span></a><a class="text" href="#how">${esc(tr('Conoce cómo funciona','Learn how it works'))}</a></div><div class="section-line"><h2>${esc(tr('Últimas oportunidades','Latest opportunities'))}</h2><a href="#jobs">${esc(tr('Ver todas','View all'))} <span aria-hidden="true">→</span></a></div><div class="public-cards">${jobs.slice(0,3).map(publicJobCard).join('')||`<div class="empty">${esc(tr('Las empresas aún no han publicado vacantes. Puedes crear tu perfil mientras llegan nuevas oportunidades.','Companies have not posted jobs yet. You can create your profile while new opportunities arrive.'))}</div>`}</div><div class="journey-grid"><section class="rail-card purple"><span class="eyebrow">${esc(tr('Buscas empleo','Looking for work'))}</span><h2>${esc(tr('Tu talento va primero.','Your talent comes first.'))}</h2><p>${esc(tr('Presenta tus habilidades, conoce las condiciones del puesto y decide qué compartir.','Showcase your skills, review workplace conditions, and decide what to share.'))}</p><a href="#register">${esc(tr('Crear mi perfil','Create my profile'))} <span aria-hidden="true">→</span></a></section><section class="rail-card"><span class="eyebrow">${esc(tr('Representas una empresa','Representing a company'))}</span><h2>${esc(tr('Abre la puerta al talento.','Open the door to talent.'))}</h2><p>${esc(tr('Publica funciones claras y gestiona las candidaturas desde un espacio dedicado.','Post clear duties and manage applications in a dedicated workspace.'))}</p><a href="#company">${esc(tr('Conocer el espacio empresarial','Learn about the company space'))} <span aria-hidden="true">→</span></a></section></div>${glossaryHtml()}`;
 }else{
  $('#content').innerHTML=heading(tr('Encuentra tu siguiente paso','Find your next step'),tr('Explora oportunidades.','Explore opportunities.'),tr('Consulta funciones y condiciones. Solo necesitas una cuenta para guardar o postular.','Review duties and workplace conditions. You only need an account to save or apply.'))+`<div class="search"><label><span class="sr-only">${esc(tr('Buscar por cargo, empresa o ciudad','Search by role, company, or city'))}</span><input id="public-search" data-dictate="true" placeholder="${esc(tr('Cargo, empresa, ciudad o habilidad','Role, company, city, or skill'))}"></label><label><span class="sr-only">${esc(tr('Modalidad','Work mode'))}</span><select id="public-mode"><option value="Todas">${esc(modeLabel('Todas'))}</option><option value="Remoto">${esc(modeLabel('Remoto'))}</option><option value="Híbrido">${esc(modeLabel('Híbrido'))}</option><option value="Presencial">${esc(modeLabel('Presencial'))}</option></select></label><button id="public-search-button">${esc(tr('Buscar oportunidades','Search opportunities'))}</button></div><p id="public-count" class="help" role="status"></p><div class="public-cards" id="public-results"></div>${glossaryHtml()}`;
  const list=()=>{const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const query=norm($('#public-search').value.trim()),mode=$('#public-mode').value;const filtered=jobs.filter(j=>norm([j.title,j.company,j.city,j.skills].join(' ')).includes(query)&&(mode==='Todas'||j.mode===mode));$('#public-count').textContent=filtered.length+' '+tr('oportunidades','opportunities');$('#public-results').innerHTML=filtered.map(publicJobCard).join('')||`<div class="empty">${esc(tr('No hay resultados. Prueba otra búsqueda o modalidad.','No results found. Try another search or work mode.'))}</div>`;bindPublicDetails()};
  $('#public-search').oninput=list;$('#public-mode').onchange=list;$('#public-search-button').onclick=list;list();DictationTool.attach($('#content'));
 }
 bindPublicDetails();
}
function bindPublicDetails(){document.querySelectorAll('[data-public-detail]').forEach(b=>b.onclick=()=>openOpportunity(b.dataset.publicDetail));bindJobAudioButtons($('#content'))}
async function renderDashboard(){
 const company=me.role==='company',reviewer=me.role==='reviewer';
 const records=await api(reviewer?'reviews':'applications');
 const metrics=reviewer
  ?[[records.filter(r=>r.status==='pending').length,tr('Solicitudes pendientes','Pending requests'),'reviews'],[records.filter(r=>r.status==='resolved').length,tr('Solicitudes resueltas','Resolved requests'),'reviews']]
  :company
   ?[[jobs.filter(j=>j.ownerId===me.id&&j.active).length,tr('Vacantes activas','Active jobs'),'company'],[records.length,tr('Candidaturas recibidas','Applications received'),'applications'],[records.filter(a=>a.status==='submitted').length,tr('Por revisar','To review'),'applications']]
   :[[saved.length,tr('Vacantes guardadas','Saved jobs'),'jobs'],[records.filter(a=>a.status!=='withdrawn').length,tr('Postulaciones activas','Active applications'),'applications'],[records.filter(a=>a.status==='reviewing').length,tr('En revisión','In review'),'applications']];
 $('#content').innerHTML=heading(company?tr('Tu espacio empresarial','Your company space'):reviewer?tr('Tu bandeja de trabajo','Your review queue'):tr('Tu espacio personal','Your personal space'),tr('Hola, ','Hello, ')+esc(me.name)+'.',company?tr('Gestiona tus oportunidades y acompaña cada candidatura.','Manage your jobs and support every application.'):reviewer?tr('Atiende las solicitudes y documenta tus respuestas.','Respond to requests and document your resolutions.'):tr('Continúa tu búsqueda y revisa tus próximos pasos.','Continue your search and check your next steps.'))+`<div class="metrics-grid">${metrics.map(([n,t,href])=>`<a class="metric-card" href="#${href}"><strong>${n}</strong><span>${esc(t)}</span><small>${esc(tr('Consultar','Open'))} <span aria-hidden="true">→</span></small></a>`).join('')}</div><section class="panel"><span class="eyebrow">${esc(tr('Siguiente paso','Next step'))}</span><h2>${esc(company?tr('Encuentra talento para tu equipo','Find talent for your team'):reviewer?tr('Revisa las solicitudes pendientes','Review pending requests'):tr('Encuentra una oportunidad para ti','Find an opportunity for you'))}</h2><p class="help">${esc(company?tr('Publica las funciones esenciales y las condiciones reales del puesto.','Post essential duties and real workplace conditions.'):reviewer?tr('Las personas necesitan respuestas claras y trazables.','People need clear and traceable answers.'):tr('Completa tu perfil para encontrar coincidencias más útiles.','Complete your profile to get more useful matches.'))}</p><div class="actions"><a class="button-link" href="#${company?'publish':reviewer?'reviews':'jobs'}">${esc(company?tr('Publicar vacante','Post a job'):reviewer?tr('Abrir solicitudes','Open requests'):tr('Explorar vacantes','Explore jobs'))}</a>${!reviewer?`<a class="button-link secondary" href="#${company?'company':'profile'}">${esc(company?tr('Gestionar mis vacantes','Manage my jobs'):tr('Completar perfil','Complete profile'))}</a>`:''}</div></section>${glossaryHtml()}`;
}
function renderPublish(){
 $('#content').innerHTML=heading(tr('Espacio empresarial','Company workspace'),tr('Publicar una vacante','Post a job'),tr('Describe lo que se necesita hacer, no barreras innecesarias.','Describe what needs to be done, not unnecessary barriers.'))+`<a class="text" href="#company"><span aria-hidden="true">←</span> ${esc(tr('Volver a mis vacantes','Back to my jobs'))}</a><form class="panel" data-action="job"><div class="form-grid">${field('title',tr('Nombre del puesto','Job title'))}${field('city',tr('Ciudad','City'))}<label class="field">${esc(tr('Modalidad','Work mode'))}<select name="mode"><option value="Remoto">${esc(modeLabel('Remoto'))}</option><option value="Híbrido">${esc(modeLabel('Híbrido'))}</option><option value="Presencial">${esc(modeLabel('Presencial'))}</option></select></label>${field('salary',tr('Salario, moneda y periodo','Salary, currency, and period'))}${area('functions',tr('Funciones esenciales','Essential duties'),'',true,true)}${area('skills',tr('Competencias separadas por comas','Skills separated by commas'))}${area('environment',tr('Entorno de trabajo','Work environment'),'',true,true)}${conditionsFields('')}${area('mediaLink',tr('Enlace a video en Lengua de Señas (LSEC) o presentación accesible (opcional, HTTP/HTTPS)','Link to sign language (LSEC/ASL) or accessible video (optional, HTTP/HTTPS)'),'',false)}${area('mediaTranscript',tr('Transcripción o resumen en lectura clara del video (opcional)','Transcript or plain-language summary of the video (optional)'),'',false,true)}</div><div class="actions"><button>${esc(tr('Publicar vacante','Post job'))}</button><a class="text" href="#company">${esc(tr('Cancelar','Cancel'))}</a></div></form>`;bindForms();DictationTool.attach($('#content'));
}
