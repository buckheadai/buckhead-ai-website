(function(){
  try{
    var ss=window.sessionStorage;
    var params=new URLSearchParams(window.location.search||'');
    var qSrc=(params.get('src')||'').trim();
    var qUtmSource=(params.get('utm_source')||'').trim();
    var qUtmMedium=(params.get('utm_medium')||'').trim();
    var qUtmCampaign=(params.get('utm_campaign')||'').trim();

    if(qUtmSource && !ss.getItem('bai_utm_source')) ss.setItem('bai_utm_source', qUtmSource);
    if(qUtmMedium && !ss.getItem('bai_utm_medium')) ss.setItem('bai_utm_medium', qUtmMedium);
    if(qUtmCampaign && !ss.getItem('bai_utm_campaign')) ss.setItem('bai_utm_campaign', qUtmCampaign);

    var landing=ss.getItem('bai_landing_src');
    if(!landing){
      if(qSrc){
        landing=qSrc;
      } else if(qUtmSource){
        landing=qUtmCampaign ? (qUtmSource + '-' + qUtmCampaign) : qUtmSource;
      } else if(document.referrer){
        try{
          var refHost=new URL(document.referrer).hostname.replace(/^www\./,'');
          var curHost=(window.location.hostname||'').replace(/^www\./,'');
          landing=(refHost && refHost !== curHost) ? refHost : 'direct';
        }catch(e){
          landing='direct';
        }
      } else {
        landing='direct';
      }
      ss.setItem('bai_landing_src', landing);
    }

    function getButtonSrc(){
      return qSrc || '';
    }

    function getCombinedSrc(){
      var land=ss.getItem('bai_landing_src')||'direct';
      var btn=getButtonSrc();
      if(btn && btn !== land) return land + '|' + btn;
      return land;
    }

    function fillForm(form){
      if(!form) return;
      var land=ss.getItem('bai_landing_src')||'direct';
      var btn=getButtonSrc();
      var combined=getCombinedSrc();
      var srcEl=form.querySelector('input[name="source"]');
      if(srcEl) srcEl.value=combined;
      var landEl=form.querySelector('input[name="landing_source"]');
      if(landEl) landEl.value=land;
      var btnEl=form.querySelector('input[name="button_source"]');
      if(btnEl) btnEl.value=btn;
      var us=form.querySelector('input[name="utm_source"]');
      if(us) us.value=ss.getItem('bai_utm_source')||'';
      var um=form.querySelector('input[name="utm_medium"]');
      if(um) um.value=ss.getItem('bai_utm_medium')||'';
      var uc=form.querySelector('input[name="utm_campaign"]');
      if(uc) uc.value=ss.getItem('bai_utm_campaign')||'';
    }

    function saveLeadMeta(form){
      var combined=getCombinedSrc();
      var dtEl=form && form.querySelector('input[name="demo_type"]');
      var dt=(dtEl && dtEl.value) ? dtEl.value : 'receptionist';
      ss.setItem('bai_last_src', combined);
      ss.setItem('bai_last_demo_type', dt);
    }

    function wireForms(){
      var forms=document.querySelectorAll('form[name="demo-request"]');
      for(var i=0;i<forms.length;i++){
        (function(f){
          fillForm(f);
          f.addEventListener('submit', function(){
            fillForm(f);
            saveLeadMeta(f);
          });
        })(forms[i]);
      }
    }

    window.__baiTrack={
      getLandingSrc:function(){return ss.getItem('bai_landing_src')||'direct';},
      getButtonSrc:getButtonSrc,
      getCombinedSrc:getCombinedSrc,
      getLeadSrc:function(){
        return qSrc || ss.getItem('bai_last_src') || ss.getItem('bai_landing_src') || 'direct';
      },
      getLeadDemoType:function(fallback){
        return ss.getItem('bai_last_demo_type') || fallback || 'receptionist';
      },
      wireForms:wireForms
    };

    if(document.readyState==='loading'){
      document.addEventListener('DOMContentLoaded', wireForms);
    } else {
      wireForms();
    }
  }catch(e){}
})();
