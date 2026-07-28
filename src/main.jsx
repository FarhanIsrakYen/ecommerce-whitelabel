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
        window.location.href = result.redirectTo || "/admin/dashboard";
        return;
      }

      localStorage.setItem("sellerToken", result.token);
      localStorage.removeItem("userToken");
      go("seller-dashboard");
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
  const [error, setError] = useState("");
  useEffect(() => {
    api("/api/seller/dashboard", { headers: { authorization: `Bearer ${localStorage.getItem("sellerToken") || localStorage.getItem("userToken") || ""}` } }).then(setDashboard).catch((err) => setError(err.message));
  }, []);
  const active = dashboard?.payments?.find((payment) => payment.status === "approved");
  const plan = dashboard?.plans?.find((item) => item.id === active?.planId);
  return (
    <main className="user-dashboard">
      <header className="dashboard-top"><button className="brand" onClick={() => go("home")}>Powerhouse E-com</button><button className="secondary compact" onClick={() => { localStorage.removeItem("sellerToken"); localStorage.removeItem("userToken"); go("login"); }}>Logout</button></header>
      <section className="container dashboard-grid">
        {error ? <div className="proof-error">{error}</div> : <><article className="dashboard-panel wide-panel"><span className="eyebrow">Seller Dashboard</span><h1>{dashboard?.user?.name || "Loading..."}</h1><p>Your approved subscription and payment history are available here.</p></article><article className="dashboard-panel"><h2>{plan?.name || "Active Plan"}</h2><p>Subscription status</p><strong className="status-pill approved">{active?.status || "loading"}</strong></article><article className="dashboard-panel"><h2>{active?.method || "Payment"}</h2><p>Last confirmation</p><strong>{active?.transactionId || "Cloudflare proof uploaded"}</strong></article><article className="dashboard-panel wide-panel"><h2>Payment History</h2><div className="history-list">{dashboard?.payments?.map((payment) => <p key={payment.id}><span>{payment.planId} via {payment.method}</span><strong className={`status-pill ${payment.status}`}>{payment.status}</strong></p>)}</div></article></>}
      </section>
    </main>
  );
}

function TemplateModal({ template, close }) {
  return <div className="modal" role="dialog" aria-modal="true"><button className="modal-backdrop" onClick={close} aria-label="Close preview" /><section className="modal-panel glass"><header><h2>{template.name}</h2><button onClick={close} aria-label="Close"><Icon>close</Icon></button></header><img src={template.image} alt={`${template.name} full preview`} /><footer><button className="secondary" onClick={close}>Close</button></footer></section></div>;
}

function Footer() {
  return <footer className="site-footer"><div className="container footer-grid"><div><strong>Powerhouse E-com</strong><p>High-trust white-label commerce infrastructure for growing merchants.</p></div><div><b>Product</b><span>Features</span><span>Templates</span><span>Plans</span></div><div><b>Support</b><span>Help Center</span><span>Security</span><span>Terms</span></div><div><b>Payments</b><span>Bank Transfer</span><span>Bkash</span><span>Nagad</span></div></div><p className="copyright">(c) 2026 Powerhouse E-commerce. All rights reserved.</p></footer>;
}

createRoot(document.getElementById("root")).render(<App />);
