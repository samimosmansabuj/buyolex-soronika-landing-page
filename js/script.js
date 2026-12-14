// ===== Shared state and helpers =====
const App = window.App = {
    landing: null,
    product: null,
    variants: [],
    variant: null,
    design: null,
    isCustomized: false,
    qty: 1,
    couponCode: null
};

const $ = (id) => document.getElementById(id);

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function toBn(number) {
    const bang = "০১২৩৪৫৬৭৮৯";
    return String(number).replace(/\d/g, (d) => bang[d]);
}

function isValidBDPhone(phone) {
    return /^(?:\+88)?01\d{9}$/.test(String(phone || "").replace(/\s+/g, ""));
}

function customMode() {
    return (App.product && App.product.customization.mode) || "off";
}

function customActive() {
    const mode = customMode();
    if (mode === "mandatory") return true;
    if (mode === "optional") return App.isCustomized;
    return false;
}

// ===== Backend product -> page model =====
function normalizeProduct(row, delivery) {
    const num = (v) => Number(v) || 0;
    const images = (row.images || []).filter((i) => i.image);
    const active = (row.variants || []).filter((v) => v.is_active);
    let variants = active.map((v) => ({
        id: v.id,
        sku: v.sku,
        attributes: v.attributes || {},
        price: num(v.price),
        discount_price: num(v.discount_price) || num(v.price),
        customization_price: v.customization_price != null ? num(v.customization_price) : num(row.customization_price),
        in_stock: num(v.inventory_quantity) > 0,
        is_default: !!v.is_default,
        title: v.title || "",
        description: v.description || "",
        customization_fields: v.customization_fields || [],
        images: images.filter((i) => i.variant === v.id).map((i) => i.image),
        campaign_pricing: v.campaign_pricing || null
    }));
    variants.sort((a, b) => (b.is_default ? 1 : 0) - (a.is_default ? 1 : 0) || a.id - b.id);
    if (!row.has_variants || !variants.length) {
        variants = [{
            id: null, sku: row.sku, attributes: {}, price: num(row.price),
            discount_price: num(row.discount_price) || num(row.price),
            customization_price: num(row.customization_price),
            in_stock: true, is_default: true, title: "", description: "", customization_fields: [],
            images: [], campaign_pricing: null
        }];
    }
    return {
        id: row.id,
        name: row.name,
        short_description: row.short_description,
        images: images.filter((i) => !i.variant).map((i) => i.image),
        delivery_charge: row.delivery_charge || null,
        delivery_rule: delivery || {},
        customization: {
            mode: row.customization_mode || "off",
            price: num(row.customization_price),
            placeholder: row.customization_placeholder || "",
            fields: row.customization_fields || []
        },
        variants
    };
}

// ===== Variant <-> design matching =====
function variantLabel(variant) {
    return Object.values(variant.attributes || {}).join(" / ") || variant.sku;
}

function detectDesign(variant, index) {
    const haystack = Object.values(variant.attributes || {}).join(" ").toLowerCase();
    const keys = Object.keys(window.DESIGNS);
    const hit = keys.find((key) => window.DESIGNS[key].match.some((word) => haystack.includes(word.toLowerCase())));
    if (hit) return window.DESIGNS[hit];
    return window.DESIGNS[keys[index]] || null;
}

function designOf(variant) {
    const index = App.variants.indexOf(variant);
    return detectDesign(variant, index);
}

function backendFields(list) {
    return (list || []).map((f, i) => ({
        key: "f" + i,
        label: f.label,
        type: ["textarea", "select", "number"].includes(f.type) ? f.type : "text",
        required: !!f.required,
        half: f.type !== "textarea",
        placeholder: f.placeholder || "",
        options: f.options || []
    }));
}

function fieldsFor(variant) {
    if ((variant.customization_fields || []).length) return backendFields(variant.customization_fields);
    if ((App.product.customization.fields || []).length) return backendFields(App.product.customization.fields);
    const design = designOf(variant);
    if (design && design.fields) return design.fields;
    return [{
        key: "note", label: "কাস্টমাইজেশন বিস্তারিত", type: "textarea", required: true,
        placeholder: App.product.customization.placeholder || "কী লিখতে চান বিস্তারিত লিখুন"
    }];
}

function variantTitle(variant) {
    const design = designOf(variant);
    return variant.title || (design && design.title) || App.product.name || variantLabel(variant);
}

function variantDesc(variant) {
    const design = designOf(variant);
    return variant.description || (design && design.desc) || App.landing.description || App.product.short_description || "";
}

function setImage(img, candidates, alt) {
    const queue = candidates.filter(Boolean);
    const next = () => {
        const src = queue.shift();
        if (!src) {
            img.onerror = null;
            img.style.visibility = "hidden";
            return;
        }
        img.style.visibility = "";
        img.src = src;
        if (img.id === "mainImage" && img.parentElement) {
            img.parentElement.style.setProperty("--bg-img", "url(" + JSON.stringify(src) + ")");
        }
    };
    img.alt = alt || "";
    img.onerror = next;
    next();
}

// ===== Price =====
function baseUnit(variant) {
    const cp = variant.campaign_pricing;
    return cp ? Number(cp.campaign_price) : variant.discount_price;
}

function baseOld(variant) {
    const cp = variant.campaign_pricing;
    if (cp && cp.strike_price) return Number(cp.strike_price);
    return variant.price > variant.discount_price ? variant.price : 0;
}

function extraPrice(variant) {
    return customActive() ? (variant.customization_price || 0) : 0;
}

function renderHeroPrice() {
    const v = App.variant;
    if (!v) return;
    const extra = extraPrice(v);
    const old = baseOld(v);
    $("heroPrice").textContent = "৳" + toBn(Math.round(baseUnit(v) + extra));
    $("heroOldPrice").textContent = old ? "৳" + toBn(Math.round(old + extra)) : "";
}

// ===== Mode toggle (optional customization) =====
function renderModeToggles() {
    const optional = customMode() === "optional";
    ["heroModeArea", "modalModeArea"].forEach((id) => { $(id).style.display = optional ? "" : "none"; });
    document.querySelectorAll(".mode-toggle button").forEach((btn) => {
        btn.classList.toggle("active", (btn.dataset.custom === "1") === App.isCustomized);
    });
}

function setCustomized(value) {
    App.isCustomized = !!value;
    renderModeToggles();
    renderHeroPrice();
    document.dispatchEvent(new CustomEvent("app:change"));
}

// ===== Variant selection =====
function selectVariant(variant, first) {
    App.variant = variant;
    document.querySelectorAll(".choice-card").forEach((card) => {
        card.classList.toggle("active", App.variants[Number(card.dataset.idx)] === variant);
    });

    const design = designOf(variant);
    const candidates = [variant.images && variant.images[0], design && design.image, App.product.images[0]];
    const img = $("mainImage");
    if (first) {
        setImage(img, candidates, variantTitle(variant));
    } else {
        img.style.opacity = 0;
        setTimeout(() => { setImage(img, candidates, variantTitle(variant)); img.style.opacity = 1; }, 200);
    }

    $("visualTagText").textContent = variantTitle(variant);
    $("mainTitle").textContent = variantTitle(variant);
    $("mainDesc").textContent = variantDesc(variant);

    renderHeroPrice();
    if (!first && variant.id && window.trackEvent) window.trackEvent("variant_view", { product_id: App.product.id, variant_id: variant.id });
    document.dispatchEvent(new CustomEvent("app:change"));
}

function renderChoices() {
    const grid = $("choicesGrid");
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = `repeat(${Math.min(Math.max(App.variants.length, 1), 3)}, 1fr)`;
    grid.closest(".selector-area").style.display = App.variants.length > 1 ? "" : "none";
    App.variants.forEach((variant) => {
        const design = designOf(variant);
        const card = document.createElement("div");
        card.className = "choice-card" + (variant.in_stock ? "" : " sold-out");
        card.dataset.idx = App.variants.indexOf(variant);
        card.setAttribute("role", "button");
        card.tabIndex = 0;
        const label = Object.keys(variant.attributes || {}).length ? variantLabel(variant) : variantTitle(variant);
        card.innerHTML = `<img alt=""><span>${esc(label)}</span>`;
        setImage(card.querySelector("img"), [variant.images && variant.images[0], design && design.thumb, App.product.images[0]], label);
        card.addEventListener("click", () => { if (variant.in_stock) selectVariant(variant, false); });
        grid.appendChild(card);
    });
}

function fillDistricts() {
    const select = $("deliverydistrict");
    window.DISTRICTS.forEach(([en, bn]) => {
        const option = document.createElement("option");
        option.value = en.toLowerCase();
        option.textContent = bn;
        select.appendChild(option);
    });
}

// ===== Page boot =====
(async function boot() {
    const content = $("pageContent");
    const errorUI = $("productError");
    $("heroMessenger").href = ENV.MESSENGER_LINK;
    $("heroWhatsApp").href = `https://wa.me/${ENV.WHATSAPP_NUMBER}`;
    fillDistricts();

    try {
        const res = await fetch(`${ENV.API_BASE_URL}/site/api/landing-page/${encodeURIComponent(ENV.LANDING_PAGE_CODE)}/`);
        const json = await res.json();
        if (!json.status || !json.data || !(json.data.product || []).length) throw new Error(json.message || "Invalid response");

        App.landing = json.data;
        App.product = normalizeProduct(json.data.product[0], json.data.delivery);
        App.variants = App.product.variants;
        if (!App.variants.length) throw new Error("No variants");

        renderChoices();
        const start = App.variants.find((v) => v.in_stock) || App.variants[0];
        selectVariant(start, true);
        renderModeToggles();

        document.querySelectorAll(".mode-toggle button").forEach((btn) => {
            btn.addEventListener("click", () => setCustomized(btn.dataset.custom === "1"));
        });

        window.__CURRENT_PRODUCT_ID__ = App.product.id;
        if (typeof GAViewItemEvent === "function") {
            GAViewItemEvent({ id: App.product.id, name: App.product.name, discount_price: baseUnit(start) });
        }

        errorUI.classList.add("hidden");
        content.style.display = "";
        document.dispatchEvent(new CustomEvent("app:ready"));
    } catch (e) {
        console.error(e);
        errorUI.classList.remove("hidden");
        setTimeout(() => location.reload(), 5000);
    }
})();