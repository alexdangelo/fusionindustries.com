// Google Analytics for the whole site, archived versions included. build.py adds
// one line to every page that loads this file; everything else is set here.
(() => {
  const ID = "G-Q9D6DTZVGZ";
  if (!/^(www\.)?fusionindustries\.com$/.test(location.hostname)) return; // previews are not counted
  // In the old framesets only the content frame counts, not menus, headers and footers.
  if (top !== self && !["main", "arch", "galmain"].includes(window.name)) return;

  // For a page inside a frameset, the page that led to the frameset.
  let w = self, referrer = document.referrer;
  try {
    while (w !== top && referrer === w.parent.location.href) {
      w = w.parent;
      referrer = w.document.referrer;
    }
  } catch {} // framed by another site

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  gtag("js", new Date());
  gtag("config", ID, {
    page_referrer: referrer,
    allow_google_signals: false, // no advertising features
    allow_ad_personalization_signals: false,
  });
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
  document.head.append(s);
})();
