/* Buckhead AI: GA gate. Runs synchronously before the gtag config.
   Loads Google Analytics only on buckheadai.co / www.buckheadai.co, and never
   in a browser that opened ?bai_internal=1 (undo with ?bai_internal=0). */
(function(){
  var ID='G-PPDL42P7N1';
  var KEY='bai_internal';
  window.dataLayer=window.dataLayer||[];
  if(typeof window.gtag!=='function'){window.gtag=function(){window.dataLayer.push(arguments);};}
  var used=false, val=null, params=null;
  try{
    params=new URLSearchParams(window.location.search||'');
    if(params.has(KEY)){used=true;val=(params.get(KEY)||'').trim();}
  }catch(e){}
  if(used){
    try{
      if(val==='1') window.localStorage.setItem(KEY,'1');
      else if(val==='0') window.localStorage.removeItem(KEY);
    }catch(e){}
  }
  var optedOut=false;
  try{optedOut=window.localStorage.getItem(KEY)==='1';}catch(e){}
  var host=(window.location.hostname||'').toLowerCase();
  var prodHost=(host==='buckheadai.co'||host==='www.buckheadai.co');
  var enabled=prodHost && !optedOut;
  window.__baiGaEnabled=enabled;
  if(enabled){
    try{
      var s=document.createElement('script');
      s.async=true;
      s.src='https://www.googletagmanager.com/gtag/js?id='+ID;
      var first=document.getElementsByTagName('script')[0];
      if(first&&first.parentNode) first.parentNode.insertBefore(s,first);
      else (document.head||document.documentElement).appendChild(s);
    }catch(e){}
  } else {
    window['ga-disable-'+ID]=true;
  }
  if(used){
    try{
      params.delete(KEY);
      var q=params.toString();
      window.history.replaceState(window.history.state,'',window.location.pathname+(q?'?'+q:'')+window.location.hash);
    }catch(e){}
    if(val==='1'||val==='0'){
      var show=function(){
        try{
          if(document.getElementById('bai-internal-note')) return;
          var n=document.createElement('div');
          n.id='bai-internal-note';
          n.setAttribute('role','status');
          n.style.cssText='position:fixed;left:12px;bottom:12px;z-index:2147483647;background:#0B1220;color:#fff;font:14px/1.4 system-ui,-apple-system,sans-serif;padding:10px 14px;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.25);max-width:320px';
          n.textContent=(val==='1')
            ? (optedOut?'Analytics turned off for this browser.':'Analytics opt-out could not be saved in this browser.')
            : 'Analytics turned back on for this browser.';
          (document.body||document.documentElement).appendChild(n);
          setTimeout(function(){try{if(n.parentNode)n.parentNode.removeChild(n);}catch(e){}},8000);
        }catch(e){}
      };
      if(document.body) show(); else document.addEventListener('DOMContentLoaded',show);
    }
  }
})();
