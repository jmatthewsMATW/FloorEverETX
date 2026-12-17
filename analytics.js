// FloorEver ETX Privacy-Friendly Analytics (Cloudflare Web Analytics)
// Free, cookie-less, zero consent banners required.
// Setup (2 minutes):
//   1. Create or open a free Cloudflare account at https://dash.cloudflare.com
//   2. Go to Analytics & Logs -> Web Analytics -> Add a site -> enter flooreveretx.com
//   3. Copy your 32-character token from the JS snippet and paste it between the quotes below.
const CLOUDFLARE_BEACON_TOKEN = "";

(function () {
    if (!CLOUDFLARE_BEACON_TOKEN) return;
    if (location.hostname === "localhost" || location.hostname === "127.0.0.1" || location.protocol === "file:") return;
    const s = document.createElement("script");
    s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.setAttribute("data-cf-beacon", JSON.stringify({ token: CLOUDFLARE_BEACON_TOKEN }));
    document.head.appendChild(s);
})();
