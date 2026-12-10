// ===== Order modal =====
const modal = $("orderModal");
const modalCard = $("modalCard");
const ORDER_ENDPOINT = "/site/api/create-order/";
let submitting = false;

function openModal() {
    renderDynamicFields();
    renderModeToggles();
    $("modalTitle").textContent = `${currentTitle()} - অর্ডার`;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    refreshQuote();
    if (typeof GAAddToCartEvent === "function") {
        GAAddToCartEvent({ id: App.product.id, name: App.product.name, discount_price: unitPrice() });
    }
    if (window.trackEvent) window.trackEvent("add_to_cart", { product_id: App.product.id, variant_id: App.variant.id });
}

function closeModal() {
    modal.classList.remove("open");
    document.body.style.overflow = "";
}

function currentTitle() {
    return variantTitle(App.variant);
}

// ===== Customization fields =====
function renderDynamicFields() {
    const box = $("dynamicFields");
    if (!customActive()) {
        box.innerHTML = "";
        return;
    }
    const html = fieldsFor(App.variant).map((f) => {
        const cls = "input-group" + (f.half ? "" : " full-width");
        const req = f.required ? " required" : "";
        const ph = esc(f.placeholder || "");
        let control;
        if (f.type === "textarea") {
            control = `<textarea id="cf_${f.key}" data-label="${esc(f.label)}" placeholder="${ph}"${req}></textarea>`;
        } else if (f.type === "select") {
            const opts = (f.options || []).map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
            control = `<select id="cf_${f.key}" data-label="${esc(f.label)}"${req}><option value="">নির্বাচন করুন</option>${opts}</select>`;
        } else {
            control = `<input id="cf_${f.key}" data-label="${esc(f.label)}" type="${f.type === "number" ? "number" : "text"}" placeholder="${ph}"${req}>`;
        }
        return `<div class="${cls}"><label for="cf_${f.key}">${esc(f.label)}${f.required ? " *" : ""}</label>${control}</div>`;
    }).join("");
    box.innerHTML = `<div class="field-block">${html}</div>`;
}

function collectCustomization() {
    const data = {};
    document.querySelectorAll("#dynamicFields [data-label]").forEach((el) => {
        const value = el.value.trim();
        if (value) data[el.dataset.label] = value;
    });
    const lines = [`ডিজাইন: ${currentTitle()}`, ...Object.entries(data).map(([k, v]) => `${k}: ${v}`)];
    return { data, note: lines.join("\n") };
}

function missingRequiredField() {
    let missing = null;
    document.querySelectorAll("#dynamicFields [data-label]").forEach((el) => {
        const bad = el.required && !el.value.trim();
        el.closest(".input-group").classList.toggle("has-error", bad);
        if (bad && !missing) missing = el;
    });
    return missing;
}

// ===== Price, delivery and coupon =====
let couponDiscount = 0;
let couponTimer = null;

function unitPrice() {
    return baseUnit(App.variant) + extraPrice(App.variant);
}

function lookupCharge(map, district) {
    if (!map || typeof map !== "object") return null;
    const exact = Object.keys(map).find((k) => k.toLowerCase() === district);
    if (exact !== undefined && map[exact] !== "" && !isNaN(Number(map[exact]))) return Number(map[exact]);
    if (map.all !== undefined && map.all !== "" && !isNaN(Number(map.all))) return Number(map.all);
    return null;
}

function deliveryFor(district) {
    const rule = App.product.delivery_rule || {};
    const globalMap = rule.global || {};
    const productMap = (App.product.delivery_charge || {}).area_and_charge;
    const globalOnly = rule.count_mode === "ORDER_WISE" && (rule.order_wise_amount_source || "GLOBAL") === "GLOBAL";
    const found = (globalOnly ? null : lookupCharge(productMap, district)) ?? lookupCharge(globalMap, district);
    return found ?? 100;
}

function currentAmounts() {
    const district = $("deliverydistrict").value;
    const subtotal = unitPrice() * App.qty;
    const delivery = district ? deliveryFor(district) : 0;
    const discount = Math.min(couponDiscount, subtotal);
    return { district, subtotal, delivery, discount, total: subtotal + delivery - discount };
}

function setCouponMessage(text, ok) {
    const el = $("couponMessage");
    el.textContent = text || "";
    el.className = "coupon-message" + (text ? (ok ? " ok" : " err") : "");
}

function renderSummary() {
    const a = currentAmounts();
    const extra = extraPrice(App.variant);
    $("sumItemLabel").textContent = `${currentTitle()} × ${toBn(App.qty)}`;
    $("sumSubtotal").textContent = Math.round(a.subtotal);
    $("sumCustomRow").style.display = extra > 0 ? "" : "none";
    $("sumCustom").textContent = Math.round(extra);
    $("sumDelivery").textContent = Math.round(a.delivery);
    $("sumDeliveryHint").textContent = a.district ? "" : "(জেলা নির্বাচন করুন)";
    $("sumCouponRow").style.display = a.discount > 0 ? "" : "none";
    $("sumCoupon").textContent = Math.round(a.discount);
    $("sumTotal").textContent = Math.round(a.total);
}

function lineItems() {
    return [{ product_id: App.product.id, variant_id: App.variant.id, quantity: App.qty, is_customized: customActive() }];
}

async function applyCoupon(code, silent) {
    try {
        const res = await fetch(`${ENV.API_BASE_URL}/site/api/apply-coupon/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, phone: $("phone").value.trim(), landing_page_code: ENV.LANDING_PAGE_CODE, items: lineItems() })
        });
        const json = await res.json();
        if (json.status) {
            App.couponCode = json.data.code;
            couponDiscount = Number(json.data.discount_amount) || 0;
            setCouponMessage(`✓ কুপন প্রয়োগ হয়েছে: −৳${Math.round(couponDiscount)}`, true);
        } else {
            App.couponCode = null;
            couponDiscount = 0;
            setCouponMessage(json.message || "কুপন প্রযোজ্য নয়", false);
        }
    } catch (e) {
        if (!silent) setCouponMessage("সমস্যা হয়েছে, আবার চেষ্টা করুন।", false);
    }
    renderSummary();
}

function refreshQuote() {
    renderSummary();
    if (!App.couponCode) return;
    clearTimeout(couponTimer);
    couponTimer = setTimeout(() => applyCoupon(App.couponCode, true), 400);
}

async function postJson(path, body) {
    const res = await fetch(`${ENV.API_BASE_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(body)
    });
    let json = {};
    try { json = await res.json(); } catch (e) { }
    return { ok: res.ok, json };
}

// ===== Order submit =====
function formValues() {
    const value = (id) => ($(id).value || "").trim();
    return {
        name: value("name"),
        phone: value("phone"),
        whatsapp: value("whatsapp"),
        district: $("deliverydistrict").value,
        address: value("address"),
        deliveryType: $("deliveryType").value,
        receiver: value("receiver"),
        note: value("note")
    };
}

function validate(f) {
    if (!f.name || !f.phone || !f.address || !f.district) return "অনুগ্রহ করে নাম, ফোন নম্বর, জেলা এবং ঠিকানা পূরণ করুন।";
    if (!isValidBDPhone(f.phone)) return "অনুগ্রহ করে সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন!";
    if (!isValidBDPhone(f.whatsapp)) return "অনুগ্রহ করে সঠিক WhatsApp নম্বর লিখুন!";
    if (customActive()) {
        const missing = missingRequiredField();
        if (missing) {
            missing.focus();
            return "অনুগ্রহ করে কাস্টমাইজেশনের প্রয়োজনীয় তথ্য পূরণ করুন।";
        }
    }
    if (!$("agreeCheck").checked) return "অনুগ্রহ করে চেক বক্সে সম্মতি প্রদান করুন।";
    return null;
}

function setSubmitting(state) {
    submitting = state;
    $("pageLoader").classList.toggle("hidden", !state);
    $("confirmOrderBtn").disabled = state;
}

function showThanks(data) {
    const orderId = data.order_id || "";
    const text = encodeURIComponent(`আসসালামু আলাইকুম, আমার অর্ডার আইডি ${orderId}। ডিজাইন কনফার্ম করতে চাই।`);
    const billHtml = (window.OrderBill && OrderBill.html(data.bill)) || "";
    modalCard.innerHTML = `
        <div class="thank-card">
            ${billHtml || `<h2>ধন্যবাদ!</h2><p>আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে।</p><div class="order-id">${esc(orderId)}</div>`}
            <p style="margin-top:14px">আমাদের ডিজাইনার আপনার WhatsApp এ যোগাযোগ করবেন।</p>
            <a class="chat-pill wa-pill" target="_blank" rel="noopener" href="https://wa.me/${ENV.WHATSAPP_NUMBER}?text=${text}">WhatsApp এ মেসেজ করুন</a>
            <p><button type="button" class="close-btn" id="thanksCloseBtn" style="width:auto;padding:0 18px;margin-top:14px">বন্ধ করুন</button></p>
        </div>`;
    modalCard.scrollTop = 0;
    $("thanksCloseBtn").addEventListener("click", () => location.reload());
}

function handleOrderSuccess(data, total, unit) {
    if (typeof GAInitiatePurchaseEvent === "function") {
        GAInitiatePurchaseEvent([{ id: App.product.id, name: App.product.name, quantity: App.qty, price: unit }], total, data.order_id);
    }
    if (window.trackEvent) window.trackEvent("order_placed", { product_id: App.product.id, variant_id: App.variant.id });
    setSubmitting(false);
    showThanks(data);
}

async function submitOrder() {
    if (submitting) return;
    const f = formValues();
    const error = validate(f);
    if (error) {
        alert(error);
        return;
    }

    const custom = customActive() ? collectCustomization() : { data: {}, note: "" };
    const amounts = currentAmounts();
    const unit = unitPrice();
    const total = amounts.total;

    const noteLines = [];
    if (f.note) noteLines.push(f.note);
    noteLines.push(`Delivery Type: ${f.deliveryType === "branch" ? "Courier Branch Delivery" : "Home Delivery"}`);
    if (f.receiver) noteLines.push(`Receiver: ${f.receiver}`);

    const payload = {
        customer: { name: f.name, phone: f.phone, whatsapp: f.whatsapp, district: f.district, address: f.address },
        products: [{
            product_type: "MAIN",
            reference_product: "",
            id: App.product.id,
            variant_id: App.variant.id,
            name: App.product.name,
            price: unit,
            quantity: App.qty,
            total_amount: unit * App.qty,
            is_customized: customActive(),
            customization_note: custom.note,
            customization_data: custom.data
        }],
        amount: { productTotal: amounts.subtotal, deliveryCharge: amounts.delivery, totalAmount: amounts.subtotal + amounts.delivery },
        note: noteLines.join("\n"),
        otp_required: false,
        coupon_code: App.couponCode,
        landing_page_code: ENV.LANDING_PAGE_CODE,
        ...window.getAttributionData()
    };

    setSubmitting(true);
    if (typeof GAInitiateCheckoutEvent === "function") {
        GAInitiateCheckoutEvent([{ id: App.product.id, name: App.product.name, quantity: App.qty, price: unit }], total);
    }
    if (window.trackEvent) window.trackEvent("checkout_start", { product_id: App.product.id, variant_id: App.variant.id });

    try {
        const { json } = await postJson(ORDER_ENDPOINT, payload);
        if (json.success) {
            handleOrderSuccess(json, total, unit);
        } else if (json.otp_required) {
            setSubmitting(false);
            showOtpVerifyModal({
                phone: json.phone || f.phone,
                message: json.message,
                purpose: json.order_otp ? "order" : "blocked",
                apiBase: ENV.API_BASE_URL,
                orderEndpoint: ORDER_ENDPOINT,
                orderPayload: payload,
                onSuccess: (data) => handleOrderSuccess(data, total, unit)
            });
        } else {
            setSubmitting(false);
            alert("অর্ডার সাবমিট করতে সমস্যা হয়েছে! দয়া করে আবার চেষ্টা করুন।\n" + (json.message || ""));
        }
    } catch (e) {
        console.error(e);
        setSubmitting(false);
        alert("ইন্টারনেট সংযোগ সমস্যা হয়েছে! দয়া করে আবার চেষ্টা করুন।");
    }
}

// ===== Events =====
$("openModalBtn").addEventListener("click", openModal);
$("closeModalBtn").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
$("confirmOrderBtn").addEventListener("click", submitOrder);

$("qtyMinus").addEventListener("click", () => { App.qty = Math.max(1, App.qty - 1); $("qtyValue").textContent = App.qty; refreshQuote(); });
$("qtyPlus").addEventListener("click", () => { App.qty = Math.min(50, App.qty + 1); $("qtyValue").textContent = App.qty; refreshQuote(); });
$("deliverydistrict").addEventListener("change", refreshQuote);

$("applyCouponBtn").addEventListener("click", () => {
    const code = $("couponCodeInput").value.trim();
    if (!code) { setCouponMessage("কুপন কোড লিখুন", false); return; }
    if (!isValidBDPhone($("phone").value)) { setCouponMessage("আগে সঠিক ফোন নম্বর দিন", false); return; }
    applyCoupon(code, false);
});

document.addEventListener("app:change", () => {
    if (!modal.classList.contains("open")) return;
    renderDynamicFields();
    $("modalTitle").textContent = `${currentTitle()} - অর্ডার`;
    refreshQuote();
});

document.addEventListener("app:ready", () => {
    window.bindOrderAttempt(["name", "phone", "deliverydistrict", "address"], () => ({
        customer: { name: $("name").value.trim(), phone: $("phone").value.trim(), district: $("deliverydistrict").value, address: $("address").value.trim() },
        products: [{ id: App.product.id, variant_id: App.variant.id, quantity: App.qty }]
    }), ".order-summary");
});

$("dynamicFields").addEventListener("input", (e) => {
    const group = e.target.closest(".input-group");
    if (group && e.target.value.trim()) group.classList.remove("has-error");
});