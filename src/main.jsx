import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const fallbackConfig = {
  plans: [],
  bankDetails: [],
  mfsAccounts: {},
  supportMessage: "Retry again or contact support."
};

const templates = [
  { id: "aura-fashion", name: "Aura Fashion", tag: "Popular", image: "/templates/fashion.png", description: "Clean lines and high-impact photography for premium apparel brands." },
  { id: "nexus-electronics", name: "Nexus Electronics", tag: "Dark mode", image: "/templates/electronics.png", description: "Modern tech-focused layout with product specs, category grids, and launch-ready sections." }
];

const sellerTemplates = [
  { id: "ecom1", name: "Ecom 1", path: "/?templatePreview=ecom1", description: "Noksha ecommerce storefront template." },
  { id: "ecom2", name: "Ecom 2", path: "/?templatePreview=ecom2", description: "BD ecommerce storefront template." }
];

const categoryIcons = [
  "bi-bag", "bi-phone", "bi-laptop", "bi-watch", "bi-gift", "bi-house", "bi-cup-hot", "bi-gem", "bi-controller", "bi-tags",
  "bi-basket", "bi-stars", "bi-lamp", "bi-book", "bi-flower1", "bi-smartwatch", "bi-camera", "bi-headphones", "bi-palette", "bi-tools",
  "bi-heart-pulse", "bi-car-front", "bi-bicycle", "bi-balloon", "bi-backpack", "bi-brush", "bi-cake2", "bi-capsule", "bi-cup-straw", "bi-egg-fried"
];

const emptyCategory = { name: "", slug: "", asset_type: "image", image_url: "", imageData: "", imageName: "", icon: "bi-bag" };
const emptySlider = { kicker: "", headline: "", description: "", button_text: "Shop now", button_url: "shop.html", image_url: "", imageData: "", imageName: "" };
const storefrontFallbackCategories = [
  { name: "Electronics", slug: "electronics", asset_type: "icon", icon: "bi-phone" },
  { name: "Fashion", slug: "fashion", asset_type: "icon", icon: "bi-handbag" },
  { name: "Grocery", slug: "grocery", asset_type: "icon", icon: "bi-basket" },
  { name: "Beauty", slug: "beauty", asset_type: "icon", icon: "bi-stars" },
  { name: "Home & Living", slug: "home", asset_type: "icon", icon: "bi-lamp" },
  { name: "Books", slug: "books", asset_type: "icon", icon: "bi-book" }
];
const heroImage = "https://lh3.googleusercontent.com/aida-public/AB6AXuBV0nD0bZgwgul3VyczK9OPPgD-2vwWoC767m1kqQ0ZcwNWs3bg2X6n9pG7AlXCFXvuKpX7dXsRUIUQgMg1O6Hk-tpxaqlhAU93zt7TDdEW1ld39ZP65UnnlK6YNWh1FDn23HoH3vEmn6YfTzJTe8CHHszfcrNMsBBg5r6beBiqvSHkLCZWLjfEbcf1nvmhqKK8-r4QYX81fxaoLDZ9T1Nwm-8aXkNiNbz6ww_W51jxIHxG6JPjGyNjUTdkWju9bAnPQJSckO91IA";
const analyticsImage = "https://lh3.googleusercontent.com/aida-public/AB6AXuApXK74BA5q3gXk9kNLMJ1y8A-BtDtGQrjRhJed8yj8SNY7SvbrjTv6EwosJP07DmeJHYTYz5C17wvsopSFugCxESLDZaKcUZ9RjpMOCwA5x3Z2mlY0CMfb6Bu6yx7Qk8M8PqNMDVp7Qm-sEewNWnMfU4-7OICpQJZwDiYa6tBGwGCxKLycbXBkOylCaCeJd3esaPwHsXIeQLG-1xIKm6kkxxYvEqH767BhH3TCJpq0X3X2SO3XVidGScP0J5bOZHJrn_MpMJKRLQ";
const supportImage = "https://lh3.googleusercontent.com/aida-public/AB6AXuD2RXQjZIyVji35XtG8tvHct2UKcgrVyrGoo61xHArWnBKYKxX1uWfp5Zz_RofD-4uLpvZCKzvTYgfjuifKYkpRZS67PxMQliW9knN7FF_WCOpwGcabdVNGPKTEGURlS7HPji5LiOy2cm8tex6Xy_8_XG1nG4e6fntKQ89WXt64FQF07k9AKg9qqkwEsGagw8f6NH1gvvSalV4vV-UBZZEp6zuKKDzYgBBk0ZUbHG0dngCLpJukwQR5cQlddc7BWRZptCoyVxopgw";
function money(value, currency = "BDT") {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: currency === "USD" ? 2 : 0 }).format(Number(value || 0));
}

function normalizeDiscount(discount) {
  const type = ["percentage", "amount"].includes(discount?.type) ? discount.type : "none";
  const value = Math.max(0, Number(discount?.value || 0));

  return { type, value: type === "percentage" ? Math.min(value, 100) : value };
}

function productDiscount(product, globalDiscount = null) {
  const own = normalizeDiscount({ type: product.discount_type, value: product.discount_value });
  return own.type !== "none" && own.value > 0 ? own : normalizeDiscount(globalDiscount);
}

function discountedPrice(price, discount) {
  const basePrice = Number(price || 0);
  const normalized = normalizeDiscount(discount);
  if (normalized.type === "percentage") return Math.max(0, basePrice - (basePrice * normalized.value / 100));
  if (normalized.type === "amount") return Math.max(0, basePrice - normalized.value);
  return basePrice;
}

function productPricing(product, globalDiscount = null) {
  const discount = productDiscount(product, globalDiscount);
  const basePrice = Number(product.base_price ?? product.price ?? 0);
  const price = Number(product.price ?? 0);
  const calculatedPrice = discountedPrice(basePrice, discount);
  const finalPrice = discount.type !== "none" && discount.value > 0 ? calculatedPrice : price;
  const compareAt = finalPrice < basePrice ? basePrice : Number(product.old_price ?? product.oldPrice ?? product.compare_at_price ?? 0);
  return {
    price: finalPrice,
    compareAt: compareAt > finalPrice ? compareAt : null,
    discountPercent: compareAt > finalPrice ? Math.round(((compareAt - finalPrice) / compareAt) * 100) : 0,
    discount
  };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" })[char]);
}

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { accept: "application/json", "content-type": "application/json", ...(options.headers || {}) }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "Request failed.");
  return payload;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

function Icon({ children }) {
  return <span className="material-symbols-outlined" aria-hidden="true">{children}</span>;
}

function TemplatePreviewFrame() {
  const params = new URLSearchParams(window.location.search);
  const templateId = params.get("templatePreview") === "ecom2" ? "ecom2" : "ecom1";
  const title = templateId === "ecom2" ? "BanglaCart ecommerce template" : "Noksha ecommerce template";
  const iframeParams = new URLSearchParams();
  if (params.get("preview")) iframeParams.set("preview", params.get("preview"));
  if (params.get("store")) iframeParams.set("store", params.get("store"));
  const query = iframeParams.toString();
  return <iframe className="template-preview-frame" title={title} src={`/ecom-templates/${templateId}/index.html${query ? `?${query}` : ""}`} />;
}

function App() {
  const [page, setPage] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const token = localStorage.getItem("sellerToken") || localStorage.getItem("userToken");
    if (params.get("templatePreview")) return "template-preview";
    if (params.get("storefront")) return "storefront";
    return params.get("dashboard") && token ? "seller-dashboard" : "home";
  });
  const [config, setConfig] = useState(fallbackConfig);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [modalTemplate, setModalTemplate] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const plans = config.plans;
  const selectedPlan = useMemo(() => plans.find((plan) => plan.id === selectedPlanId) || plans[1] || plans[0], [plans, selectedPlanId]);

  useEffect(() => {
    api("/api/config")
      .then((nextConfig) => {
        setConfig(nextConfig);
        setSelectedPlanId((current) => current || nextConfig.plans?.[1]?.id || nextConfig.plans?.[0]?.id || "");
      })
      .catch(console.error);
  }, []);

  function go(next) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function subscribe(plan) {
    setSelectedPlanId(plan.id);
    go("checkout");
  }

  return (
    <>
      {!["login", "verification", "seller-dashboard", "storefront", "template-preview"].includes(page) && <Header page={page} go={go} subscribe={() => selectedPlan && subscribe(selectedPlan)} />}
      {page === "home" && <Home plans={plans} go={go} subscribe={subscribe} openTemplate={setModalTemplate} />}
      {page === "plans" && <Plans plans={plans} subscribe={subscribe} />}
      {page === "checkout" && selectedPlan && <Checkout plan={selectedPlan} config={config} go={go} onSubmitted={(payment) => { setPendingPayment(payment); go("verification"); }} />}
      {page === "verification" && <Verification payment={pendingPayment} supportMessage={config.supportMessage} go={go} onApproved={() => { setSuccessMessage("Payment approved. Sign in to open your dashboard."); go("login"); }} />}
      {page === "login" && <Login go={go} successMessage={successMessage} />}
      {page === "seller-dashboard" && <SellerDashboard go={go} />}
      {page === "template-preview" && <TemplatePreviewFrame />}
      {page === "storefront" && <StandaloneStorefront />}
      {!["login", "verification", "seller-dashboard", "storefront", "template-preview"].includes(page) && <Footer />}
      {modalTemplate && <TemplateModal template={modalTemplate} close={() => setModalTemplate(null)} />}
    </>
  );
}

function Header({ page, go, subscribe }) {
  const loggedIn = Boolean(localStorage.getItem("sellerToken") || localStorage.getItem("userToken"));
  return (
    <header className="header">
      <nav className="nav">
        <button className="brand" onClick={() => go("home")}>Powerhouse E-com</button>
        <div className="nav-links">
          <button onClick={() => go("home")}>Features</button>
          <button onClick={() => go("home")}>Templates</button>
          <button className={page === "plans" ? "active" : ""} onClick={() => go("plans")}>Plans</button>
          <button onClick={() => go(loggedIn ? "seller-dashboard" : "login")}>{loggedIn ? "Dashboard" : "Login"}</button>
        </div>
        <button className="primary compact" onClick={() => loggedIn ? go("seller-dashboard") : subscribe()}>{loggedIn ? "Dashboard" : "Get Started"}</button>
      </nav>
    </header>
  );
}

function Home({ plans, go, subscribe, openTemplate }) {
  const featuredPlan = plans.find((plan) => plan.featured) || plans[0];
  return (
    <main>
      <section className="hero section">
        <div className="container hero-grid">
          <div className="reveal">
            <span className="eyebrow">WHITE-LABEL COMMERCE</span>
            <h1>Build Your Empire.<br /><span>E-commerce Elevated.</span></h1>
            <p>Professional storefront templates, subscription control, payment confirmation, and merchant dashboards in one platform.</p>
            <div className="actions"><button className="primary hero-cta" onClick={() => go("plans")}>Get Started <Icon>arrow_forward</Icon></button></div>
          </div>
          <div className="hero-art reveal delay"><div className="hero-image-frame"><img src={heroImage} alt="Powerhouse E-com platform preview" /></div></div>
        </div>
      </section>
      <section className="section white" id="features">
        <div className="container">
          <div className="section-title"><h2>Operations You Can Control</h2><p>Admins can update plans, payment accounts, confirmations, support messages, and subscription status without editing frontend code.</p></div>
          <div className="bento-grid">
            <article className="bento-card bento-wide"><div><div className="icon-box"><Icon>dashboard_customize</Icon></div><h3>Dynamic Admin Dashboard</h3><p>Manage plan details, bank instructions, Bkash/Nagad numbers, support text, and payment approvals.</p></div><div className="mini-dashboard"><span /><span /><div><i /><b /></div></div></article>
            <article className="bento-card bento-tall"><div className="icon-box secondary-icon"><Icon>cloud_upload</Icon></div><h3>Cloudflare Images</h3><p>Uploaded payment proof is sent through the backend to Cloudflare Images before storage.</p></article>
            <article className="bento-card bento-primary"><div className="icon-box light-icon"><Icon>notifications_active</Icon></div><h3>Telegram Review</h3><p>Admins receive payment notifications with proof links or transaction IDs and confirmation actions.</p></article>
            <article className="bento-card bento-stats"><div><strong>2</strong><span>Confirm endpoints</span></div><div><strong>3</strong><span>Payment methods</span></div><div><strong>24/7</strong><span>Support inbox</span></div><div><strong>100%</strong><span>Dynamic plans</span></div></article>
          </div>
        </div>
      </section>
      <section className="section" id="templates">
        <div className="container">
          <div className="split-title stitch-title"><div><h2>Launch with Store Templates</h2><p>Preview mobile-first storefronts and subscribe to activate your merchant account.</p></div><button className="browse-link" onClick={() => go("plans")}>Browse plans <Icon>chevron_right</Icon></button></div>
          <div className="template-grid">{templates.map((template) => <button className="template-card" key={template.id} onClick={() => openTemplate(template)}><img src={template.image} alt={`${template.name} template`} /><span className="template-overlay"><Icon>zoom_in</Icon> Preview</span><div><span>{template.tag}</span><h3>{template.name}</h3><p>{template.description}</p></div></button>)}</div>
        </div>
      </section>
      {featuredPlan && <section className="section white"><div className="container stitch-plan-cta"><div><h2>Start with {featuredPlan.name}</h2><p>{featuredPlan.description}</p><ul>{featuredPlan.features.map((feature) => <li key={feature}><Icon>check_circle</Icon>{feature}</li>)}</ul><button className="primary" onClick={() => subscribe(featuredPlan)}>Select Plan</button></div><aside className="featured-mini-plan"><span className="ribbon">Recommended</span><small>Most Popular</small><h3>{featuredPlan.name}</h3><div><strong>{money(featuredPlan.bdt)} BDT</strong><span>/30 days</span></div><p>${money(featuredPlan.usd, "USD")} USD</p><i /><i /><i /></aside></div></section>}
    </main>
  );
}

function Plans({ plans, subscribe }) {
  return (
    <main className="plans-page">
      <section className="plans-hero"><div className="container section-title"><h1>Choose the Perfect <span>Scale</span></h1><p>Plan names, prices, descriptions, and features are loaded from the backend.</p><div className="period-pill"><Icon>info</Icon> All plans are for a 30-day subscription period.</div></div></section>
      <section className="plans-grid-section"><div className="container"><div className="plan-grid">{plans.map((plan) => <article className={`plan-card ${plan.featured ? "featured" : ""}`} key={plan.id}>{plan.featured && <span className="badge">Most popular</span>}<h2>{plan.name}</h2><p>{plan.description}</p><div className="price"><strong>{money(plan.bdt)} BDT</strong><span>${money(plan.usd, "USD")} USD</span></div><small>30 days subscription</small><ul>{plan.features.map((feature) => <li key={feature}><Icon>check_circle</Icon>{feature}</li>)}</ul><button className={plan.featured ? "primary" : "secondary"} onClick={() => subscribe(plan)}>Subscribe</button></article>)}</div></div></section>
      <section className="plans-bento-section"><div className="container plans-bento"><article className="plan-visual-card analytics-card"><img src={analyticsImage} alt="E-commerce analytics dashboard" /><div><h3>Merchant Analytics</h3><p>Users get a dashboard once the admin approves their subscription.</p></div></article><article className="plan-color-card primary-card"><Icon>security</Icon><div><h3>Manual Approval</h3><p>Bank, Bkash, and Nagad confirmations stay under admin control.</p></div></article><article className="plan-color-card secondary-card"><Icon>flash_on</Icon><div><h3>Fast Updates</h3><p>Edit plans and payment accounts from the admin panel.</p></div></article><article className="plan-visual-card support-card"><img src={supportImage} alt="Customer support representative" /><div><h3>Support Inbox</h3><p>User messages from the verification screen appear in the admin dashboard.</p></div></article></div></section>
    </main>
  );
}

function Checkout({ plan, config, go, onSubmitted }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", transactionId: "" });
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleProofUpload(event) {
    const file = event.target.files?.[0] || null;
    setProofFile(file);
    setProofPreview(file ? URL.createObjectURL(file) : "");
    setError("");
  }

  async function confirmPayment() {
    setLoading(true);
    setError("");
    try {
      const proofImageData = proofFile ? await fileToDataUrl(proofFile) : "";
      const payload = { ...form, planId: plan.id, method: "bank", proofImageData, proofImageName: proofFile?.name || "" };
      const payment = await api("/api/payments", { method: "POST", body: JSON.stringify(payload) });
      onSubmitted({ ...payment, email: form.email });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="checkout-page">
      <div className="container checkout-grid">
        <section className="checkout-main">
          <button className="ghost back" onClick={() => go("plans")}><Icon>arrow_back</Icon> Plans</button>
          <h1>Create your merchant account</h1>
          <p className="muted">Your account activates after admin payment approval.</p>
          <div className="form-grid">
            <label>Full Name<input value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="John Doe" /></label>
            <label>Email Address<input value={form.email} onChange={(event) => update("email", event.target.value)} type="email" placeholder="john@example.com" /></label>
            <label className="wide password-field">Password<input value={form.password} onChange={(event) => update("password", event.target.value)} type="password" placeholder="Minimum 8 characters" /><small>This password is used after approval.</small></label>
          </div>
          <div className="instruction-card">
            <h3><Icon>info</Icon> Transfer Instructions</h3>
            {config.bankDetails.map((row) => <p key={row.label}><span>{row.label}</span><strong>{row.value}</strong></p>)}
            <small>Upload your bank payment screenshot. The API will upload it to Cloudflare Images.</small>
            <label className="upload-box"><Icon>image</Icon><span>Upload payment screenshot</span><small>Screenshot proof is required for bank transfer.</small><input accept="image/*" type="file" onChange={handleProofUpload} /></label>
            {proofPreview && <div className="proof-preview"><img src={proofPreview} alt="Payment proof preview" /><span>{proofFile?.name}</span></div>}
            {error && <div className="proof-error"><Icon>error</Icon>{error}</div>}
          </div>
        </section>
        <aside className="summary-card glass-panel">
          <h2>Order summary</h2>
          <div className="summary-plan"><div><strong>{plan.name}</strong><span>30 days duration</span></div><b>${money(plan.usd, "USD")}</b></div>
          <p><span>Subtotal</span><strong>{money(plan.bdt)} BDT</strong></p>
          <div className="summary-total"><span>Total payable</span><strong>{money(plan.bdt)} BDT</strong><small>${money(plan.usd, "USD")} USD</small></div>
          <button className="primary full" disabled={loading} onClick={confirmPayment}>{loading ? "Submitting..." : "Confirm payment"} <Icon>arrow_forward</Icon></button>
        </aside>
      </div>
    </main>
  );
}

function Verification({ payment, supportMessage, go, onApproved }) {
  const [status, setStatus] = useState("pending");
  const [adminMessage, setAdminMessage] = useState("");
  const [supportText, setSupportText] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!payment?.paymentId) return;
    const poll = async () => {
      const result = await api(`/api/payment-status?paymentId=${payment.paymentId}`).catch(() => null);
      if (!result) return;
      setStatus(result.status);
      setAdminMessage(result.adminMessage || "");
      if (result.status === "approved") window.setTimeout(onApproved, 1200);
    };
    poll();
    const timer = window.setInterval(poll, 5000);
    return () => window.clearInterval(timer);
  }, [payment, onApproved]);

  async function sendSupport(event) {
    event.preventDefault();
    await api("/api/support-messages", { method: "POST", body: JSON.stringify({ email: payment?.email, paymentId: payment?.paymentId, message: supportText }) });
    setSent(true);
    setSupportText("");
  }

  return (
    <div className="verification-shell">
      <header className="verification-header"><div className="container"><span className="brand">Powerhouse E-com</span><span className="secure-session"><Icon>verified_user</Icon> Secure Session</span></div></header>
      <main className="verification">
        <section className="glass verification-card">
          <div className="verification-spinner"><span className="spinner-base" /><span className="spinner-ring" /><span className="spinner-icon"><Icon>{status === "approved" ? "check_circle" : status === "rejected" ? "error" : "account_balance_wallet"}</Icon></span></div>
          <h1>{status === "approved" ? "Payment Approved" : status === "rejected" ? "Payment Rejected" : "Verifying Your Payment..."}</h1>
          <p>{status === "approved" ? "Your subscription is active. Redirecting to login." : status === "rejected" ? (adminMessage || supportMessage) : "Please wait while the admin confirms your transaction. This page updates automatically."}</p>
          {status === "rejected" && <button className="primary full" onClick={() => go("checkout")}>Retry payment</button>}
          <form className="report-box" onSubmit={sendSupport}><label>Contact support<textarea value={supportText} onChange={(event) => setSupportText(event.target.value)} placeholder="Tell admin what happened" /></label><button className="secondary compact">Send message</button>{sent && <small>Message sent to admin dashboard.</small>}</form>
          <footer><span><Icon>id_card</Icon> {payment?.paymentId || "No payment"}</span><span><Icon>hourglass_top</Icon> {status}</span></footer>
        </section>
      </main>
    </div>
  );
}

function Login({ go, successMessage }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const result = await api("/api/auth/login", { method: "POST", body: JSON.stringify(form) });
      if (result.role === "admin") {
        localStorage.setItem("adminToken", result.token);
        window.location.href = result.redirectTo || "/admin/";
        return;
      }

      localStorage.setItem("sellerToken", result.token);
      localStorage.removeItem("userToken");
      window.location.href = result.redirectTo || "/seller/";
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <main className="login-page">
      <section className="login-card">
        <button className="brand login-brand" onClick={() => go("home")}>Powerhouse E-com</button>
        <p>Admins open the admin dashboard. Sellers open the seller dashboard.</p>
        {successMessage && <div className="success"><Icon>verified</Icon> {successMessage}</div>}
        <form onSubmit={submit}>
          <label>Email<div className="input-icon"><Icon>person</Icon><input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@company.com" /></div></label>
          <label>Password<div className="input-icon"><Icon>lock</Icon><input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} type="password" placeholder="Password" /></div></label>
          {error && <div className="proof-error"><Icon>error</Icon>{error}</div>}
          <button className="primary full">Sign in <Icon>arrow_forward</Icon></button>
        </form>
        <p>Do not have an account? <button onClick={() => go("plans")}>View plans</button></p>
      </section>
    </main>
  );
}

function SellerDashboard({ go }) {
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [notifications, setNotifications] = useState({ unreadCount: 0, notifications: [] });
  const [section, setSection] = useState("dashboard");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [orderSearchTerm, setOrderSearchTerm] = useState("");
  const [storeForm, setStoreForm] = useState({
    domain: "",
    template: "ecom1",
    store_name: "",
    store_description: "",
    logo_url: "",
    logoImageData: "",
    logoImageName: "",
    banner_url: "",
    bannerImageData: "",
    bannerImageName: "",
    categories: [{ ...emptyCategory }]
  });
  const [contentForm, setContentForm] = useState({
      hero: { kicker: "", headline: "", description: "", button_text: "Shop now", button_url: "shop.html" },
      sliders: [{ ...emptySlider }],
      trending_product_ids: [],
      product_discount: { type: "none", value: "" }
  });
  const emptyProductForm = { name: "", slug: "", category_slug: "", price: "", stock: "", sku: "", image_url: "", imageData: "", imageName: "", discount_type: "none", discount_value: "", active: true };
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [editingProductId, setEditingProductId] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [posForm, setPosForm] = useState({ customerName: "", customerPhone: "", customerEmail: "", productId: "", quantity: "1", discount: "0", tax: "0", paymentStatus: "paid" });
  const token = localStorage.getItem("sellerToken") || localStorage.getItem("userToken") || "";

  const sellerApi = (path, options = {}) => api(path, { ...options, headers: { authorization: `Bearer ${token}`, ...(options.headers || {}) } });
  const orderStatusOptions = ["pending_confirmation", "confirmed_in_progress", "ready_for_delivery", "delivered", "cancelled"];
  const normalizedOrderSearch = orderSearchTerm.trim().toLowerCase();
  const activeOrders = orders.filter((order) => {
    if (order.status === "delivered") return false;
    if (!normalizedOrderSearch) return true;
    const itemText = (order.items || []).map((item) => [
      item.product_name,
      item.name,
      item.sku,
      item.product?.name,
      item.product?.sku
    ].filter(Boolean).join(" ")).join(" ");
    return [
      order.order_number,
      order.customer?.name,
      order.customer?.phone,
      order.customer?.email,
      order.source,
      itemText
    ].filter(Boolean).join(" ").toLowerCase().includes(normalizedOrderSearch);
  });
  const activeProducts = products.filter((product) => product.active);
  const globalProductDiscount = normalizeDiscount(contentForm.product_discount);
  const selectedProduct = activeProducts.find((product) => String(product.id) === String(posForm.productId));
  const selectedProductPrice = selectedProduct ? productPricing(selectedProduct, globalProductDiscount).price : 0;
  const planLimit = dashboard?.limits?.productLimit ?? null;
  const productsUsed = dashboard?.limits?.productsUsed ?? products.length;
  const productLimitText = planLimit === null ? "Unlimited" : `${productsUsed}/${planLimit}`;
  const selectedTemplate = sellerTemplates.find((template) => template.id === storeForm.template) || sellerTemplates[0];
  const recentOrders = [...orders].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 8);
  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const monthlySales = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      return { key, label: date.toLocaleString("en-US", { month: "short" }), year: date.getFullYear(), total: 0, orders: 0 };
    });
    const monthMap = new Map(months.map((month) => [month.key, month]));
    orders.forEach((order) => {
      const rawDate = order.created_at || order.updated_at;
      if (!rawDate) return;
      const date = new Date(rawDate);
      if (Number.isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = monthMap.get(key);
      if (bucket) {
        bucket.total += Number(order.total || 0);
        bucket.orders += 1;
      }
    });
    return months;
  }, [orders]);

  useEffect(() => {
    if (!token) {
      go("login");
      return;
    }

    const handleLoadError = (err) => {
        if (err.message === "Unauthorized.") {
          localStorage.removeItem("sellerToken");
          localStorage.removeItem("userToken");
          go("login");
          return;
        }
        setError(err.message);
    };
    const refreshSilently = () => loadSellerData(false).catch(handleLoadError);

    loadSellerData(true)
      .catch(handleLoadError)
      .finally(() => setLoading(false));

    const interval = window.setInterval(refreshSilently, 15000);
    const refreshOnFocus = () => refreshSilently();
    const refreshOnVisibility = () => {
      if (!document.hidden) refreshSilently();
    };

    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnVisibility);
    };
  }, []);

  async function loadSellerData(hydrateForms = true) {
    const [dashboardPayload, ordersPayload, productsPayload, notificationPayload, contentPayload] = await Promise.all([
      sellerApi("/api/seller/dashboard"),
      sellerApi("/api/seller/orders?include_delivered=1"),
      sellerApi("/api/seller/products"),
      sellerApi("/api/seller/notifications"),
      sellerApi("/api/seller/store/content-settings").catch(() => ({}))
    ]);
    setDashboard(dashboardPayload);
    setOrders(ordersPayload || []);
    setProducts(productsPayload || []);
    setNotifications(notificationPayload || { unreadCount: 0, notifications: [] });
    if (hydrateForms) {
      setStoreForm({
        domain: dashboardPayload?.seller?.domain || "",
        template: ["ecom1", "ecom2"].includes(dashboardPayload?.seller?.template) ? dashboardPayload.seller.template : "ecom1",
        store_name: dashboardPayload?.seller?.store_name || dashboardPayload?.seller?.name || "",
        store_description: dashboardPayload?.seller?.store_description || "",
        logo_url: dashboardPayload?.seller?.logo_url || "",
        logoImageData: "",
        logoImageName: "",
        banner_url: dashboardPayload?.seller?.banner_url || "",
        bannerImageData: "",
        bannerImageName: "",
        categories: dashboardPayload?.seller?.categories?.length ? dashboardPayload.seller.categories.map((category) => ({ ...emptyCategory, ...category })) : [{ ...emptyCategory }]
      });
      setContentForm({
        hero: { kicker: "", headline: "", description: "", button_text: "Shop now", button_url: "shop.html", ...(contentPayload?.hero || {}) },
        sliders: contentPayload?.sliders?.length ? contentPayload.sliders.map((slide) => ({ ...emptySlider, ...slide, imageData: "", imageName: "" })) : [{ ...emptySlider }],
        trending_product_ids: (contentPayload?.trending_product_ids || []).map(String),
        product_discount: { type: "none", value: "", ...(contentPayload?.product_discount || {}) }
      });
    }
    syncPreviewProductCache(productsPayload || [], dashboardPayload?.seller || {}, contentPayload || {});
  }

  function previewProductsPayload(productList, globalDiscount = contentForm.product_discount) {
    return productList.filter((product) => product.active).map((product) => ({
      ...productPricing(product, globalDiscount),
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category_slug || "featured",
      category_slug: product.category_slug || "featured",
      base_price: product.price,
      price: productPricing(product, globalDiscount).price,
      oldPrice: productPricing(product, globalDiscount).compareAt,
      old_price: productPricing(product, globalDiscount).compareAt,
      compare_at_price: productPricing(product, globalDiscount).compareAt,
      discount_type: product.discount_type,
      discount_value: product.discount_value,
      stock: product.stock,
      sku: product.sku,
      image: product.image_url,
      image_url: product.image_url,
      rating: 4.8,
      created_at: product.created_at,
      discount: productPricing(product, globalDiscount).discountPercent,
      active: product.active
    }));
  }

  function syncPreviewProductCache(productList, sellerPayload = dashboard?.seller || {}, contentPayload = contentForm) {
    const cached = localStorage.getItem("powerhouseStorePreview");
    if (!cached) return;
    try {
      const preview = JSON.parse(cached);
      if (!preview?.expiresAt || preview.expiresAt <= Date.now()) {
        localStorage.removeItem("powerhouseStorePreview");
        return;
      }
      localStorage.setItem("powerhouseStorePreview", JSON.stringify({
        ...preview,
        store: {
          ...(preview.store || {}),
          name: sellerPayload.store_name || sellerPayload.name || preview.store?.name || "Store",
          domain: sellerPayload.domain || preview.store?.domain || "preview",
          template: ["ecom1", "ecom2"].includes(sellerPayload.template) ? sellerPayload.template : (preview.store?.template || "ecom1"),
          description: sellerPayload.store_description || preview.store?.description || "",
          logo_url: sellerPayload.logo_url || preview.store?.logo_url || "",
          banner_url: sellerPayload.banner_url || preview.store?.banner_url || "",
          categories: sellerPayload.categories || preview.store?.categories || [],
          settings: contentPayload || preview.store?.settings || {}
        },
        products: previewProductsPayload(productList, contentPayload.product_discount)
      }));
    } catch {
      localStorage.removeItem("powerhouseStorePreview");
    }
  }

  async function runAction(action, success) {
    setWorking(true);
    setError("");
    setNotice("");
    try {
      await action();
      await loadSellerData();
      if (success) setNotice(success);
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function updateOrder(order, status) {
    await runAction(() => sellerApi(`/api/seller/orders/${order.id}`, {
      method: "PUT",
      body: JSON.stringify({ status, payment_status: order.payment_status || "unpaid", notes: order.notes || "" })
    }), "Order status updated.");
  }

  function generateReceipt(order) {
    const seller = dashboard?.seller || {};
    const storeName = storeForm.store_name || seller.store_name || seller.name || "Store";
    const logo = storeForm.logoImageData || storeForm.logo_url || seller.logo_url || "";
    const customer = order.customer || {};
    const shipping = order.shipping_address || {};
    const address = customer.address || [shipping.address, shipping.area, shipping.district].filter(Boolean).join(", ") || "Not provided";
    const items = order.items || [];
    const receiptNumber = order.order_number || `ORD-${order.id}`;
    const created = order.created_at ? new Date(order.created_at).toLocaleString() : new Date().toLocaleString();
    const rows = items.length ? items.map((item) => `
      <tr>
        <td><strong>${escapeHtml(item.product_name || "Product")}</strong><small>${escapeHtml(item.sku || "")}</small></td>
        <td>${escapeHtml(item.quantity || 0)}</td>
        <td>${money(item.unit_price)} BDT</td>
        <td>${money(item.line_total)} BDT</td>
      </tr>
    `).join("") : `<tr><td colspan="4" class="empty">No item details available.</td></tr>`;
    const receiptHtml = `<!doctype html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>Receipt ${escapeHtml(receiptNumber)}</title>
        <style>
          *{box-sizing:border-box}body{margin:0;background:#f7f3ed;color:#2f2a26;font-family:Inter,Arial,sans-serif}.toolbar{display:flex;justify-content:flex-end;gap:10px;padding:18px 24px}.toolbar button{border:0;border-radius:10px;background:#2f2a26;color:#fff;padding:10px 14px;font-weight:700}.receipt{width:min(860px,calc(100% - 32px));margin:0 auto 32px;background:#fffdfa;border:1px solid #e9e1d8;border-radius:18px;padding:34px;box-shadow:0 14px 40px rgba(61,47,39,.08)}header{display:flex;justify-content:space-between;gap:24px;border-bottom:1px solid #e9e1d8;padding-bottom:22px}.brand{display:flex;gap:14px;align-items:center}.brand img{width:64px;height:64px;border-radius:16px;object-fit:cover}.brand-mark{width:64px;height:64px;border-radius:16px;background:#b86649;color:#fff;display:grid;place-items:center;font-size:26px;font-weight:800}.brand h1{margin:0;font-size:26px}.brand p,.meta p,.box p{margin:4px 0;color:#7c746e}.meta{text-align:right}.meta strong{display:block;font-size:18px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:24px 0}.box{border:1px solid #e9e1d8;border-radius:14px;padding:16px}h2{font-size:14px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 10px;color:#b86649}table{width:100%;border-collapse:collapse;margin-top:18px}th{text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#7c746e;border-bottom:1px solid #e9e1d8;padding:12px}td{border-bottom:1px solid #eee8e2;padding:14px 12px;vertical-align:top}td small{display:block;color:#7c746e;margin-top:3px}.empty{text-align:center;color:#7c746e}.totals{margin-left:auto;width:min(340px,100%);padding-top:18px}.totals div{display:flex;justify-content:space-between;padding:8px 0}.totals .grand{border-top:1px solid #e9e1d8;margin-top:8px;padding-top:14px;font-size:20px;font-weight:800}.note{margin-top:26px;color:#7c746e;border-top:1px solid #e9e1d8;padding-top:18px}@media print{body{background:#fff}.toolbar{display:none}.receipt{width:100%;margin:0;border:0;box-shadow:none;border-radius:0}@page{margin:16mm}}@media(max-width:640px){header,.grid{grid-template-columns:1fr;display:grid}.meta{text-align:left}.receipt{padding:22px}}
        </style>
      </head>
      <body>
        <div class="toolbar"><button onclick="window.print()">Print / Save PDF</button></div>
        <main class="receipt">
          <header>
            <div class="brand">${logo ? `<img src="${escapeHtml(logo)}" alt="">` : `<div class="brand-mark">${escapeHtml(storeName.charAt(0).toUpperCase())}</div>`}<div><h1>${escapeHtml(storeName)}</h1><p>${escapeHtml(seller.email || "")}</p><p>${escapeHtml((seller.domain || storeForm.domain || "store") + ".powerhouse")}</p></div></div>
            <div class="meta"><strong>Receipt</strong><p>${escapeHtml(receiptNumber)}</p><p>${escapeHtml(created)}</p></div>
          </header>
          <section class="grid">
            <div class="box"><h2>Customer</h2><p><strong>${escapeHtml(customer.name || "Walk-in customer")}</strong></p><p>${escapeHtml(customer.phone || "")}</p><p>${escapeHtml(customer.email || "")}</p><p>${escapeHtml(address)}</p></div>
            <div class="box"><h2>Order</h2><p>Status: <strong>${escapeHtml(statusLabel(order.status))}</strong></p><p>Payment: <strong>${escapeHtml(order.payment_status || "unpaid")}</strong></p><p>Source: ${escapeHtml(order.source || "storefront")}</p></div>
          </section>
          <table><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
          <section class="totals">
            <div><span>Subtotal</span><strong>${money(order.subtotal)} BDT</strong></div>
            <div><span>Discount</span><strong>${money(order.discount)} BDT</strong></div>
            <div><span>Tax</span><strong>${money(order.tax)} BDT</strong></div>
            <div class="grand"><span>Total</span><strong>${money(order.total)} BDT</strong></div>
          </section>
          ${order.notes ? `<p class="note">${escapeHtml(order.notes)}</p>` : ""}
        </main>
      </body>
      </html>`;
    const receiptWindow = window.open("", "_blank");
    if (!receiptWindow) {
      setError("Allow popups to generate the receipt.");
      return;
    }
    receiptWindow.document.write(receiptHtml);
    receiptWindow.document.close();
  }

  async function saveStore(event) {
    event.preventDefault();
    await runAction(async () => {
      await sellerApi("/api/seller/store", {
        method: "PUT",
        body: JSON.stringify({
          ...storeForm,
          categories: storeForm.categories.filter((category) => category.name.trim()).map((category) => ({
            ...category,
            slug: category.slug || slugify(category.name)
          }))
        })
      });
      await sellerApi("/api/seller/store/content-settings", {
        method: "PUT",
        body: JSON.stringify({
          settings: {
            ...contentForm,
            sliders: contentForm.sliders.filter((slide) => slide.headline.trim() || slide.image_url || slide.imageData),
            trending_product_ids: contentForm.trending_product_ids || [],
            product_discount: normalizeDiscount(contentForm.product_discount)
          }
        })
      });
    }, "Store settings saved.");
  }

  async function handleStoreImage(field, file) {
    const data = file ? await fileToDataUrl(file) : "";
    setStoreForm((current) => ({ ...current, [`${field}ImageData`]: data, [`${field}ImageName`]: file?.name || "" }));
  }

  async function handleCategoryImage(index, file) {
    const data = file ? await fileToDataUrl(file) : "";
    setStoreForm((current) => ({
      ...current,
      categories: current.categories.map((category, categoryIndex) => categoryIndex === index ? { ...category, imageData: data, imageName: file?.name || "" } : category)
    }));
  }

  function updateCategory(index, field, value) {
    setStoreForm((current) => ({
      ...current,
      categories: current.categories.map((category, categoryIndex) => categoryIndex === index ? { ...category, [field]: value } : category)
    }));
  }

  function addCategory() {
    setStoreForm((current) => ({ ...current, categories: [...current.categories, { ...emptyCategory }] }));
  }

  function removeCategory(index) {
    setStoreForm((current) => ({ ...current, categories: current.categories.filter((_, categoryIndex) => categoryIndex !== index) }));
  }

  function updateHero(field, value) {
    setContentForm((current) => ({ ...current, hero: { ...current.hero, [field]: value } }));
  }

  function updateSlider(index, field, value) {
    setContentForm((current) => ({
      ...current,
      sliders: current.sliders.map((slide, slideIndex) => slideIndex === index ? { ...slide, [field]: value } : slide)
    }));
  }

  async function handleSliderImage(index, file) {
    const data = file ? await fileToDataUrl(file) : "";
    setContentForm((current) => ({
      ...current,
      sliders: current.sliders.map((slide, slideIndex) => slideIndex === index ? { ...slide, imageData: data, imageName: file?.name || "" } : slide)
    }));
  }

  function addSlider() {
    setContentForm((current) => ({ ...current, sliders: [...current.sliders, { ...emptySlider }] }));
  }

  function removeSlider(index) {
    setContentForm((current) => ({ ...current, sliders: current.sliders.filter((_, slideIndex) => slideIndex !== index) }));
  }

  function toggleTrendingProduct(productId) {
    const id = String(productId);
    setContentForm((current) => {
      const selected = current.trending_product_ids || [];
      return {
        ...current,
        trending_product_ids: selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]
      };
    });
  }

  function previewTemplate(templateId = storeForm.template) {
    const template = sellerTemplates.find((item) => item.id === templateId) || sellerTemplates[0];
    const previewStore = { ...storeForm, template: templateId };
    localStorage.setItem("powerhouseStorePreview", JSON.stringify({
      expiresAt: Date.now() + 30 * 60 * 1000,
      store: {
        name: previewStore.store_name || dashboard?.seller?.name || "Store",
        domain: previewStore.domain || "preview",
        template: templateId,
        description: previewStore.store_description || "",
        logo_url: previewStore.logoImageData || previewStore.logo_url || "",
        banner_url: previewStore.bannerImageData || previewStore.banner_url || "",
        categories: previewStore.categories.filter((category) => category.name.trim()).map((category) => ({
          name: category.name,
          slug: category.slug || slugify(category.name),
          asset_type: category.asset_type,
          image_url: category.imageData || category.image_url || "",
          icon: category.icon || "bi-tags"
        })),
        settings: {
          ...contentForm,
          sliders: contentForm.sliders.map((slide) => ({ ...slide, image_url: slide.imageData || slide.image_url || "" })),
          trending_product_ids: contentForm.trending_product_ids || [],
          product_discount: normalizeDiscount(contentForm.product_discount)
        }
      },
      products: previewProductsPayload(products, contentForm.product_discount)
    }));
    setStoreForm((current) => ({ ...current, template: templateId }));
    window.open(`${template.path}&preview=1&store=${encodeURIComponent(previewStore.domain || "preview")}`, "_blank", "noopener,noreferrer");
  }

  async function handleProductImage(file) {
    const data = file ? await fileToDataUrl(file) : "";
    setProductForm((current) => ({ ...current, imageData: data, imageName: file?.name || "" }));
  }

  function resetProductForm() {
    setProductForm(emptyProductForm);
    setEditingProductId(null);
  }

  function viewProduct(product) {
    setViewingProduct(product);
  }

  function editProduct(product) {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name || "",
      slug: product.slug || "",
      category_slug: product.category_slug || "",
      price: product.price ?? "",
      stock: product.stock ?? "",
      sku: product.sku || "",
      image_url: product.image_url || "",
      imageData: "",
      imageName: "",
      discount_type: product.discount_type || "none",
      discount_value: product.discount_value ?? "",
      active: product.active !== false
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return;
    await runAction(() => sellerApi(`/api/seller/products/${product.id}`, {
      method: "DELETE"
    }), "Product deleted.");
    if (String(editingProductId) === String(product.id)) resetProductForm();
    if (String(viewingProduct?.id) === String(product.id)) setViewingProduct(null);
  }

  async function saveProduct(event) {
    event.preventDefault();
    const endpoint = editingProductId ? `/api/seller/products/${editingProductId}` : "/api/seller/products";
    await runAction(() => sellerApi(endpoint, {
      method: editingProductId ? "PUT" : "POST",
      body: JSON.stringify({
        ...productForm,
        slug: productForm.slug || slugify(productForm.name),
        price: Number(productForm.price || 0),
        compare_at_price: null,
        discount_type: productForm.discount_type || "none",
        discount_value: Number(productForm.discount_value || 0),
        category_slug: productForm.category_slug || null,
        stock: Number(productForm.stock || 0),
        image_url: productForm.image_url || null,
        imageData: productForm.imageData || null,
        imageName: productForm.imageName || null,
        active: Boolean(productForm.active)
      })
    }), editingProductId ? "Product updated." : "Product created.");
    resetProductForm();
  }

  async function createPosOrder(event) {
    event.preventDefault();
    if (!selectedProduct) {
      setError("Select a product for the POS order.");
      return;
    }
    await runAction(() => sellerApi("/api/seller/pos/orders", {
      method: "POST",
      body: JSON.stringify({
        customer: {
          name: posForm.customerName || "Walk-in customer",
          email: posForm.customerEmail || null,
          phone: posForm.customerPhone || null
        },
        items: [{ product_id: selectedProduct.id, quantity: Number(posForm.quantity || 1) }],
        discount: Number(posForm.discount || 0),
        tax: Number(posForm.tax || 0),
        payment_status: posForm.paymentStatus,
        notes: "Created from seller dashboard POS."
      })
    }), "POS order created.");
    setPosForm({ customerName: "", customerPhone: "", customerEmail: "", productId: "", quantity: "1", discount: "0", tax: "0", paymentStatus: "paid" });
  }

  async function markNotificationsRead() {
    await runAction(() => sellerApi("/api/seller/notifications/read-all", { method: "PATCH", body: JSON.stringify({}) }), "Notifications marked as read.");
  }

  const active = dashboard?.payments?.find((payment) => payment.status === "approved");
  const plan = dashboard?.plan;
  const stats = dashboard?.stats || {};
  const posTotal = selectedProduct ? Math.max(0, selectedProductPrice * Number(posForm.quantity || 1) - Number(posForm.discount || 0) + Number(posForm.tax || 0)) : 0;
  const menu = [
    ["dashboard", "space_dashboard", "Dashboard"],
    ["orders", "receipt_long", "Orders"],
    ["products", "inventory_2", "Products"],
    ["categories", "category", "Categories"],
    ["pos", "point_of_sale", "POS"],
    ["settings", "settings", "Settings"],
    ["preview", "visibility", "Preview Website"],
    ["notifications", "notifications", "Notifications"]
  ];

  return (
    <main className="seller-console">
      <aside className="seller-menu">
        <button className="seller-brand" onClick={() => setSection("dashboard")}>
          <span className="seller-brand-mark">P</span>
          <span><strong>Powerhouse</strong><small>Seller admin</small></span>
        </button>
        <div className="seller-menu-list">
          {menu.map(([key, icon, label]) => (
            <button key={key} className={`seller-menu-link ${section === key ? "active" : ""}`} onClick={() => key === "preview" ? previewTemplate() : setSection(key)}>
              <Icon>{icon}</Icon><span>{label}</span>{key === "notifications" && notifications.unreadCount > 0 && <b>{notifications.unreadCount}</b>}
            </button>
          ))}
        </div>
      </aside>
      <section className="seller-page">
        <nav className="seller-navbar">
          <div>
            <h4>{menu.find(([key]) => key === section)?.[2] || "Dashboard"}</h4>
            <span>{dashboard?.seller?.domain ? `${dashboard.seller.domain}.powerhouse` : "Seller workspace"}</span>
          </div>
          <div className="seller-navbar-actions">
            <button className="seller-outline" onClick={() => previewTemplate()}><Icon>visibility</Icon> Preview</button>
            <button className="seller-logout" onClick={() => { localStorage.removeItem("sellerToken"); localStorage.removeItem("userToken"); go("login"); }}>Logout</button>
          </div>
        </nav>

        <div className="seller-content">
          {error && <div className="seller-alert danger">{error}</div>}
          {notice && <div className="seller-alert success">{notice}</div>}
          {loading ? <div className="seller-card seller-loading">Loading seller dashboard...</div> : <>
            {section === "dashboard" && <div className="seller-stack">
              <div className="seller-hero-card">
                <div className="seller-avatar">{(dashboard?.seller?.name || "Seller").split(" ").map((part) => part[0]).join("").slice(0, 2)}</div>
                <div>
                  <span className="seller-eyebrow">Seller Overview</span>
                  <h1>{dashboard?.seller?.name}</h1>
                  <p>{dashboard?.seller?.email} · {dashboard?.seller?.template} template</p>
                </div>
                <div className="seller-plan-chip">{plan?.name || "No active plan"}</div>
              </div>
              <div className="seller-stats-grid">
                <SellerStat icon="receipt_long" label="Orders" value={stats.orders || 0} />
                <SellerStat icon="pending_actions" label="Pending" value={stats.pendingOrders || 0} />
                <SellerStat icon="inventory_2" label="Products" value={stats.products || 0} />
                <SellerStat icon="payments" label="Revenue" value={`${money(totalRevenue)} BDT`} />
              </div>
              <div className="seller-dashboard-grid">
                <SalesChart months={monthlySales} />
                <div className="seller-card">
                  <h5>Plan Capacity</h5>
                  <div className="seller-capacity"><strong>{productLimitText}</strong><span>Products used</span></div>
                  <p className="seller-muted">Product creation is enforced by your active subscription plan.</p>
                </div>
              </div>
              <SellerTable title="Most Recent Orders" headers={["Order", "Customer", "Source", "Total", "Status", "Receipt"]} rows={recentOrders.map((order) => [
                order.order_number,
                order.customer?.name || "Walk-in",
                order.source,
                `${money(order.total)} BDT`,
                <StatusBadge status={order.status} />,
                <button className="seller-outline seller-inline-action" type="button" onClick={() => generateReceipt(order)}><Icon>receipt</Icon> Receipt</button>
              ])} empty="No orders yet." />
            </div>}

            {section === "orders" && <SellerTable
              title="Active Orders"
              tools={<input className="seller-table-search" type="search" placeholder="Search order, customer, phone or product" value={orderSearchTerm} onChange={(event) => setOrderSearchTerm(event.target.value)} />}
              headers={["Order", "Customer", "Source", "Total", "Status", "Actions"]}
              rows={activeOrders.map((order) => [
              order.order_number,
              order.customer?.name || "Walk-in",
              order.source,
              money(order.total),
              <select className="seller-status-select" value={order.status} disabled={working} onChange={(event) => updateOrder(order, event.target.value)}>
                {orderStatusOptions.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
              </select>,
              <div className="seller-actions">
                <button type="button" onClick={() => generateReceipt(order)}><Icon>receipt</Icon> Receipt</button>
              </div>
            ])}
              empty={normalizedOrderSearch ? "No orders match that search." : "Delivered orders are hidden from this dashboard queue."}
            />}

            {section === "products" && <div className="seller-stack">
              <div className="seller-grid two">
                <form className="seller-card seller-form" onSubmit={saveProduct}>
                  <div className="seller-card-head">
                    <h5>{editingProductId ? "Update Product" : "Create Product"}</h5>
                    {editingProductId && <button type="button" className="seller-outline" onClick={resetProductForm}>Cancel edit</button>}
                  </div>
                  <input required placeholder="Product name" value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value, slug: productForm.slug || slugify(event.target.value) })} />
                  <input required placeholder="Slug" value={productForm.slug} onChange={(event) => setProductForm({ ...productForm, slug: event.target.value })} />
                  <select value={productForm.category_slug} onChange={(event) => setProductForm({ ...productForm, category_slug: event.target.value })}>
                    <option value="">No category</option>
                    {storeForm.categories.filter((category) => category.name.trim()).map((category) => <option key={category.slug || category.name} value={category.slug || slugify(category.name)}>{category.name}</option>)}
                  </select>
                  <div className="seller-form-row"><input required type="number" min="0" placeholder="Price" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /><input required type="number" min="0" placeholder="Stock" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></div>
                  <div className="seller-form-row">
                    <select value={productForm.discount_type} onChange={(event) => setProductForm({ ...productForm, discount_type: event.target.value, discount_value: event.target.value === "none" ? "" : productForm.discount_value })}>
                      <option value="none">No product discount</option>
                      <option value="percentage">Discount by percentage</option>
                      <option value="amount">Discount by amount</option>
                    </select>
                    <input type="number" min="0" max={productForm.discount_type === "percentage" ? "100" : undefined} placeholder={productForm.discount_type === "percentage" ? "Discount %" : "Discount amount"} value={productForm.discount_value} disabled={productForm.discount_type === "none"} onChange={(event) => setProductForm({ ...productForm, discount_value: event.target.value })} />
                  </div>
                  <input placeholder="SKU" value={productForm.sku} onChange={(event) => setProductForm({ ...productForm, sku: event.target.value })} />
                  <input placeholder="Image URL" value={productForm.image_url} onChange={(event) => setProductForm({ ...productForm, image_url: event.target.value })} />
                  <label className="seller-upload">
                    <span><Icon>cloud_upload</Icon> Upload product image</span>
                    <input type="file" accept="image/*" onChange={(event) => handleProductImage(event.target.files?.[0] || null)} />
                  </label>
                  {(productForm.imageData || productForm.image_url) && <div className="seller-image-preview"><img src={productForm.imageData || productForm.image_url} alt="Product preview" /><small>{productForm.imageName || "Image URL preview"}</small></div>}
                  <label className="seller-check"><input type="checkbox" checked={productForm.active} onChange={(event) => setProductForm({ ...productForm, active: event.target.checked })} /> Active product</label>
                  <button className="seller-primary" disabled={working || (!editingProductId && planLimit !== null && productsUsed >= planLimit)}>{editingProductId ? "Update Product" : "Create Product"}</button>
                </form>
                <SellerTable title={`Products (${productLimitText})`} headers={["Name", "SKU", "Price", "Discount", "Stock", "Status", "Actions"]} rows={products.map((product) => {
                  const pricing = productPricing(product, globalProductDiscount);
                  return [
                    product.name,
                    product.sku || product.slug,
                    <span className="seller-price-cell"><strong>{money(pricing.price)} BDT</strong>{pricing.compareAt && <small>{money(pricing.compareAt)} BDT</small>}</span>,
                    pricing.discount.type === "none" || pricing.discount.value <= 0 ? "None" : `${pricing.discount.value}${pricing.discount.type === "percentage" ? "%" : " BDT"}`,
                    product.stock,
                    <StatusBadge status={product.active ? "active" : "inactive"} />,
                    <div className="seller-actions">
                      <button type="button" onClick={() => viewProduct(product)}><Icon>visibility</Icon> View</button>
                      <button type="button" onClick={() => editProduct(product)}><Icon>edit</Icon> Edit</button>
                      <button type="button" className="danger" disabled={working} onClick={() => deleteProduct(product)}><Icon>delete</Icon> Delete</button>
                    </div>
                  ];
                })} empty="No products yet." />
              </div>
              <form className="seller-card" onSubmit={saveStore}>
                <div className="seller-card-head">
                  <h5>Homepage Trending Products</h5>
                  <span className="seller-muted">{contentForm.trending_product_ids?.length || 0} selected</span>
                </div>
                <div className="seller-trending-list">
                  {activeProducts.length ? activeProducts.map((product) => (
                    <label className="seller-trending-row" key={product.id}>
                      <input type="checkbox" checked={(contentForm.trending_product_ids || []).includes(String(product.id))} onChange={() => toggleTrendingProduct(product.id)} />
                      <span>{product.image_url ? <img src={product.image_url} alt="" /> : <i className="bi bi-box-seam" aria-hidden="true" />}</span>
                      <strong>{product.name}</strong>
                      <small>{money(productPricing(product, globalProductDiscount).price)} BDT</small>
                    </label>
                  )) : <p className="seller-muted">Create active products first. If none are selected, the homepage shows newest products automatically.</p>}
                </div>
                <button className="seller-primary seller-save-profile" disabled={working}>Save Trending Products</button>
              </form>
            </div>}

            {section === "categories" && <form className="seller-card seller-form" onSubmit={saveStore}>
              <div className="seller-card-head">
                <div>
                  <h5>Categories</h5>
                  <p className="seller-muted">Manage storefront categories with an image or Bootstrap icon.</p>
                </div>
                <button type="button" className="seller-outline" onClick={addCategory}>Add category</button>
              </div>
              <div className="seller-category-list">
                {storeForm.categories.map((category, index) => (
                  <div className="seller-category-row" key={index}>
                    <div className="seller-form-row">
                      <input placeholder="Category name" value={category.name} onChange={(event) => updateCategory(index, "name", event.target.value)} />
                      <input placeholder="Category slug" value={category.slug} onChange={(event) => updateCategory(index, "slug", slugify(event.target.value))} />
                    </div>
                    <div className="seller-form-row">
                      <select value={category.asset_type} onChange={(event) => updateCategory(index, "asset_type", event.target.value)}>
                        <option value="image">Use image</option>
                        <option value="icon">Use Bootstrap icon</option>
                      </select>
                      {category.asset_type === "icon" ? (
                        <select value={category.icon} onChange={(event) => updateCategory(index, "icon", event.target.value)}>
                          {categoryIcons.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                        </select>
                      ) : (
                        <input placeholder="Category image URL" value={category.image_url || ""} onChange={(event) => updateCategory(index, "image_url", event.target.value)} />
                      )}
                    </div>
                    {category.asset_type === "image" ? (
                      <label className="seller-upload">
                        <span><Icon>cloud_upload</Icon> Upload category image</span>
                        <input type="file" accept="image/*" onChange={(event) => handleCategoryImage(index, event.target.files?.[0] || null)} />
                      </label>
                    ) : (
                      <>
                        <div className="seller-icon-preview"><i className={`bi ${category.icon}`} aria-hidden="true" /><span>{category.icon}</span></div>
                        <div className="seller-icon-grid">
                          {categoryIcons.map((icon) => (
                            <button type="button" className={category.icon === icon ? "active" : ""} key={icon} onClick={() => updateCategory(index, "icon", icon)} title={icon}>
                              <i className={`bi ${icon}`} aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    {(category.imageData || category.image_url) && category.asset_type === "image" && <div className="seller-image-preview"><img src={category.imageData || category.image_url} alt={`${category.name || "Category"} preview`} /><small>{category.imageName || "Image URL preview"}</small></div>}
                    {storeForm.categories.length > 1 && <button type="button" className="seller-outline" onClick={() => removeCategory(index)}>Remove</button>}
                  </div>
                ))}
              </div>
              <button className="seller-primary seller-save-profile" disabled={working}>Save Categories</button>
            </form>}

            {section === "pos" && <div className="seller-grid two">
              <form className="seller-card seller-form" onSubmit={createPosOrder}>
                <h5>Point of Sale</h5>
                <input placeholder="Customer name" value={posForm.customerName} onChange={(event) => setPosForm({ ...posForm, customerName: event.target.value })} />
                <div className="seller-form-row"><input placeholder="Phone" value={posForm.customerPhone} onChange={(event) => setPosForm({ ...posForm, customerPhone: event.target.value })} /><input placeholder="Email" value={posForm.customerEmail} onChange={(event) => setPosForm({ ...posForm, customerEmail: event.target.value })} /></div>
                <select required value={posForm.productId} onChange={(event) => setPosForm({ ...posForm, productId: event.target.value })}><option value="">Select product</option>{activeProducts.map((product) => <option key={product.id} value={product.id}>{product.name} - {money(productPricing(product, globalProductDiscount).price)}</option>)}</select>
                <div className="seller-form-row"><input required type="number" min="1" placeholder="Quantity" value={posForm.quantity} onChange={(event) => setPosForm({ ...posForm, quantity: event.target.value })} /><input type="number" min="0" placeholder="Discount" value={posForm.discount} onChange={(event) => setPosForm({ ...posForm, discount: event.target.value })} /></div>
                <div className="seller-form-row"><input type="number" min="0" placeholder="Tax" value={posForm.tax} onChange={(event) => setPosForm({ ...posForm, tax: event.target.value })} /><select value={posForm.paymentStatus} onChange={(event) => setPosForm({ ...posForm, paymentStatus: event.target.value })}><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select></div>
                <div className="seller-total"><span>Total</span><strong>{money(posTotal)}</strong></div>
                <button className="seller-primary" disabled={working}>Create POS Order</button>
              </form>
              <SellerTable title="Available Products" headers={["Product", "Stock", "Price"]} rows={activeProducts.map((product) => [product.name, product.stock, money(productPricing(product, globalProductDiscount).price)])} empty="Create an active product before using POS." />
            </div>}

            {section === "settings" && <div className="seller-stack">
              <form className="seller-form" onSubmit={saveStore}>
                <div className="seller-grid two">
                  <div className="seller-card">
                    <h5>Website Identity</h5>
                    <div className="seller-form">
                      <input required placeholder="Subdomain" value={storeForm.domain} onChange={(event) => setStoreForm({ ...storeForm, domain: slugify(event.target.value) })} />
                      <input placeholder="Store name" value={storeForm.store_name} onChange={(event) => setStoreForm({ ...storeForm, store_name: event.target.value })} />
                      <textarea placeholder="Store description" value={storeForm.store_description} onChange={(event) => setStoreForm({ ...storeForm, store_description: event.target.value })} />
                      <input placeholder="Logo image URL" value={storeForm.logo_url} onChange={(event) => setStoreForm({ ...storeForm, logo_url: event.target.value })} />
                      <label className="seller-upload">
                        <span><Icon>cloud_upload</Icon> Upload logo</span>
                        <input type="file" accept="image/*" onChange={(event) => handleStoreImage("logo", event.target.files?.[0] || null)} />
                      </label>
                      <input placeholder="Banner image URL" value={storeForm.banner_url} onChange={(event) => setStoreForm({ ...storeForm, banner_url: event.target.value })} />
                      <label className="seller-upload">
                        <span><Icon>cloud_upload</Icon> Upload banner</span>
                        <input type="file" accept="image/*" onChange={(event) => handleStoreImage("banner", event.target.files?.[0] || null)} />
                      </label>
                    </div>
                  </div>

                  <div className="seller-card">
                    <h5>Website Template</h5>
                    <div className="seller-template-list">
                      {sellerTemplates.map((template) => (
                        <label className={`seller-template-option ${storeForm.template === template.id ? "active" : ""}`} key={template.id}>
                          <input type="radio" name="seller-template" checked={storeForm.template === template.id} onChange={() => setStoreForm({ ...storeForm, template: template.id })} />
                          <span><strong>{template.name}</strong><small>{template.description}</small></span>
                          <button type="button" className="seller-outline" onClick={() => previewTemplate(template.id)}>Preview</button>
                        </label>
                      ))}
                    </div>
                    <div className="seller-domain">{storeForm.domain || "not-set"}</div>
                  </div>
                </div>

                <div className="seller-card">
                  <h5>All Product Discount</h5>
                  <div className="seller-form-row">
                    <select value={contentForm.product_discount?.type || "none"} onChange={(event) => setContentForm({ ...contentForm, product_discount: { type: event.target.value, value: event.target.value === "none" ? "" : contentForm.product_discount?.value || "" } })}>
                      <option value="none">No all-product discount</option>
                      <option value="percentage">Discount all products by percentage</option>
                      <option value="amount">Discount all products by amount</option>
                    </select>
                    <input type="number" min="0" max={contentForm.product_discount?.type === "percentage" ? "100" : undefined} placeholder={contentForm.product_discount?.type === "percentage" ? "Discount %" : "Discount amount"} value={contentForm.product_discount?.value || ""} disabled={(contentForm.product_discount?.type || "none") === "none"} onChange={(event) => setContentForm({ ...contentForm, product_discount: { ...(contentForm.product_discount || {}), value: event.target.value } })} />
                  </div>
                  <p className="seller-muted">Applies to every product unless that product has its own discount.</p>
                </div>

                <div className="seller-card">
                  <div className="seller-card-head">
                    <h5>Hero Sliders</h5>
                    <button type="button" className="seller-outline" onClick={addSlider}>Add slider</button>
                  </div>
                  <div className="seller-form seller-hero-copy-form">
                    <div className="seller-form-row">
                      <input placeholder="Default hero kicker" value={contentForm.hero.kicker} onChange={(event) => updateHero("kicker", event.target.value)} />
                      <input placeholder="Default hero headline" value={contentForm.hero.headline} onChange={(event) => updateHero("headline", event.target.value)} />
                    </div>
                    <textarea placeholder="Default hero description" value={contentForm.hero.description} onChange={(event) => updateHero("description", event.target.value)} />
                    <div className="seller-form-row">
                      <input placeholder="Default button text" value={contentForm.hero.button_text} onChange={(event) => updateHero("button_text", event.target.value)} />
                      <input placeholder="Default button URL, for example shop.html" value={contentForm.hero.button_url} onChange={(event) => updateHero("button_url", event.target.value)} />
                    </div>
                  </div>
                  <div className="seller-slider-list">
                    {contentForm.sliders.map((slide, index) => (
                      <div className="seller-slider-row" key={index}>
                        <div className="seller-form">
                          <div className="seller-form-row">
                            <input placeholder="Slide kicker" value={slide.kicker} onChange={(event) => updateSlider(index, "kicker", event.target.value)} />
                            <input placeholder="Slide headline" value={slide.headline} onChange={(event) => updateSlider(index, "headline", event.target.value)} />
                          </div>
                          <textarea placeholder="Slide description" value={slide.description} onChange={(event) => updateSlider(index, "description", event.target.value)} />
                          <div className="seller-form-row">
                            <input placeholder="Button text" value={slide.button_text} onChange={(event) => updateSlider(index, "button_text", event.target.value)} />
                            <input placeholder="Button URL" value={slide.button_url} onChange={(event) => updateSlider(index, "button_url", event.target.value)} />
                          </div>
                          <input placeholder="Slider image URL" value={slide.image_url} onChange={(event) => updateSlider(index, "image_url", event.target.value)} />
                          <label className="seller-upload">
                            <span><Icon>cloud_upload</Icon> Upload slider image</span>
                            <input type="file" accept="image/*" onChange={(event) => handleSliderImage(index, event.target.files?.[0] || null)} />
                          </label>
                          {(slide.imageData || slide.image_url) && <div className="seller-image-preview"><img src={slide.imageData || slide.image_url} alt={`${slide.headline || "Slider"} preview`} /><small>{slide.imageName || "Image URL preview"}</small></div>}
                        </div>
                        {contentForm.sliders.length > 1 && <button type="button" className="seller-outline" onClick={() => removeSlider(index)}>Remove slider</button>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="seller-grid two">
                  <div className="seller-card">
                    <h5>Brand Preview</h5>
                    <div className="seller-store-preview">
                      <div className="seller-store-banner">{(storeForm.bannerImageData || storeForm.banner_url) ? <img src={storeForm.bannerImageData || storeForm.banner_url} alt="Store banner preview" /> : <span>Banner</span>}</div>
                      <div className="seller-store-logo">{(storeForm.logoImageData || storeForm.logo_url) ? <img src={storeForm.logoImageData || storeForm.logo_url} alt="Store logo preview" /> : <Icon>storefront</Icon>}</div>
                      <strong>{storeForm.store_name || dashboard?.seller?.name || "Store name"}</strong>
                      <p className="seller-muted">{storeForm.store_description || "Store description"}</p>
                    </div>
                  </div>
                  <div className="seller-card">
                    <h5>Selected Template</h5>
                    <p className="seller-muted">{selectedTemplate?.description}</p>
                    <button type="button" className="seller-outline" onClick={() => previewTemplate()}>Preview selected template</button>
                  </div>
                </div>

                <button className="seller-primary seller-save-profile" disabled={working}>Save Settings</button>
              </form>
            </div>}

            {section === "preview" && <StorefrontPreview store={storeForm} content={contentForm} products={activeProducts} template={selectedTemplate} editStore={() => setSection("settings")} />}

            {section === "notifications" && <div className="seller-card">
              <div className="seller-card-head"><h5>Notifications</h5><button className="seller-outline" onClick={markNotificationsRead} disabled={working}>Mark all read</button></div>
              <div className="seller-notifications">{notifications.notifications?.length ? notifications.notifications.map((notification) => <div key={notification.id}><Icon>{notification.read_at ? "notifications_none" : "notifications_active"}</Icon><span><strong>{notification.title}</strong><small>{notification.body}</small></span></div>) : <p className="seller-muted">No notifications yet.</p>}</div>
            </div>}
          </>}
        </div>
      </section>
      {viewingProduct && <ProductViewModal
        product={viewingProduct}
        globalDiscount={globalProductDiscount}
        close={() => setViewingProduct(null)}
        edit={() => {
          editProduct(viewingProduct);
          setViewingProduct(null);
        }}
      />}
    </main>
  );
}

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function statusLabel(status) {
  return ({
    active: "Active",
    inactive: "Inactive",
    pending_confirmation: "Pending confirmation",
    confirmed_in_progress: "Confirmed & in-progress",
    ready_for_delivery: "Ready for delivery",
    delivered: "Delivered",
    cancelled: "Cancelled"
  })[status] || status;
}

function StatusBadge({ status }) {
  const type = ["delivered", "active"].includes(status) ? "success" : ["cancelled", "inactive"].includes(status) ? "danger" : status === "ready_for_delivery" ? "info" : status === "confirmed_in_progress" ? "primary" : "warning";
  return <span className={`seller-badge ${type}`}>{statusLabel(status)}</span>;
}

function StandaloneStorefront() {
  const params = new URLSearchParams(window.location.search);
  const templateId = params.get("storefront") || "ecom1";
  const storeDomain = params.get("store") || "";
  const [payload, setPayload] = useState(null);
  const [category, setCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("powerhouseCart") || "[]"));
  const [wishlist, setWishlist] = useState(() => JSON.parse(localStorage.getItem("powerhouseWishlist") || "[]"));
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  useEffect(() => {
    const preview = JSON.parse(localStorage.getItem("powerhouseStorePreview") || "null");
    if (params.get("preview") && preview?.expiresAt > Date.now()) {
      setPayload(preview);
      return;
    }
    if (!storeDomain) {
      setPayload({ store: { name: "Store", template: templateId, categories: [], settings: {} }, products: [] });
      return;
    }
    api(`/api/storefront/${encodeURIComponent(storeDomain)}`)
      .then(setPayload)
      .catch(() => setPayload({ store: { name: "Store", template: templateId, categories: [], settings: {} }, products: [] }));
  }, []);

  useEffect(() => {
    localStorage.setItem("powerhouseCart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("powerhouseWishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  if (!payload) return <main className="ecom-demo"><div className="seller-loading">Loading storefront...</div></main>;

  const store = payload.store || {};
  const settings = store.settings || {};
  const globalDiscount = normalizeDiscount(settings.product_discount);
  const rawProducts = payload.products || [];
  const products = rawProducts.filter((product) => product.active !== false).map((product) => {
    const pricing = productPricing(product, globalDiscount);
    return {
      ...product,
      base_price: product.base_price ?? product.price,
      price: pricing.price,
      old_price: pricing.compareAt,
      oldPrice: pricing.compareAt,
      discount: pricing.discountPercent,
      image_url: product.image_url || product.image || "",
      category_slug: product.category_slug || product.category || "featured"
    };
  });
  const categories = ((store.categories || []).filter((item) => item.name).length ? store.categories : storefrontFallbackCategories).filter((item) => item.name);
  const slides = (settings.sliders || []).filter((slide) => slide.headline || slide.description || slide.image_url);
  const defaultHero = {
    kicker: "Smart living, made local",
    headline: "Everything you need, delivered across Bangladesh.",
    description: "Discover trusted electronics, lifestyle essentials and everyday favourites in one modern shopping experience."
  };
  const hero = slides[0] || settings.hero || {};
  const trendingIds = (settings.trending_product_ids || []).map(String);
  const trendingProducts = trendingIds.length
    ? products.filter((product) => trendingIds.includes(String(product.id)))
    : [...products].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 4);
  const visibleProducts = products.filter((product) => (category === "all" || product.category_slug === category) && product.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const productIds = new Set(products.map((product) => String(product.id)));
  const currentCart = cart.filter((item) => productIds.has(String(item.id)));
  const currentWishlist = wishlist.filter((item) => productIds.has(String(item.id)));
  const storeName = store.name && store.name !== "Store" ? store.name : (templateId === "ecom2" ? "BanglaCart" : "Noksha");
  const loggedIn = Boolean(localStorage.getItem("sellerToken") || localStorage.getItem("userToken"));
  const brandSplit = storeName.includes(" ") ? storeName.split(/\s+/) : [templateId === "ecom2" ? storeName.slice(0, 6) : storeName.slice(0, 3), templateId === "ecom2" ? storeName.slice(6) : storeName.slice(3)];

  function renderBrand() {
    return store.logo_url
      ? <img src={store.logo_url} alt={`${storeName} logo`} />
      : <strong><span>{brandSplit[0]}</span>{brandSplit.slice(1).join(" ") || (templateId === "ecom2" ? "Cart" : " Store")}</strong>;
  }

  function addToCart(product) {
    setCart((current) => {
      const existing = current.find((item) => String(item.id) === String(product.id));
      return existing ? current.map((item) => String(item.id) === String(product.id) ? { ...item, qty: item.qty + 1 } : item) : [...current, { id: product.id, name: product.name, price: product.price, image_url: product.image_url, qty: 1 }];
    });
    setCartOpen(true);
  }

  function toggleWishlist(product) {
    setWishlist((current) => current.some((item) => String(item.id) === String(product.id)) ? current.filter((item) => String(item.id) !== String(product.id)) : [...current, { id: product.id, name: product.name, price: product.price, image_url: product.image_url }]);
  }

  function updateCartQty(productId, delta) {
    setCart((current) => current.map((item) => String(item.id) === String(productId) ? { ...item, qty: item.qty + delta } : item).filter((item) => item.qty > 0));
  }

  const cartCount = currentCart.reduce((sum, item) => sum + Number(item.qty || 1), 0);
  const cartTotal = currentCart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0);

  return (
    <main className={`react-storefront ${templateId === "ecom2" ? "react-storefront-tech" : ""}`}>
      <div className="react-top-strip">
        <div><i className="bi bi-truck" aria-hidden="true" /> Free delivery inside Dhaka on orders over BDT 1,500</div>
        <div><a href="#products">Track Order</a><a href="#footer">Help Center</a><button type="button">বাংলা</button></div>
      </div>

      <header className="react-storefront-header">
        <a className="react-storefront-brand" href={`/?storefront=${templateId}&store=${encodeURIComponent(store.domain || storeDomain)}`}>
          {renderBrand()}
        </a>
        <form className="react-search-wrap" onSubmit={(event) => event.preventDefault()}>
          <i className="bi bi-search" aria-hidden="true" />
          <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search for products, brands and categories" />
          <button type="submit">Search</button>
        </form>
        <div className="react-storefront-actions">
          <button type="button"><i className="bi bi-geo-alt" aria-hidden="true" /><span>Dhaka</span></button>
          <button type="button" onClick={() => loggedIn ? location.href = "/?dashboard=1" : null}><i className="bi bi-person" aria-hidden="true" /><span>{loggedIn ? "Dashboard" : "Account"}</span></button>
          <button type="button" onClick={() => setWishlistOpen(true)}><i className="bi bi-heart" aria-hidden="true" /><b>{currentWishlist.length}</b></button>
          <button type="button" onClick={() => setCartOpen(true)}><i className="bi bi-bag" aria-hidden="true" /><b>{cartCount}</b></button>
        </div>
      </header>

      <section className="react-hero-section">
        <div className="react-storefront-hero" style={(hero.image_url || store.banner_url) ? { backgroundImage: `url("${hero.image_url || store.banner_url}")` } : undefined}>
          <div className="react-hero-overlay" />
          <div className="react-hero-content">
            <span>{hero.kicker || defaultHero.kicker || `Welcome to ${storeName}`}</span>
            <h1>{hero.headline || defaultHero.headline || storeName}</h1>
            <p>{hero.description || defaultHero.description || store.description || "Browse the latest products from this store."}</p>
            <div className="react-hero-buttons"><a href={hero.button_url || "#products"}>{hero.button_text || "Explore products"}</a><a href="#trending">See trending</a></div>
          </div>
        </div>
      </section>

      <section className="react-storefront-section react-category-showcase" id="categories">
        <div className="react-storefront-title"><div><span>Discover</span><h2>Shop by category</h2></div><a href="#products">View all</a></div>
        <div className="react-category-row">
          <button className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}><i className="bi bi-grid" aria-hidden="true" /><span>All</span></button>
          {categories.map((item) => (
            <button className={category === item.slug ? "active" : ""} key={item.slug || item.name} onClick={() => setCategory(item.slug)}>
              {item.asset_type === "image" && item.image_url ? <img src={item.image_url} alt="" /> : <i className={`bi ${item.icon || "bi-tags"}`} aria-hidden="true" />}
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="react-service-section">
        <div><i className="bi bi-shield-check" aria-hidden="true" /><span><strong>100% Authentic</strong><small>Verified products</small></span></div>
        <div><i className="bi bi-arrow-repeat" aria-hidden="true" /><span><strong>7-Day Return</strong><small>Easy return policy</small></span></div>
        <div><i className="bi bi-truck" aria-hidden="true" /><span><strong>Nationwide Delivery</strong><small>64 districts covered</small></span></div>
        <div><i className="bi bi-headset" aria-hidden="true" /><span><strong>Customer Support</strong><small>9 AM-11 PM daily</small></span></div>
      </section>

      {!!trendingProducts.length && <section className="react-storefront-section" id="trending">
        <div className="react-storefront-title"><div><span>Trending now</span><h2>Popular Products</h2></div><p>{trendingIds.length ? "Curated by seller" : "Newest arrivals"}</p></div>
        <div className="react-product-grid">{trendingProducts.map((product) => <ReactProductCard key={product.id} product={product} wishlist={currentWishlist} addToCart={addToCart} toggleWishlist={toggleWishlist} />)}</div>
      </section>}

      <section className="react-storefront-section" id="products">
        <div className="react-storefront-title"><div><span>Shop</span><h2>All Products</h2></div><select aria-label="Sort products" value="featured" onChange={() => {}}><option>Featured</option><option>Price: Low to High</option><option>Price: High to Low</option><option>Top Rated</option></select></div>
        {visibleProducts.length ? <div className="react-product-grid">{visibleProducts.map((product) => <ReactProductCard key={product.id} product={product} wishlist={currentWishlist} addToCart={addToCart} toggleWishlist={toggleWishlist} />)}</div> : <p className="react-empty-state">No products available.</p>}
      </section>

      <section className="react-newsletter-section">
        <div>
          <span>Get BDT 200 off</span><h2>Join the {storeName} community</h2><p>Subscribe for exclusive deals, new arrivals and special campaign updates.</p>
          <form onSubmit={(event) => event.preventDefault()}><input type="email" placeholder="Enter your email" /><button>Subscribe</button></form>
        </div>
      </section>

      <footer className="react-storefront-footer" id="footer">
        <div><a className="react-storefront-brand" href="#top">{renderBrand()}</a><p>{store.description || `A modern ecommerce experience from ${storeName}.`}</p></div>
        <div><h6>Shop</h6><a href="#products">All Products</a><a href="#trending">Trending</a><a href="#categories">Categories</a></div>
        <div><h6>Support</h6><a href="#footer">Help Center</a><a href="#footer">Returns</a><a href="#footer">Contact</a></div>
        <div><h6>Payment Methods</h6><div><span>bKash</span><span>Nagad</span><span>Manual Pay</span><span>COD</span></div><p>Delivery available throughout Bangladesh.</p></div>
      </footer>

      <button className="react-mobile-cart-fab" type="button" onClick={() => setCartOpen(true)}><i className="bi bi-bag" aria-hidden="true" /><span>{cartCount}</span></button>
      {(cartOpen || wishlistOpen) && <button className="react-drawer-backdrop" type="button" aria-label="Close drawer" onClick={() => { setCartOpen(false); setWishlistOpen(false); }} />}
      <aside className={`react-cart-drawer ${cartOpen ? "open" : ""}`}>
        <header><div><span>Your bag</span><h5>Shopping cart</h5></div><button type="button" onClick={() => setCartOpen(false)}>×</button></header>
        <div className="react-cart-drawer-body">
          {currentCart.length ? currentCart.map((item) => <div className="react-cart-line" key={item.id}><img src={item.image_url} alt="" /><div><strong>{item.name}</strong><p>{money(item.price)} BDT</p><div className="react-qty-control"><button onClick={() => updateCartQty(item.id, -1)}>−</button><span>{item.qty}</span><button onClick={() => updateCartQty(item.id, 1)}>+</button></div></div></div>) : <p className="react-empty-state">Your cart is empty.</p>}
        </div>
        <footer><div><span>Subtotal</span><strong>{money(cartTotal)} BDT</strong></div><p>Delivery charge is calculated at checkout.</p><a href="#products">Proceed to checkout</a></footer>
      </aside>
      <aside className={`react-cart-drawer ${wishlistOpen ? "open" : ""}`}>
        <header><div><span>Saved</span><h5>Wishlist</h5></div><button type="button" onClick={() => setWishlistOpen(false)}>×</button></header>
        <div className="react-cart-drawer-body">
          {currentWishlist.length ? currentWishlist.map((item) => <div className="react-cart-line" key={item.id}><img src={item.image_url} alt="" /><div><strong>{item.name}</strong><p>{money(item.price)} BDT</p><button className="react-mini-cart-button" onClick={() => addToCart(item)}>Add to cart</button></div></div>) : <p className="react-empty-state">Your wishlist is empty.</p>}
        </div>
      </aside>
    </main>
  );
}

function ReactProductCard({ product, wishlist, addToCart, toggleWishlist }) {
  const liked = wishlist.some((item) => String(item.id) === String(product.id));
  return (
    <article className="react-product-card">
      <div className="react-product-image">
        {product.image_url ? <img src={product.image_url} alt={product.name} /> : <Icon>inventory_2</Icon>}
        {!!product.discount && <span className="react-discount-badge">-{product.discount}%</span>}
      </div>
      <button className={liked ? "liked" : ""} onClick={() => toggleWishlist(product)}><i className={`bi ${liked ? "bi-heart-fill" : "bi-heart"}`} aria-hidden="true" /></button>
      <div className="react-product-body">
        <div className="react-rating"><i className="bi bi-star-fill" aria-hidden="true" /> {product.rating || "4.7"} <span>(120+)</span></div>
        <h3>{product.name}</h3>
        <div className="react-price-row"><strong>{money(product.price)} BDT</strong>{product.old_price && <span>{money(product.old_price)} BDT</span>}</div>
        <button onClick={() => addToCart(product)}><i className="bi bi-bag-plus" aria-hidden="true" /> Add to cart</button>
      </div>
    </article>
  );
}

function SalesChart({ months }) {
  const max = Math.max(...months.map((month) => month.total), 1);
  const total = months.reduce((sum, month) => sum + month.total, 0);
  return (
    <div className="seller-card seller-sales-card">
      <div className="seller-card-head">
        <div>
          <h5>Yearly Sales</h5>
          <p className="seller-muted">Last 12 months revenue</p>
        </div>
        <strong>{money(total)} BDT</strong>
      </div>
      <div className="seller-sales-chart">
        {months.map((month) => (
          <div className="seller-sales-bar" key={month.key}>
            <span style={{ height: `${Math.max(7, (month.total / max) * 100)}%` }} title={`${month.label} ${month.year}: ${money(month.total)} BDT`} />
            <small>{month.label}<b>{String(month.year).slice(2)}</b></small>
          </div>
        ))}
        </div>
    </div>
  );
}

function StorefrontPreview({ store, content, products, template, editStore }) {
  const categories = store.categories.filter((category) => category.name.trim());
  const visibleCategories = categories.length ? categories : [{ ...emptyCategory, name: "Featured", slug: "featured", icon: "bi-tags", asset_type: "icon" }];
  const previewProducts = (products.length ? products : [
    { id: "demo-1", name: "Signature Product", price: 2490, stock: 12, image_url: "", category_slug: visibleCategories[0]?.slug },
    { id: "demo-2", name: "Best Seller", price: 1890, stock: 7, image_url: "", category_slug: visibleCategories[1]?.slug || visibleCategories[0]?.slug },
    { id: "demo-3", name: "New Arrival", price: 3290, stock: 5, image_url: "", category_slug: visibleCategories[2]?.slug || visibleCategories[0]?.slug }
  ]).map((product) => {
    const pricing = productPricing(product, content.product_discount);
    return { ...product, price: pricing.price, old_price: pricing.compareAt, discount: pricing.discountPercent };
  });
  const banner = store.bannerImageData || store.banner_url;
  const firstSlide = content?.sliders?.find((slide) => slide.headline || slide.image_url || slide.imageData) || {};
  const hero = { ...(content?.hero || {}), ...firstSlide };
  const trendingIds = (content?.trending_product_ids || []).map(String);
  const trendingProducts = trendingIds.length
    ? previewProducts.filter((product) => trendingIds.includes(String(product.id)))
    : [...previewProducts].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 4);
  const logo = store.logoImageData || store.logo_url;
  const storeName = store.store_name || "Store name";
  const themeClass = store.template === "ecom2" ? "storefront-tech" : "storefront-fashion";

  return (
    <div className="seller-stack">
      <div className="seller-card seller-preview-toolbar">
        <div>
          <h5>Website Preview</h5>
          <p className="seller-muted">{template?.name} · {store.domain || "not-set"}.powerhouse</p>
        </div>
        <button className="seller-outline" onClick={editStore}><Icon>edit</Icon> Edit store</button>
      </div>

      <div className={`storefront-preview ${themeClass}`}>
        <header className="storefront-header">
          <div className="storefront-logo">{logo ? <img src={logo} alt={`${storeName} logo`} /> : <Icon>storefront</Icon>}</div>
          <strong>{storeName}</strong>
          <nav><span>Home</span><span>Shop</span><span>Contact</span></nav>
        </header>

        <section className="storefront-hero" style={(hero.imageData || hero.image_url || banner) ? { backgroundImage: `linear-gradient(90deg, rgba(8, 16, 28, .72), rgba(8, 16, 28, .18)), url("${hero.imageData || hero.image_url || banner}")` } : undefined}>
          <div>
            <span>{hero.kicker || template?.name}</span>
            <h1>{hero.headline || storeName}</h1>
            <p>{hero.description || store.store_description || "A polished ecommerce storefront generated from your seller profile."}</p>
            <button type="button">{hero.button_text || "Shop now"}</button>
          </div>
        </section>

        <section className="storefront-section">
          <div className="storefront-section-head">
            <h2>Categories</h2>
            <span>{visibleCategories.length} collections</span>
          </div>
          <div className="storefront-category-grid">
            {visibleCategories.map((category) => (
              <div className="storefront-category" key={category.slug || category.name}>
                <div>{category.asset_type === "image" && (category.imageData || category.image_url) ? <img src={category.imageData || category.image_url} alt={category.name} /> : <i className={`bi ${category.icon || "bi-tags"}`} aria-hidden="true" />}</div>
                <strong>{category.name}</strong>
              </div>
            ))}
          </div>
        </section>

        {!!trendingProducts.length && <section className="storefront-section">
          <div className="storefront-section-head">
            <h2>Trending Now</h2>
            <span>{trendingProducts.length} featured</span>
          </div>
          <div className="storefront-product-grid">
            {trendingProducts.map((product) => (
              <article className="storefront-product" key={product.id}>
                <div className="storefront-product-image">{product.image_url ? <img src={product.image_url} alt={product.name} /> : <Icon>inventory_2</Icon>}</div>
                <span>Trending</span>
                <h3>{product.name}</h3>
                <div><strong>{money(product.price)} BDT</strong><small>{Number(product.stock || 0)} in stock</small></div>
                <button type="button">Add to cart</button>
              </article>
            ))}
          </div>
        </section>}

        <section className="storefront-section">
          <div className="storefront-section-head">
            <h2>Featured Products</h2>
            <span>{previewProducts.length} items</span>
          </div>
          <div className="storefront-product-grid">
            {previewProducts.map((product) => (
              <article className="storefront-product" key={product.id}>
                <div className="storefront-product-image">{product.image_url ? <img src={product.image_url} alt={product.name} /> : <Icon>inventory_2</Icon>}</div>
                <span>{visibleCategories.find((category) => category.slug === product.category_slug)?.name || "Featured"}</span>
                <h3>{product.name}</h3>
                <div><strong>{money(product.price)} BDT</strong><small>{Number(product.stock || 0)} in stock</small></div>
                <button type="button">Add to cart</button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function SellerStat({ icon, label, value }) {
  return <div className="seller-stat"><div><Icon>{icon}</Icon></div><span>{label}</span><strong>{value}</strong></div>;
}

function SellerTable({ title, headers, rows, empty, tools = null }) {
  return (
    <div className="seller-card">
      {tools ? <div className="seller-card-head"><h5>{title}</h5>{tools}</div> : <h5>{title}</h5>}
      <div className="seller-table-wrap">
        <table className="seller-table">
          <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
          <tbody>{rows.length ? rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length} className="seller-empty">{empty}</td></tr>}</tbody>
        </table>
      </div>
    </div>
  );
}

function ProductViewModal({ product, globalDiscount, close, edit }) {
  const pricing = productPricing(product, globalDiscount);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="product-view-title">
      <button className="modal-backdrop" onClick={close} aria-label="Close product details" />
      <section className="modal-panel seller-product-detail seller-product-modal">
        <header>
          <div>
            <h2 id="product-view-title">{product.name}</h2>
            <p className="seller-muted">{product.slug || product.sku || "Product details"}</p>
          </div>
          <button type="button" onClick={close} aria-label="Close"><Icon>close</Icon></button>
        </header>
        <div className="seller-product-modal-body">
          <div className="seller-product-detail-grid">
            <div className="seller-product-preview">
              {product.image_url ? <img src={product.image_url} alt={product.name} /> : <Icon>inventory_2</Icon>}
            </div>
            <dl>
              <div><dt>Price</dt><dd>{money(pricing.price)} BDT{pricing.compareAt && <small className="d-block seller-muted">{money(pricing.compareAt)} BDT before discount</small>}</dd></div>
              <div><dt>Stock</dt><dd>{product.stock}</dd></div>
              <div><dt>SKU</dt><dd>{product.sku || "Not set"}</dd></div>
              <div><dt>Category</dt><dd>{product.category_slug || "No category"}</dd></div>
              <div><dt>Status</dt><dd>{product.active ? "Active" : "Inactive"}</dd></div>
              <div><dt>Description</dt><dd>{product.description || "No description provided."}</dd></div>
            </dl>
          </div>
        </div>
        <footer>
          <button type="button" className="seller-outline" onClick={close}>Close</button>
          <button type="button" className="seller-primary" onClick={edit}><Icon>edit</Icon> Edit Product</button>
        </footer>
      </section>
    </div>
  );
}

function TemplateModal({ template, close }) {
  return <div className="modal" role="dialog" aria-modal="true"><button className="modal-backdrop" onClick={close} aria-label="Close preview" /><section className="modal-panel glass"><header><h2>{template.name}</h2><button onClick={close} aria-label="Close"><Icon>close</Icon></button></header><img src={template.image} alt={`${template.name} full preview`} /><footer><button className="secondary" onClick={close}>Close</button></footer></section></div>;
}

function Footer() {
  return <footer className="site-footer"><div className="container footer-grid"><div><strong>Powerhouse E-com</strong><p>High-trust white-label commerce infrastructure for growing merchants.</p></div><div><b>Product</b><span>Features</span><span>Templates</span><span>Plans</span></div><div><b>Support</b><span>Help Center</span><span>Security</span><span>Terms</span></div><div><b>Payments</b><span>Bank Transfer</span><span>Bkash</span><span>Nagad</span></div></div><p className="copyright">(c) 2026 Powerhouse E-commerce. All rights reserved.</p></footer>;
}

createRoot(document.getElementById("root")).render(<App />);
