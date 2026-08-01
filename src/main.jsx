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
  { id: "ecom1", name: "Ecom 1", path: "/ecom1/noksha-ecommerce-demo/", description: "Noksha ecommerce storefront template." },
  { id: "ecom2", name: "Ecom 2", path: "/ecom2/bd-ecommerce-demo/", description: "BD ecommerce storefront template." }
];

const categoryIcons = ["bi-bag", "bi-phone", "bi-laptop", "bi-watch", "bi-gift", "bi-house", "bi-cup-hot", "bi-gem", "bi-controller", "bi-tags"];

const emptyCategory = { name: "", slug: "", asset_type: "image", image_url: "", imageData: "", imageName: "", icon: "bi-bag" };

const heroImage = "https://lh3.googleusercontent.com/aida-public/AB6AXuBV0nD0bZgwgul3VyczK9OPPgD-2vwWoC767m1kqQ0ZcwNWs3bg2X6n9pG7AlXCFXvuKpX7dXsRUIUQgMg1O6Hk-tpxaqlhAU93zt7TDdEW1ld39ZP65UnnlK6YNWh1FDn23HoH3vEmn6YfTzJTe8CHHszfcrNMsBBg5r6beBiqvSHkLCZWLjfEbcf1nvmhqKK8-r4QYX81fxaoLDZ9T1Nwm-8aXkNiNbz6ww_W51jxIHxG6JPjGyNjUTdkWju9bAnPQJSckO91IA";
const analyticsImage = "https://lh3.googleusercontent.com/aida-public/AB6AXuApXK74BA5q3gXk9kNLMJ1y8A-BtDtGQrjRhJed8yj8SNY7SvbrjTv6EwosJP07DmeJHYTYz5C17wvsopSFugCxESLDZaKcUZ9RjpMOCwA5x3Z2mlY0CMfb6Bu6yx7Qk8M8PqNMDVp7Qm-sEewNWnMfU4-7OICpQJZwDiYa6tBGwGCxKLycbXBkOylCaCeJd3esaPwHsXIeQLG-1xIKm6kkxxYvEqH767BhH3TCJpq0X3X2SO3XVidGScP0J5bOZHJrn_MpMJKRLQ";
const supportImage = "https://lh3.googleusercontent.com/aida-public/AB6AXuD2RXQjZIyVji35XtG8tvHct2UKcgrVyrGoo61xHArWnBKYKxX1uWfp5Zz_RofD-4uLpvZCKzvTYgfjuifKYkpRZS67PxMQliW9knN7FF_WCOpwGcabdVNGPKTEGURlS7HPji5LiOy2cm8tex6Xy_8_XG1nG4e6fntKQ89WXt64FQF07k9AKg9qqkwEsGagw8f6NH1gvvSalV4vV-UBZZEp6zuKKDzYgBBk0ZUbHG0dngCLpJukwQR5cQlddc7BWRZptCoyVxopgw";
const mfsImages = {
  bkash: "https://lh3.googleusercontent.com/aida-public/AB6AXuD9mAdxJ0z56I5nbKnMYGwnDbUHLfKHXDrTLSkyR60swVHG7my09m-rBGA9xe4HvGSCKt1GuNcCK029fzBErSP-Xkdm0IfSKoIIlxdL8AiG4GLI3oum7YRm6WbWy3o3N8XFqPTdNTZykzYhB3OdZm-YRGuaCojimuJEoJFN8bAN6L264BnfpPmwyxT_uaAn5nV_eUL3lYQ46GOhlTsjiyZIN8OQA0asetVx16gYGF9VpEHhWjPaLT8_cQVRE_iJLg-mNG3ISxyofQ",
  nagad: "https://lh3.googleusercontent.com/aida-public/AB6AXuDjuUFKiMnngNXf42sl378OmCqKkb1YupTWo6cJSY_k00fNOC6cAbR3P8rTYGw3DPk-qaId6HkhaV3K7dtVemcNDnbg2wFoerYFv-OxOhL94Mxd2FwPouNPnbjjXEjRUDplWnnFsBJnz7WNUH3GnCaHAgkX5SznXXXa5NSBQ8cwnHVOmrxHx13G8bo3auNyWyzbIclY1SV5jIom35oxZxlTe9NL1XxVilGTs4HxD4ypkFtP8nYeyW_dESq9HWHcfBjUAhgTKVIdPg"
};

function money(value, currency = "BDT") {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: currency === "USD" ? 2 : 0 }).format(Number(value || 0));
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

function App() {
  const [page, setPage] = useState("home");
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
      {!["login", "verification", "seller-dashboard"].includes(page) && <Header page={page} go={go} subscribe={() => selectedPlan && subscribe(selectedPlan)} />}
      {page === "home" && <Home plans={plans} go={go} subscribe={subscribe} openTemplate={setModalTemplate} />}
      {page === "plans" && <Plans plans={plans} subscribe={subscribe} />}
      {page === "checkout" && selectedPlan && <Checkout plan={selectedPlan} config={config} go={go} onSubmitted={(payment) => { setPendingPayment(payment); go("verification"); }} />}
      {page === "verification" && <Verification payment={pendingPayment} supportMessage={config.supportMessage} go={go} onApproved={() => { setSuccessMessage("Payment approved. Sign in to open your dashboard."); go("login"); }} />}
      {page === "login" && <Login go={go} successMessage={successMessage} />}
      {page === "seller-dashboard" && <SellerDashboard go={go} />}
      {!["login", "verification", "seller-dashboard"].includes(page) && <Footer />}
      {modalTemplate && <TemplateModal template={modalTemplate} close={() => setModalTemplate(null)} />}
    </>
  );
}

function Header({ page, go, subscribe }) {
  return (
    <header className="header">
      <nav className="nav">
        <button className="brand" onClick={() => go("home")}>Powerhouse E-com</button>
        <div className="nav-links">
          <button onClick={() => go("home")}>Features</button>
          <button onClick={() => go("home")}>Templates</button>
          <button className={page === "plans" ? "active" : ""} onClick={() => go("plans")}>Plans</button>
          <button onClick={() => go("login")}>Login</button>
        </div>
        <button className="primary compact" onClick={subscribe}>Get Started</button>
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
  const [paymentMethod, setPaymentMethod] = useState("bank");
  const [form, setForm] = useState({ name: "", email: "", password: "", transactionId: "" });
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isMfs = ["bkash", "nagad"].includes(paymentMethod);
  const charge = isMfs ? plan.bdt * 0.015 : 0;
  const provider = isMfs ? config.mfsAccounts[paymentMethod] : null;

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
      const payload = { ...form, planId: plan.id, method: paymentMethod, proofImageData, proofImageName: proofFile?.name || "" };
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
          <h2>Payment method</h2>
          <div className="payment-card-grid">
            <button className={paymentMethod === "bank" ? "selected" : ""} onClick={() => setPaymentMethod("bank")}><Icon>account_balance</Icon><span>Bank Transfer</span></button>
            {["bkash", "nagad"].map((method) => <button key={method} className={paymentMethod === method ? "selected" : ""} onClick={() => setPaymentMethod(method)}><img src={mfsImages[method]} alt={method} /><span>{config.mfsAccounts[method]?.label || method}</span></button>)}
          </div>
          <div className="instruction-card">
            {paymentMethod === "bank" ? <><h3><Icon>info</Icon> Transfer Instructions</h3>{config.bankDetails.map((row) => <p key={row.label}><span>{row.label}</span><strong>{row.value}</strong></p>)}<small>Upload your bank payment screenshot. The API will upload it to Cloudflare Images.</small></> : <><h3>{provider?.label} Personal Account</h3><p className="instruction-copy">Send the total amount to the number below:</p><div className="mfs-number"><strong>{provider?.number}</strong><button type="button" onClick={() => navigator.clipboard?.writeText(provider?.number || "")}><Icon>content_copy</Icon> Copy</button></div><div className="mfs-warning"><Icon>warning</Icon> A convenience fee of 1.5% will be added to MFS transactions.</div><label>Transaction ID<input value={form.transactionId} onChange={(event) => update("transactionId", event.target.value)} placeholder="Enter transaction ID" /></label></>}
            <label className="upload-box"><Icon>image</Icon><span>{isMfs ? "Upload screenshot as alternative" : "Upload payment screenshot"}</span><small>{isMfs ? "Transaction ID or screenshot is required." : "Screenshot proof is required for bank transfer."}</small><input accept="image/*" type="file" onChange={handleProofUpload} /></label>
            {proofPreview && <div className="proof-preview"><img src={proofPreview} alt="Payment proof preview" /><span>{proofFile?.name}</span></div>}
            {error && <div className="proof-error"><Icon>error</Icon>{error}</div>}
          </div>
        </section>
        <aside className="summary-card glass-panel">
          <h2>Order summary</h2>
          <div className="summary-plan"><div><strong>{plan.name}</strong><span>30 days duration</span></div><b>${money(plan.usd, "USD")}</b></div>
          <p><span>Subtotal</span><strong>{money(plan.bdt)} BDT</strong></p>
          {isMfs && <p className="warning"><span>MFS Convenience (1.5%)</span><strong>{money(charge)} BDT</strong></p>}
          <div className="summary-total"><span>Total payable</span><strong>{money(plan.bdt + charge)} BDT</strong><small>${money(plan.usd + (isMfs ? plan.usd * 0.015 : 0), "USD")} USD</small></div>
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
  const [customers, setCustomers] = useState([]);
  const [notifications, setNotifications] = useState({ unreadCount: 0, notifications: [] });
  const [section, setSection] = useState("dashboard");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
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
  const [productForm, setProductForm] = useState({ name: "", slug: "", price: "", stock: "", sku: "", image_url: "", imageData: "", imageName: "", active: true });
  const [customerForm, setCustomerForm] = useState({ name: "", email: "", phone: "", address: "" });
  const [posForm, setPosForm] = useState({ customerName: "", customerPhone: "", customerEmail: "", productId: "", quantity: "1", discount: "0", tax: "0", paymentStatus: "paid" });
  const token = localStorage.getItem("sellerToken") || localStorage.getItem("userToken") || "";

  const sellerApi = (path, options = {}) => api(path, { ...options, headers: { authorization: `Bearer ${token}`, ...(options.headers || {}) } });
  const activeOrders = orders.filter((order) => order.status !== "delivered");
  const activeProducts = products.filter((product) => product.active);
  const selectedProduct = activeProducts.find((product) => String(product.id) === String(posForm.productId));
  const planLimit = dashboard?.limits?.productLimit ?? null;
  const productsUsed = dashboard?.limits?.productsUsed ?? products.length;
  const productLimitText = planLimit === null ? "Unlimited" : `${productsUsed}/${planLimit}`;

  useEffect(() => {
    if (!token) {
      go("login");
      return;
    }

    loadSellerData()
      .catch((err) => {
        if (err.message === "Unauthorized.") {
          localStorage.removeItem("sellerToken");
          localStorage.removeItem("userToken");
          go("login");
          return;
        }
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  async function loadSellerData() {
    const [dashboardPayload, ordersPayload, productsPayload, customersPayload, notificationPayload] = await Promise.all([
      sellerApi("/api/seller/dashboard"),
      sellerApi("/api/seller/orders"),
      sellerApi("/api/seller/products"),
      sellerApi("/api/seller/customers"),
      sellerApi("/api/seller/notifications")
    ]);
    setDashboard(dashboardPayload);
    setOrders(ordersPayload || []);
    setProducts(productsPayload || []);
    setCustomers(customersPayload || []);
    setNotifications(notificationPayload || { unreadCount: 0, notifications: [] });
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

  async function saveStore(event) {
    event.preventDefault();
    await runAction(() => sellerApi("/api/seller/store", {
      method: "PUT",
      body: JSON.stringify({
        ...storeForm,
        categories: storeForm.categories.filter((category) => category.name.trim()).map((category) => ({
          ...category,
          slug: category.slug || slugify(category.name)
        }))
      })
    }), "Store profile saved.");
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

  async function handleProductImage(file) {
    const data = file ? await fileToDataUrl(file) : "";
    setProductForm((current) => ({ ...current, imageData: data, imageName: file?.name || "" }));
  }

  async function createProduct(event) {
    event.preventDefault();
    await runAction(() => sellerApi("/api/seller/products", {
      method: "POST",
      body: JSON.stringify({
        ...productForm,
        slug: productForm.slug || slugify(productForm.name),
        price: Number(productForm.price || 0),
        compare_at_price: null,
        stock: Number(productForm.stock || 0),
        image_url: productForm.image_url || null,
        imageData: productForm.imageData || null,
        imageName: productForm.imageName || null,
        active: Boolean(productForm.active)
      })
    }), "Product created.");
    setProductForm({ name: "", slug: "", price: "", stock: "", sku: "", image_url: "", imageData: "", imageName: "", active: true });
  }

  async function createCustomer(event) {
    event.preventDefault();
    await runAction(() => sellerApi("/api/seller/customers", {
      method: "POST",
      body: JSON.stringify({
        name: customerForm.name,
        email: customerForm.email || null,
        phone: customerForm.phone || null,
        address: customerForm.address || null
      })
    }), "Customer created.");
    setCustomerForm({ name: "", email: "", phone: "", address: "" });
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
  const posTotal = selectedProduct ? Math.max(0, Number(selectedProduct.price || 0) * Number(posForm.quantity || 1) - Number(posForm.discount || 0) + Number(posForm.tax || 0)) : 0;
  const menu = [
    ["dashboard", "space_dashboard", "Dashboard"],
    ["orders", "receipt_long", "Orders"],
    ["products", "inventory_2", "Products"],
    ["pos", "point_of_sale", "POS"],
    ["customers", "groups", "Customers"],
    ["store", "storefront", "Store Profile"],
    ["notifications", "notifications", "Notifications"]
  ];

  return (
    <main className="seller-console">
      <aside className="seller-menu">
        <button className="seller-brand" onClick={() => setSection("dashboard")}>Powerhouse</button>
        <div className="seller-menu-list">
          {menu.map(([key, icon, label]) => (
            <button key={key} className={`seller-menu-link ${section === key ? "active" : ""}`} onClick={() => setSection(key)}>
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
          <button className="seller-logout" onClick={() => { localStorage.removeItem("sellerToken"); localStorage.removeItem("userToken"); go("login"); }}>Logout</button>
        </nav>

        <div className="seller-content">
          {error && <div className="seller-alert danger">{error}</div>}
          {notice && <div className="seller-alert success">{notice}</div>}
          {loading ? <div className="seller-card seller-loading">Loading seller dashboard...</div> : <>
            {section === "dashboard" && <div className="seller-stack">
              <div className="seller-hero-card">
                <div className="seller-avatar">{(dashboard?.seller?.name || "Seller").split(" ").map((part) => part[0]).join("").slice(0, 2)}</div>
                <div>
                  <span className="seller-eyebrow">Seller Profile</span>
                  <h1>{dashboard?.seller?.name}</h1>
                  <p>{dashboard?.seller?.email} · {dashboard?.seller?.template} template</p>
                </div>
                <div className="seller-plan-chip">{plan?.name || "No active plan"}</div>
              </div>
              <div className="seller-stats-grid">
                <SellerStat icon="receipt_long" label="Orders" value={stats.orders || 0} />
                <SellerStat icon="pending_actions" label="Pending" value={stats.pendingOrders || 0} />
                <SellerStat icon="inventory_2" label="Products" value={stats.products || 0} />
                <SellerStat icon="groups" label="Customers" value={stats.customers || 0} />
              </div>
              <div className="seller-grid two">
                <SellerTable title="Recent Orders" headers={["Order", "Customer", "Total", "Status"]} rows={activeOrders.slice(0, 6).map((order) => [order.order_number, order.customer?.name || "Walk-in", money(order.total), <StatusBadge status={order.status} />])} empty="No active orders." />
                <div className="seller-card">
                  <h5>Plan Capacity</h5>
                  <div className="seller-capacity"><strong>{productLimitText}</strong><span>Products used</span></div>
                  <p className="seller-muted">Product creation is enforced by your active subscription plan.</p>
                </div>
              </div>
            </div>}

            {section === "orders" && <SellerTable title="Active Orders" headers={["Order", "Customer", "Source", "Total", "Status", "Actions"]} rows={activeOrders.map((order) => [
              order.order_number,
              order.customer?.name || "Walk-in",
              order.source,
              money(order.total),
              <StatusBadge status={order.status} />,
              <div className="seller-actions">{["pending_confirmation", "confirmed_in_progress", "ready_for_delivery", "delivered"].filter((status) => status !== order.status).map((status) => <button key={status} disabled={working} onClick={() => updateOrder(order, status)}>{statusLabel(status)}</button>)}</div>
            ])} empty="Delivered orders are hidden from this dashboard queue." />}

            {section === "products" && <div className="seller-grid two">
              <form className="seller-card seller-form" onSubmit={createProduct}>
                <h5>Create Product</h5>
                <input required placeholder="Product name" value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value, slug: productForm.slug || slugify(event.target.value) })} />
                <input required placeholder="Slug" value={productForm.slug} onChange={(event) => setProductForm({ ...productForm, slug: event.target.value })} />
                <div className="seller-form-row"><input required type="number" min="0" placeholder="Price" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /><input required type="number" min="0" placeholder="Stock" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></div>
                <input placeholder="SKU" value={productForm.sku} onChange={(event) => setProductForm({ ...productForm, sku: event.target.value })} />
                <input placeholder="Image URL" value={productForm.image_url} onChange={(event) => setProductForm({ ...productForm, image_url: event.target.value })} />
                <label className="seller-upload">
                  <span><Icon>cloud_upload</Icon> Upload product image</span>
                  <input type="file" accept="image/*" onChange={(event) => handleProductImage(event.target.files?.[0] || null)} />
                </label>
                {(productForm.imageData || productForm.image_url) && <div className="seller-image-preview"><img src={productForm.imageData || productForm.image_url} alt="Product preview" /><small>{productForm.imageName || "Image URL preview"}</small></div>}
                <label className="seller-check"><input type="checkbox" checked={productForm.active} onChange={(event) => setProductForm({ ...productForm, active: event.target.checked })} /> Active product</label>
                <button className="seller-primary" disabled={working || (planLimit !== null && productsUsed >= planLimit)}>Create Product</button>
              </form>
              <SellerTable title={`Products (${productLimitText})`} headers={["Name", "SKU", "Price", "Stock"]} rows={products.map((product) => [product.name, product.sku || product.slug, money(product.price), product.stock])} empty="No products yet." />
            </div>}

            {section === "pos" && <div className="seller-grid two">
              <form className="seller-card seller-form" onSubmit={createPosOrder}>
                <h5>Point of Sale</h5>
                <input placeholder="Customer name" value={posForm.customerName} onChange={(event) => setPosForm({ ...posForm, customerName: event.target.value })} />
                <div className="seller-form-row"><input placeholder="Phone" value={posForm.customerPhone} onChange={(event) => setPosForm({ ...posForm, customerPhone: event.target.value })} /><input placeholder="Email" value={posForm.customerEmail} onChange={(event) => setPosForm({ ...posForm, customerEmail: event.target.value })} /></div>
                <select required value={posForm.productId} onChange={(event) => setPosForm({ ...posForm, productId: event.target.value })}><option value="">Select product</option>{activeProducts.map((product) => <option key={product.id} value={product.id}>{product.name} - {money(product.price)}</option>)}</select>
                <div className="seller-form-row"><input required type="number" min="1" placeholder="Quantity" value={posForm.quantity} onChange={(event) => setPosForm({ ...posForm, quantity: event.target.value })} /><input type="number" min="0" placeholder="Discount" value={posForm.discount} onChange={(event) => setPosForm({ ...posForm, discount: event.target.value })} /></div>
                <div className="seller-form-row"><input type="number" min="0" placeholder="Tax" value={posForm.tax} onChange={(event) => setPosForm({ ...posForm, tax: event.target.value })} /><select value={posForm.paymentStatus} onChange={(event) => setPosForm({ ...posForm, paymentStatus: event.target.value })}><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select></div>
                <div className="seller-total"><span>Total</span><strong>{money(posTotal)}</strong></div>
                <button className="seller-primary" disabled={working}>Create POS Order</button>
              </form>
              <SellerTable title="Available Products" headers={["Product", "Stock", "Price"]} rows={activeProducts.map((product) => [product.name, product.stock, money(product.price)])} empty="Create an active product before using POS." />
            </div>}

            {section === "customers" && <div className="seller-grid two">
              <form className="seller-card seller-form" onSubmit={createCustomer}>
                <h5>Add Customer</h5>
                <input required placeholder="Name" value={customerForm.name} onChange={(event) => setCustomerForm({ ...customerForm, name: event.target.value })} />
                <input placeholder="Email" value={customerForm.email} onChange={(event) => setCustomerForm({ ...customerForm, email: event.target.value })} />
                <input placeholder="Phone" value={customerForm.phone} onChange={(event) => setCustomerForm({ ...customerForm, phone: event.target.value })} />
                <textarea placeholder="Address" value={customerForm.address} onChange={(event) => setCustomerForm({ ...customerForm, address: event.target.value })} />
                <button className="seller-primary" disabled={working}>Add Customer</button>
              </form>
              <SellerTable title="Customers" headers={["Name", "Contact", "Orders"]} rows={customers.map((customer) => [customer.name, customer.phone || customer.email || "No contact", customer.orders_count || 0])} empty="No customers yet." />
            </div>}

            {section === "store" && <div className="seller-stack">
              <form className="seller-form" onSubmit={saveStore}>
                <div className="seller-grid two">
                  <div className="seller-card">
                    <h5>Seller Profile</h5>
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
                    <h5>Ecommerce Template</h5>
                    <div className="seller-template-list">
                      {sellerTemplates.map((template) => (
                        <label className={`seller-template-option ${storeForm.template === template.id ? "active" : ""}`} key={template.id}>
                          <input type="radio" name="seller-template" checked={storeForm.template === template.id} onChange={() => setStoreForm({ ...storeForm, template: template.id })} />
                          <span><strong>{template.name}</strong><small>{template.description}</small></span>
                          <button type="button" className="seller-outline" onClick={() => window.open(template.path, "_blank", "noopener,noreferrer")}>Preview</button>
                        </label>
                      ))}
                    </div>
                    <div className="seller-domain">{storeForm.domain || "not-set"}</div>
                  </div>
                </div>

                <div className="seller-card">
                  <div className="seller-card-head">
                    <h5>Categories</h5>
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
                          <div className="seller-icon-preview"><i className={`bi ${category.icon}`} aria-hidden="true" /><span>{category.icon}</span></div>
                        )}
                        {(category.imageData || category.image_url) && category.asset_type === "image" && <div className="seller-image-preview"><img src={category.imageData || category.image_url} alt={`${category.name || "Category"} preview`} /><small>{category.imageName || "Image URL preview"}</small></div>}
                        {storeForm.categories.length > 1 && <button type="button" className="seller-outline" onClick={() => removeCategory(index)}>Remove</button>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="seller-grid two">
                  <div className="seller-card">
                    <h5>Image Preview</h5>
                    <div className="seller-store-preview">
                      <div className="seller-store-banner">{(storeForm.bannerImageData || storeForm.banner_url) ? <img src={storeForm.bannerImageData || storeForm.banner_url} alt="Store banner preview" /> : <span>Banner</span>}</div>
                      <div className="seller-store-logo">{(storeForm.logoImageData || storeForm.logo_url) ? <img src={storeForm.logoImageData || storeForm.logo_url} alt="Store logo preview" /> : <Icon>storefront</Icon>}</div>
                      <strong>{storeForm.store_name || dashboard?.seller?.name || "Store name"}</strong>
                      <p className="seller-muted">{storeForm.store_description || "Store description"}</p>
                    </div>
                  </div>
                  <div className="seller-card">
                    <h5>Selected Template</h5>
                    <p className="seller-muted">{sellerTemplates.find((template) => template.id === storeForm.template)?.description}</p>
                    <button type="button" className="seller-outline" onClick={() => window.open(sellerTemplates.find((template) => template.id === storeForm.template)?.path, "_blank", "noopener,noreferrer")}>Preview selected template</button>
                  </div>
                </div>

                <button className="seller-primary seller-save-profile" disabled={working}>Save Store Profile</button>
              </form>
            </div>}

            {section === "notifications" && <div className="seller-card">
              <div className="seller-card-head"><h5>Notifications</h5><button className="seller-outline" onClick={markNotificationsRead} disabled={working}>Mark all read</button></div>
              <div className="seller-notifications">{notifications.notifications?.length ? notifications.notifications.map((notification) => <div key={notification.id}><Icon>{notification.read_at ? "notifications_none" : "notifications_active"}</Icon><span><strong>{notification.title}</strong><small>{notification.body}</small></span></div>) : <p className="seller-muted">No notifications yet.</p>}</div>
            </div>}
          </>}
        </div>
      </section>
    </main>
  );
}

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function statusLabel(status) {
  return ({
    pending_confirmation: "Pending confirmation",
    confirmed_in_progress: "Confirmed & in-progress",
    ready_for_delivery: "Ready for delivery",
    delivered: "Delivered",
    cancelled: "Cancelled"
  })[status] || status;
}

function StatusBadge({ status }) {
  const type = status === "delivered" ? "success" : status === "cancelled" ? "danger" : status === "ready_for_delivery" ? "info" : status === "confirmed_in_progress" ? "primary" : "warning";
  return <span className={`seller-badge ${type}`}>{statusLabel(status)}</span>;
}

function SellerStat({ icon, label, value }) {
  return <div className="seller-stat"><div><Icon>{icon}</Icon></div><span>{label}</span><strong>{value}</strong></div>;
}

function SellerTable({ title, headers, rows, empty }) {
  return (
    <div className="seller-card">
      <h5>{title}</h5>
      <div className="seller-table-wrap">
        <table className="seller-table">
          <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
          <tbody>{rows.length ? rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length} className="seller-empty">{empty}</td></tr>}</tbody>
        </table>
      </div>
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
