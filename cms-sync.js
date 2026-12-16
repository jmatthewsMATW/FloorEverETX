// FloorEver ETX Static-First Live CMS Sync
// Applies cached edits immediately, then silently checks Firestore siteContent/main
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";
import { firebaseConfig, CMS_CACHE_KEY, mergeWithDefaults, sanitizePhoneRaw } from "./cms-config.js";

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getByPath(obj, path) {
    return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

const CITY_PAGE_MAP = {
    "tyler": "tyler-tx.html",
    "lindale": "lindale-tx.html"
};

function applyCmsContent(data) {
    if (!data) return;

    // 1. Simple text hooks: [data-cms="path.to.field"]
    document.querySelectorAll("[data-cms]").forEach((el) => {
        const val = getByPath(data, el.getAttribute("data-cms"));
        if (typeof val === "string" && val.length > 0) {
            el.textContent = val;
        }
    });

    // 2. Global phone & email links
    const phoneDisplay = data.global?.phoneDisplay || "(430) 235-8699";
    const phoneRaw = sanitizePhoneRaw(data.global?.phoneRaw || phoneDisplay);
    const email = data.global?.email || "info@flooreveretx.com";

    document.querySelectorAll("a[data-cms-tel]").forEach((a) => {
        a.setAttribute("href", `tel:${phoneRaw}`);
        if (a.getAttribute("data-cms-tel") === "text") {
            a.textContent = phoneDisplay;
        }
    });
    document.querySelectorAll("a[data-cms-sms]").forEach((a) => {
        a.setAttribute("href", `sms:${phoneRaw}`);
    });
    document.querySelectorAll("a[data-cms-mailto]").forEach((a) => {
        a.setAttribute("href", `mailto:${email}`);
        if (a.getAttribute("data-cms-mailto") === "text") {
            a.textContent = email;
        }
    });

    // 3. About Us paragraphs
    const aboutContainer = document.querySelector('[data-cms-list="about.paragraphs"]');
    if (aboutContainer && Array.isArray(data.about?.paragraphs) && data.about.paragraphs.length > 0) {
        aboutContainer.innerHTML = data.about.paragraphs
            .map((p) => `<p>${escapeHtml(p)}</p>`)
            .join("");
    }

    // 4. FAQ Accordions (index.html, tyler-tx.html, lindale-tx.html)
    const faqContainer = document.querySelector('[data-cms-list="faqs"]');
    if (faqContainer && Array.isArray(data.faqs) && data.faqs.length > 0) {
        faqContainer.innerHTML = data.faqs.map((item, idx) => `
            <details class="fe-faq-item bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden group"${idx === 0 ? " open" : ""}>
                <summary class="flex items-center justify-between gap-4 p-6 font-oswald text-xl font-bold text-[#032338] hover:text-[#e00603] transition-colors">
                    <span>${escapeHtml(item.q)}</span>
                    <i data-lucide="chevron-down" class="fe-faq-chevron w-5 h-5 text-[#e00603] shrink-0 transition-transform duration-200"></i>
                </summary>
                <div class="px-6 pb-6 text-gray-600 leading-relaxed border-t border-gray-100 pt-4">
                    ${escapeHtml(item.a)}
                </div>
            </details>
        `).join("");
    }

    // 5. Connect Social Cards (connect.html) + Footer Social Icons (all pages)
    const socialLinks = Array.isArray(data.social?.links) ? data.social.links : [];
    const socialCardsContainer = document.querySelector('[data-cms-list="social.cards"]');
    if (socialCardsContainer && socialLinks.length > 0) {
        socialCardsContainer.innerHTML = socialLinks
            .filter((s) => s.enabled !== false && s.url)
            .map((s) => {
                const imgHtml = s.image
                    ? `<img src="${escapeHtml(s.image)}" alt="FloorEver ETX ${escapeHtml(s.platform)}" width="56" height="56" loading="lazy" class="w-14 h-14 shrink-0 mr-5 object-contain hover:scale-110 transition-transform">`
                    : `<div class="w-14 h-14 shrink-0 mr-5 rounded-lg bg-[#032338] flex items-center justify-center text-[#93e6ff]"><i data-lucide="share-2" class="w-7 h-7"></i></div>`;
                return `
                    <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="flex items-center p-4 bg-white rounded-xl shadow-md border border-gray-100 hover:shadow-lg hover:border-[#93e6ff] transition-all transform hover:-translate-y-1 group">
                        ${imgHtml}
                        <div>
                            <span class="block font-oswald text-xl font-bold text-[#032338]">${escapeHtml(s.title)}</span>
                            <span class="text-sm text-gray-500">${escapeHtml(s.subtitle)}</span>
                        </div>
                    </a>
                `;
            })
            .join("");
    }

    socialLinks.forEach((s) => {
        document.querySelectorAll(`[data-cms-social="${s.id}"]`).forEach((iconLink) => {
            if (s.enabled === false || !s.url) {
                iconLink.classList.add("hidden");
            } else {
                iconLink.classList.remove("hidden");
                iconLink.setAttribute("href", s.url);
            }
        });
    });

    // 6. Service Area Cities Grid (connect.html)
    const citiesContainer = document.querySelector('[data-cms-list="serviceArea.cities"]');
    if (citiesContainer && Array.isArray(data.serviceArea?.cities) && data.serviceArea.cities.length > 0) {
        citiesContainer.innerHTML = data.serviceArea.cities.map((cityName) => {
            const clean = String(cityName || "").replace(/,\s*TX$/i, "").trim();
            if (!clean) return "";
            const page = CITY_PAGE_MAP[clean.toLowerCase()];
            if (page) {
                return `<a href="${page}" class="flex items-center gap-2 p-2.5 bg-gray-50 hover:bg-[#032338] hover:text-white rounded-lg border border-gray-100 transition-colors"><i data-lucide="map-pin" class="w-4 h-4 text-[#e00603] shrink-0"></i> ${escapeHtml(clean)}, TX</a>`;
            }
            return `<div class="flex items-center gap-2 p-2.5 bg-gray-50 rounded-lg border border-gray-100"><i data-lucide="map-pin" class="w-4 h-4 text-[#e00603] shrink-0"></i> ${escapeHtml(clean)}, TX</div>`;
        }).join("");
    }

    // 7. Keep JSON-LD Schema synced with visible content (FAQPage + LocalBusiness)
    const ldFaq = document.getElementById("ld-faq");
    if (ldFaq && Array.isArray(data.faqs) && data.faqs.length > 0) {
        try {
            const schema = {
                "@context": "https://schema.org",
                "@type": "FAQPage",
                "mainEntity": data.faqs.map((item) => ({
                    "@type": "Question",
                    "name": item.q,
                    "acceptedAnswer": { "@type": "Answer", "text": item.a }
                }))
            };
            ldFaq.textContent = JSON.stringify(schema, null, 2);
        } catch (e) { /* keep static schema */ }
    }

    const ldBiz = document.getElementById("ld-local-business");
    if (ldBiz) {
        try {
            const schema = JSON.parse(ldBiz.textContent);
            schema.telephone = phoneRaw;
            schema.email = email;
            if (Array.isArray(data.serviceArea?.cities) && data.serviceArea.cities.length > 0) {
                schema.areaServed = data.serviceArea.cities.map((c) => ({
                    "@type": "City",
                    "name": String(c).replace(/,\s*TX$/i, "").trim(),
                    "containedInPlace": { "@type": "State", "name": "Texas" }
                }));
            }
            const enabledSocials = socialLinks.filter((s) => s.enabled !== false && s.url).map((s) => s.url);
            if (enabledSocials.length > 0) {
                schema.sameAs = enabledSocials;
            }
            ldBiz.textContent = JSON.stringify(schema, null, 2);
        } catch (e) { /* keep static schema */ }
    }

    if (window.lucide) {
        window.lucide.createIcons();
    }
}

async function initCmsSync() {
    // Instant apply from sessionStorage cache so navigating pages never flickers
    try {
        const cached = sessionStorage.getItem(CMS_CACHE_KEY);
        if (cached) {
            applyCmsContent(mergeWithDefaults(JSON.parse(cached)));
        }
    } catch (e) { /* ignore storage errors */ }

    // Live check against Firestore siteContent/main
    try {
        const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
        const db = getFirestore(app);
        const snap = await getDoc(doc(db, "siteContent", "main"));
        if (snap.exists()) {
            const remoteData = snap.data();
            try {
                sessionStorage.setItem(CMS_CACHE_KEY, JSON.stringify(remoteData));
            } catch (e) { /* ignore quota errors */ }
            applyCmsContent(mergeWithDefaults(remoteData));
        } else {
            // No overrides saved yet; clear stale cache if any
            try { sessionStorage.removeItem(CMS_CACHE_KEY); } catch (e) {}
        }
    } catch (err) {
        // Silently fall back to static HTML if offline or rules not yet published
        console.info("FloorEver CMS: using static HTML defaults.", err?.code || "");
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCmsSync);
} else {
    initCmsSync();
}
