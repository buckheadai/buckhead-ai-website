(function(){
  var PENDING='bai_pending_lead';
  var MAX_AGE=30*60*1000;
  var THANKS={
    '/demo-thanks':{form:'demo-request',demo_type:'receptionist'},
    '/quote-follow-up/demo-thanks':{form:'quote-demo-request',demo_type:'quote-follow-up'},
    '/start-thanks':{form:'start-request',demo_type:'personalized'}
  };

  function ss(){ return window.sessionStorage; }

  function clean(v){
    try{
      v=String(v==null?'':v).trim().toLowerCase();
      if(!v) return '';
      if(v.indexOf('@')!==-1) return '';
      // Phone-like: 7+ digits overall and either no letters, or a run of 7+ consecutive digits.
      // Campaign labels with dates (e.g. email-2027-01-05) contain letters and short digit runs, so they are kept.
      if((v.match(/\d/g)||[]).length>=7 && (!/[a-z]/.test(v) || /\d{7,}/.test(v))) return '';
      v=v.replace(/[^a-z0-9 ._|:\/+\-]/g,'').replace(/\s+/g,' ').trim();
      return v.slice(0,100);
    }catch(e){ return ''; }
  }

  function normPath(p){
    try{
      p=String(p||'');
      if(/^https?:\/\//i.test(p)) p=new URL(p).pathname;
      p=p.split('?')[0].split('#')[0];
      p=p.replace(/\.html$/i,'').replace(/\/+$/,'');
      return (p||'/').toLowerCase();
    }catch(e){ return String(p||''); }
  }

  function newId(){
    try{ if(window.crypto&&crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
    return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  }

  var params=new URLSearchParams(window.location.search||'');
  var qSrc=(params.get('src')||'').trim();
  var qUtm={
    utm_source:(params.get('utm_source')||'').trim(),
    utm_medium:(params.get('utm_medium')||'').trim(),
    utm_campaign:(params.get('utm_campaign')||'').trim(),
    utm_content:(params.get('utm_content')||'').trim()
  };
  var hasUtm=!!(qUtm.utm_source||qUtm.utm_medium||qUtm.utm_campaign||qUtm.utm_content);
  var UTM_KEYS=['utm_source','utm_medium','utm_campaign','utm_content'];

  // Storage-backed source state. If sessionStorage throws, fall back to memory.
  var mem={};
  var store={
    get:function(k){ try{ return ss().getItem(k); }catch(e){ return mem[k]==null?null:mem[k]; } },
    set:function(k,v){ mem[k]=v; try{ ss().setItem(k,v); }catch(e){} }
  };

  // UTM values are stored as one set; the latest URL with utm_source replaces the whole set.
  if(qUtm.utm_source){
    for(var i=0;i<UTM_KEYS.length;i++) store.set('bai_'+UTM_KEYS[i], qUtm[UTM_KEYS[i]]);
  }

  function externalReferrer(){
    if(!document.referrer) return '';
    try{
      var refHost=new URL(document.referrer).hostname.replace(/^www\./,'');
      var curHost=(window.location.hostname||'').replace(/^www\./,'');
      return (refHost && refHost!==curHost) ? refHost : '';
    }catch(e){ return ''; }
  }

  var landing=store.get('bai_landing_src');
  if(!landing){
    if(hasUtm && qUtm.utm_source) landing=qUtm.utm_source;
    else if(qSrc) landing=qSrc;
    else landing=externalReferrer()||'direct';
    store.set('bai_landing_src', landing);
  } else if(landing==='direct' && qUtm.utm_source){
    // A UTM-tagged arrival after a direct entry becomes the acquisition source.
    store.set('bai_landing_src', qUtm.utm_source);
  }
  // Later internal src links (plumbing-page, nav, buttons) never overwrite the landing source.

  function getLandingSrc(){ return store.get('bai_landing_src')||'direct'; }
  function getButtonSrc(){ return qSrc||''; }
  function getCombinedSrc(){
    var land=getLandingSrc();
    var btn=getButtonSrc();
    if(btn && btn!==land) return land+'|'+btn;
    return land;
  }
  function getUtm(k){ return store.get('bai_'+k)||''; }

  function setField(form,name,value){
    var el=form.querySelector('input[name="'+name+'"]');
    if(el) el.value=value;
  }

  function fillForm(form){
    if(!form) return;
    setField(form,'source',getCombinedSrc());
    setField(form,'landing_source',getLandingSrc());
    setField(form,'button_source',getButtonSrc());
    for(var j=0;j<UTM_KEYS.length;j++) setField(form,UTM_KEYS[j],getUtm(UTM_KEYS[j]));
  }

  function leadParams(form, thanksPath){
    var info=THANKS[thanksPath];
    var dt=info.demo_type;
    if(info.form!=='start-request'){
      var dtEl=form.querySelector('input[name="demo_type"]');
      if(dtEl && dtEl.value) dt=dtEl.value;
    }
    var srcEl=form.querySelector('input[name="source"]');
    var src=(srcEl && srcEl.value) ? srcEl.value : getCombinedSrc();
    return {
      form: info.form,
      demo_type: clean(dt),
      src: clean(src) || 'direct',
      landing_src: clean(getLandingSrc()) || 'direct',
      button_src: clean(getButtonSrc()),
      lead_utm_source: clean(getUtm('utm_source')),
      lead_utm_medium: clean(getUtm('utm_medium')),
      lead_utm_campaign: clean(getUtm('utm_campaign')),
      lead_utm_content: clean(getUtm('utm_content'))
    };
  }

  function onSubmit(form){
    try{
      fillForm(form);
      var thanksPath=normPath(form.getAttribute('action')||'');
      var info=THANKS[thanksPath];
      if(!info) return;
      var hp=form.querySelector('[name="company_url"]');
      if(hp && String(hp.value||'').trim()!==''){
        try{ ss().removeItem(PENDING); }catch(e){}
        return;
      }
      var p=leadParams(form, thanksPath);
      var id=newId();
      try{ ss().setItem(PENDING, JSON.stringify({id:id, path:thanksPath, ts:Date.now(), params:p})); }catch(e){}
      // Kept for continuity with earlier releases.
      try{ ss().setItem('bai_last_src', p.src); ss().setItem('bai_last_demo_type', p.demo_type); }catch(e){}
    }catch(e){}
  }

  function wireForms(){
    try{
      var forms=document.querySelectorAll('form[name="demo-request"], form[name="start-request"]');
      for(var i=0;i<forms.length;i++){
        (function(f){
          fillForm(f);
          f.addEventListener('submit', function(){ onSubmit(f); });
        })(forms[i]);
      }
    }catch(e){}
  }

  // Called by the three thank-you pages. Fires generate_lead only when this tab
  // just submitted the matching form, and clears the pending lead immediately.
  function firePendingLead(){
    var path=normPath(window.location.pathname);
    var info=THANKS[path];
    if(!info) return;
    var raw;
    try{
      raw=ss().getItem(PENDING);
      ss().removeItem(PENDING);
    }catch(e){
      // Session storage unavailable: fall back to one basic lead event.
      try{ if(typeof gtag==='function') gtag('event','generate_lead',{form:info.form,demo_type:info.demo_type}); }catch(e2){}
      return;
    }
    if(!raw) return;
    var obj=null;
    try{ obj=JSON.parse(raw); }catch(e){ return; }
    if(!obj || normPath(obj.path)!==path) return;
    if(!obj.ts || (Date.now()-obj.ts)>MAX_AGE || obj.ts-Date.now()>60000) return;
    var p=obj.params||{};
    var out={
      form: info.form,
      demo_type: p.demo_type || info.demo_type,
      src: p.src || 'direct',
      landing_src: p.landing_src || 'direct',
      button_src: p.button_src || '',
      lead_utm_source: p.lead_utm_source || '',
      lead_utm_medium: p.lead_utm_medium || '',
      lead_utm_campaign: p.lead_utm_campaign || '',
      lead_utm_content: p.lead_utm_content || '',
      lead_id: obj.id || ''
    };
    try{ if(typeof gtag==='function') gtag('event','generate_lead',out); }catch(e){}
  }

  window.__baiTrack={
    getLandingSrc:getLandingSrc,
    getButtonSrc:getButtonSrc,
    getCombinedSrc:getCombinedSrc,
    getLeadSrc:function(){
      return qSrc || store.get('bai_last_src') || getLandingSrc();
    },
    getLeadDemoType:function(fallback){
      return store.get('bai_last_demo_type') || fallback || 'receptionist';
    },
    wireForms:wireForms,
    firePendingLead:firePendingLead
  };

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', wireForms);
  } else {
    wireForms();
  }
})();
