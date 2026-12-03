!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

// Pageviews are cookieless. Session replay only starts after the visitor accepts the banner.
posthog.init('phc_rXocHwV3Fnn8ikS7xdJqceB8DdhWhdorYXB6jXZ2tmd9', {
  api_host: 'https://eu.i.posthog.com',
  persistence: 'memory',
  person_profiles: 'identified_only',
  disable_session_recording: true,
  autocapture: false,
  session_recording: { maskAllInputs: true }
});

(function () {
  var KEY = 'consent-replay';
  function enable() {
    posthog.set_config({ persistence: 'localStorage+cookie', disable_session_recording: false });
    posthog.opt_in_capturing && posthog.opt_in_capturing();
    posthog.startSessionRecording(true);
    posthog.capture('replay_consent_granted');
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === 'yes') return enable();
  if (saved === 'no') return;

  function show() {
    var b = document.createElement('div');
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Cookie consent');
    b.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;max-width:460px;z-index:9999;padding:16px 18px;border-radius:16px;background:rgba(255,255,255,.92);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(11,15,26,.1);box-shadow:0 8px 32px rgba(11,15,26,.14);font:14px/1.45 Geist,system-ui,sans-serif;color:#0B0F1A';
    b.innerHTML = '<div style="margin-bottom:12px">I collect anonymous data to see how people use this site and improve it. OK with that?</div><div style="display:flex;gap:8px"></div>';
    function btn(label, primary, val) {
      var x = document.createElement('button');
      x.textContent = label;
      x.style.cssText = 'cursor:pointer;font:inherit;font-weight:600;padding:8px 16px;border-radius:999px;border:1px solid #0B0F1A;' + (primary ? 'background:#0B0F1A;color:#fff' : 'background:transparent;color:#0B0F1A');
      x.onclick = function () {
        try { localStorage.setItem(KEY, val); } catch (e) {}
        if (val === 'yes') enable();
        b.remove();
      };
      return x;
    }
    var row = b.lastChild;
    row.appendChild(btn('Sure', true, 'yes'));
    row.appendChild(btn('No thanks', false, 'no'));
    document.body.appendChild(b);
  }
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
