const API_BASE = window.API_BASE || "http://127.0.0.1:8000";
let adminToken = localStorage.getItem("adminToken") || "";
let rejectionContext = { paymentId: null, defaultMessage: "" };

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      authorization: `Bearer ${adminToken}`,
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "Request failed.");
  return payload;
}

function requireAdmin() {
  if (!adminToken) window.location.href = "./login";
}

function logoutAdmin() {
  localStorage.removeItem("adminToken");
  window.location.href = "./login";
}

function setActiveMenu() {
  const page = document.body.dataset.page;
  document.querySelectorAll("[data-menu]").forEach((item) => {
    item.classList.toggle("active", item.dataset.menu === page);
  });
}

function statusBadge(status) {
  const color = status === "approved" ? "success" : status === "rejected" ? "danger" : "warning";
  return `<span class="badge bg-label-${color}">${status}</span>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  })[character]);
}

function adminLayout(title) {
  return `
    <div class="layout-wrapper layout-content-navbar">
      <div class="layout-container">
        <aside id="layout-menu" class="layout-menu menu-vertical menu bg-menu-theme">
          <div class="app-brand demo">
            <a href="./dashboard" class="app-brand-link">
              <span class="app-brand-text demo menu-text fw-bolder ms-2">Powerhouse</span>
            </a>
          </div>
          <ul class="menu-inner py-1">
            <li class="menu-item" data-menu="dashboard"><a href="./dashboard" class="menu-link"><i class="menu-icon tf-icons bx bx-home-circle"></i><div>Dashboard</div></a></li>
            <li class="menu-item" data-menu="users"><a href="./users" class="menu-link"><i class="menu-icon tf-icons bx bx-user"></i><div>Users</div></a></li>
            <li class="menu-item" data-menu="payments"><a href="./payments" class="menu-link"><i class="menu-icon tf-icons bx bx-credit-card"></i><div>Payments</div></a></li>
            <li class="menu-item" data-menu="plans"><a href="./plans" class="menu-link"><i class="menu-icon tf-icons bx bx-package"></i><div>Plans</div></a></li>
            <li class="menu-item" data-menu="settings"><a href="./settings" class="menu-link"><i class="menu-icon tf-icons bx bx-cog"></i><div>Settings</div></a></li>
            <li class="menu-item" data-menu="support"><a href="./support" class="menu-link"><i class="menu-icon tf-icons bx bx-message-detail"></i><div>Support</div></a></li>
          </ul>
        </aside>
        <div class="layout-page">
          <nav class="layout-navbar container-xxl navbar navbar-expand-xl navbar-detached align-items-center bg-navbar-theme">
            <div class="navbar-nav-right d-flex align-items-center w-100">
              <h4 class="mb-0">${title}</h4>
              <button class="btn btn-outline-secondary ms-auto" onclick="logoutAdmin()">Logout</button>
            </div>
          </nav>
          <div class="content-wrapper">
            <div class="container-xxl flex-grow-1 container-p-y" id="pageContent"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function loadDashboardPage() {
  requireAdmin();
  document.body.innerHTML = adminLayout("Dashboard");
  setActiveMenu();
  const [settings, payments, messages] = await Promise.all([
    api("/api/admin/settings"),
    api("/api/admin/payments"),
    api("/api/admin/support-messages")
  ]);
  const pending = payments.filter((item) => item.status === "pending");
  const approved = payments.filter((item) => item.status === "approved");
  const rejected = payments.filter((item) => item.status === "rejected");
  pageContent.innerHTML = `
    <div class="row">
      <div class="col-lg-3 col-md-6 mb-4"><div class="card"><div class="card-body"><span class="fw-semibold d-block mb-1">Pending Payments</span><h3 class="card-title mb-2">${pending.length}</h3><a href="./payments" class="btn btn-sm btn-primary">Review</a></div></div></div>
      <div class="col-lg-3 col-md-6 mb-4"><div class="card"><div class="card-body"><span class="fw-semibold d-block mb-1">Approved</span><h3 class="card-title mb-2">${approved.length}</h3><small class="text-muted">Active sellers</small></div></div></div>
      <div class="col-lg-3 col-md-6 mb-4"><div class="card"><div class="card-body"><span class="fw-semibold d-block mb-1">Rejected</span><h3 class="card-title mb-2">${rejected.length}</h3><small class="text-muted">Need retry</small></div></div></div>
      <div class="col-lg-3 col-md-6 mb-4"><div class="card"><div class="card-body"><span class="fw-semibold d-block mb-1">Support Messages</span><h3 class="card-title mb-2">${messages.length}</h3><a href="./support" class="btn btn-sm btn-outline-primary">Open</a></div></div></div>
    </div>
    <div class="row">
      <div class="col-lg-7 mb-4"><div class="card"><h5 class="card-header">Latest Payments</h5><div class="table-responsive text-nowrap"><table class="table"><thead><tr><th>User</th><th>Plan</th><th>Status</th></tr></thead><tbody>${payments.slice(0, 6).map((payment) => `<tr><td><strong>${payment.name}</strong><br><small>${payment.email}</small></td><td>${payment.plan_id}</td><td>${statusBadge(payment.status)}</td></tr>`).join("")}</tbody></table></div></div></div>
      <div class="col-lg-5 mb-4"><div class="card"><h5 class="card-header">Current Payment Accounts</h5><div class="card-body"><h6>Bank</h6>${settings.bankDetails.map((row) => `<p class="mb-2 d-flex justify-content-between gap-3"><span>${row.label}</span><strong>${row.value}</strong></p>`).join("")}<hr><h6>MFS</h6><p>Bkash: <strong>${settings.mfsAccounts.bkash?.number || ""}</strong></p><p>Nagad: <strong>${settings.mfsAccounts.nagad?.number || ""}</strong></p></div></div></div>
    </div>
  `;
}

async function loadPaymentsPage() {
  requireAdmin();
  document.body.innerHTML = adminLayout("Payment Confirmations");
  setActiveMenu();
  const [settings, payments] = await Promise.all([api("/api/admin/settings"), api("/api/admin/payments")]);
  pageContent.innerHTML = `
    <div id="paymentsNotice" class="alert d-none"></div>
    <div class="card">
      <div class="card-header d-flex align-items-center justify-content-between gap-3">
        <h5 class="mb-0">Payments</h5>
        <button class="btn btn-sm btn-outline-primary" id="refreshPaymentsButton">Refresh</button>
      </div>
      <div class="table-responsive text-nowrap">
        <table class="table">
          <thead><tr><th>User</th><th>Plan</th><th>Method</th><th>Proof</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody id="paymentsTable">${payments.map((payment) => paymentRow(payment)).join("")}</tbody>
        </table>
      </div>
    </div>
    <div class="modal fade" id="rejectionModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <form class="modal-content" id="rejectionForm">
          <div class="modal-header">
            <h5 class="modal-title">Reject Payment</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <label class="form-label" for="rejectionMessage">Message shown to seller</label>
            <textarea class="form-control" id="rejectionMessage" required></textarea>
            <div class="form-text">The seller will see this message on the payment status screen.</div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="submit" class="btn btn-danger">Reject Payment</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.getElementById("refreshPaymentsButton").addEventListener("click", async () => {
    await runPaymentAction(async () => {
      await renderLatestPayments();
      showPaymentsNotice("Payments refreshed.", "success");
    });
  });
  document.getElementById("rejectionForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    await runPaymentAction(async () => {
      const payment = await api(`/api/admin/payments/${rejectionContext.paymentId}/reject`, {
        method: "POST",
        body: JSON.stringify({ message: document.getElementById("rejectionMessage").value.trim() || rejectionContext.defaultMessage })
      });
      bootstrap.Modal.getInstance(document.getElementById("rejectionModal")).hide();
      await renderLatestPayments();
      showPaymentsNotice(`Payment #${payment.id} rejected.`, "success");
    });
  });
  window.markPayment = async (id, action) => {
    if (action === "reject") {
      rejectionContext = { paymentId: id, defaultMessage: settings.supportMessage };
      document.getElementById("rejectionMessage").value = settings.supportMessage;
      bootstrap.Modal.getOrCreateInstance(document.getElementById("rejectionModal")).show();
      return;
    }
    await runPaymentAction(async () => {
      const payment = await api(`/api/admin/payments/${id}/approve`, { method: "POST", body: JSON.stringify({}) });
      await renderLatestPayments();
      showPaymentsNotice(`Payment #${payment.id} approved.`, "success");
    });
  };
}

async function renderLatestPayments() {
  const payments = await api("/api/admin/payments");
  document.getElementById("paymentsTable").innerHTML = payments.map((payment) => paymentRow(payment)).join("");
}

async function runPaymentAction(action) {
  setPaymentButtonsDisabled(true);
  try {
    await action();
  } catch (error) {
    showPaymentsNotice(error.message, "danger");
  } finally {
    setPaymentButtonsDisabled(false);
  }
}

function setPaymentButtonsDisabled(disabled) {
  document.querySelectorAll("[data-payment-action], #refreshPaymentsButton, #rejectionForm button").forEach((button) => {
    button.disabled = disabled;
  });
}

function showPaymentsNotice(message, type) {
  const notice = document.getElementById("paymentsNotice");
  if (!notice) return;
  notice.textContent = message;
  notice.className = `alert alert-${type}`;
}

function paymentRow(payment) {
  return `
    <tr>
      <td><strong>${payment.name}</strong><br><small>${payment.email}</small></td>
      <td>${payment.plan_id}</td>
      <td>${payment.method}<br><small>${payment.transaction_id || "No transaction ID"}</small></td>
      <td>${payment.proof_url ? `<a class="proof-link" href="${payment.proof_url}" target="_blank">${payment.proof_url}</a>` : "None"}</td>
      <td>${statusBadge(payment.status)}</td>
      <td>
        <button class="btn btn-sm btn-success" data-payment-action onclick="markPayment(${payment.id}, 'approve')">Approve</button>
        <button class="btn btn-sm btn-danger" data-payment-action onclick="markPayment(${payment.id}, 'reject')">Reject</button>
      </td>
    </tr>
  `;
}

async function loadUsersPage() {
  requireAdmin();
  document.body.innerHTML = adminLayout("Users");
  setActiveMenu();
  const users = await api("/api/admin/users");
  pageContent.innerHTML = `
    <div id="usersNotice" class="alert d-none"></div>
    <div class="card">
      <div class="card-header d-flex align-items-center justify-content-between gap-3">
        <div>
          <h5 class="mb-0">Users</h5>
          <small class="text-muted">View, update, or remove seller and admin accounts.</small>
        </div>
        <button class="btn btn-sm btn-outline-primary" id="refreshUsersButton">Refresh</button>
      </div>
      <div class="table-responsive text-nowrap">
        <table class="table">
          <thead><tr><th>User</th><th>Role</th><th>Payments</th><th>Support</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody id="usersTable">${users.map((user) => userRow(user)).join("")}</tbody>
        </table>
      </div>
    </div>
    <div class="modal fade" id="userModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <form class="modal-content" id="userForm">
          <div class="modal-header">
            <h5 class="modal-title" id="userModalTitle">User Details</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <input type="hidden" id="userId">
            <div class="row g-3">
              <div class="col-md-4"><label class="form-label" for="userName">Name</label><input class="form-control" id="userName" required></div>
              <div class="col-md-4"><label class="form-label" for="userEmail">Email</label><input class="form-control" id="userEmail" type="email" required></div>
              <div class="col-md-2"><label class="form-label" for="userRole">Role</label><select class="form-select" id="userRole"><option value="seller">Seller</option><option value="admin">Admin</option></select></div>
              <div class="col-md-2"><label class="form-label" for="userPassword">New Password</label><input class="form-control" id="userPassword" type="password" minlength="8" placeholder="Optional"></div>
            </div>
            <hr>
            <div class="row g-4">
              <div class="col-lg-7">
                <h6>Payments</h6>
                <div class="table-responsive user-history-table">
                  <table class="table table-sm">
                    <thead><tr><th>Plan</th><th>Method</th><th>Status</th><th>Created</th></tr></thead>
                    <tbody id="userPayments"></tbody>
                  </table>
                </div>
              </div>
              <div class="col-lg-5">
                <h6>Support Messages</h6>
                <div id="userSupportMessages" class="user-support-list"></div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-danger me-auto" id="deleteUserButton">Delete User</button>
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
            <button type="submit" class="btn btn-primary">Save User</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.getElementById("refreshUsersButton").addEventListener("click", renderLatestUsers);
  document.getElementById("userForm").addEventListener("submit", saveUser);
  document.getElementById("deleteUserButton").addEventListener("click", deleteUser);
}

function roleBadge(role) {
  const color = role === "admin" ? "primary" : "secondary";
  return `<span class="badge bg-label-${color}">${escapeHtml(role)}</span>`;
}

function userRow(user) {
  return `
    <tr>
      <td><strong>${escapeHtml(user.name)}</strong><br><small>${escapeHtml(user.email)}</small></td>
      <td>${roleBadge(user.role)}</td>
      <td>${user.payments_count || 0}</td>
      <td>${user.support_messages_count || 0}</td>
      <td>${new Date(user.created_at).toLocaleDateString()}</td>
      <td><button class="btn btn-sm btn-outline-primary" data-user-action onclick="openUserModal(${user.id})">View / Edit</button></td>
    </tr>
  `;
}

async function renderLatestUsers() {
  await runUserAction(async () => {
    const users = await api("/api/admin/users");
    document.getElementById("usersTable").innerHTML = users.map((user) => userRow(user)).join("");
    showUsersNotice("Users refreshed.", "success");
  });
}

async function openUserModal(id) {
  await runUserAction(async () => {
    const details = await api(`/api/admin/users/${id}`);
    const user = details.user;
    userId.value = user.id;
    userName.value = user.name || "";
    userEmail.value = user.email || "";
    userRole.value = user.role || "seller";
    userPassword.value = "";
    userModalTitle.textContent = `${user.name} (${user.email})`;
    userPayments.innerHTML = details.payments.length
      ? details.payments.map((payment) => `
        <tr>
          <td>${escapeHtml(payment.plan_id)}</td>
          <td>${escapeHtml(payment.method)}<br><small>${escapeHtml(payment.transaction_id || "No transaction ID")}</small></td>
          <td>${statusBadge(payment.status)}</td>
          <td>${new Date(payment.created_at).toLocaleDateString()}</td>
        </tr>
      `).join("")
      : `<tr><td colspan="4" class="text-muted">No payments found.</td></tr>`;
    userSupportMessages.innerHTML = details.supportMessages.length
      ? details.supportMessages.map((message) => `
        <div class="border rounded p-2 mb-2">
          <div class="small text-muted">${new Date(message.created_at).toLocaleString()}</div>
          <div>${escapeHtml(message.message)}</div>
        </div>
      `).join("")
      : `<p class="text-muted mb-0">No support messages found.</p>`;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("userModal")).show();
  });
}
window.openUserModal = openUserModal;

async function saveUser(event) {
  event.preventDefault();
  await runUserAction(async () => {
    const payload = {
      name: userName.value.trim(),
      email: userEmail.value.trim(),
      role: userRole.value,
      password: userPassword.value
    };

    if (!payload.password) delete payload.password;

    await api(`/api/admin/users/${userId.value}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    await renderUsersWithoutNotice();
    bootstrap.Modal.getInstance(document.getElementById("userModal")).hide();
    showUsersNotice("User saved.", "success");
  });
}

async function deleteUser() {
  const id = userId.value;
  const email = userEmail.value;
  if (!id || !window.confirm(`Delete ${email}? This will remove related payments and support messages.`)) return;

  await runUserAction(async () => {
    await api(`/api/admin/users/${id}`, { method: "DELETE" });
    await renderUsersWithoutNotice();
    bootstrap.Modal.getInstance(document.getElementById("userModal")).hide();
    showUsersNotice("User deleted.", "success");
  });
}

async function renderUsersWithoutNotice() {
  const users = await api("/api/admin/users");
  document.getElementById("usersTable").innerHTML = users.map((user) => userRow(user)).join("");
}

async function runUserAction(action) {
  setUserButtonsDisabled(true);
  try {
    await action();
  } catch (error) {
    showUsersNotice(error.message, "danger");
  } finally {
    setUserButtonsDisabled(false);
  }
}

function setUserButtonsDisabled(disabled) {
  document.querySelectorAll("[data-user-action], #refreshUsersButton, #userForm button").forEach((button) => {
    button.disabled = disabled;
  });
}

function showUsersNotice(message, type) {
  const notice = document.getElementById("usersNotice");
  if (!notice) return;
  notice.textContent = message;
  notice.className = `alert alert-${type}`;
}

async function loadPlansPage() {
  requireAdmin();
  document.body.innerHTML = adminLayout("Plan Management");
  setActiveMenu();
  const settings = await api("/api/admin/settings");
  pageContent.innerHTML = `
    <div class="card">
      <div class="card-header d-flex align-items-center justify-content-between gap-3">
        <div>
          <h5 class="mb-0">Plans</h5>
          <small class="text-muted">Create, edit, feature, or remove seller subscription plans.</small>
        </div>
        <button class="btn btn-sm btn-outline-primary" type="button" id="addPlanButton">Add Plan</button>
      </div>
      <div class="card-body">
        <form id="plansForm">
          <div id="plansEditor">${settings.plans.map((plan, index) => planEditor(plan, index)).join("")}</div>
          <div id="plansNotice" class="alert d-none mt-3"></div>
          <button class="btn btn-primary mt-3">Save Plans</button>
        </form>
      </div>
    </div>
  `;
  document.getElementById("addPlanButton").addEventListener("click", addPlanEditor);
  plansForm.addEventListener("submit", (event) => savePlans(event, settings));
}

function planEditor(plan, index) {
  const features = Array.isArray(plan.features) ? plan.features : String(plan.features || "").split(/\s{2,}|\n/).filter(Boolean);
  return `
    <div class="plan-editor" data-index="${index}">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <strong>${plan.name || "New Plan"}</strong>
        <button class="btn btn-sm btn-outline-danger" type="button" onclick="removePlanEditor(this)">Remove</button>
      </div>
      <div class="row g-3">
        <div class="col-md-3"><label class="form-label">ID</label><input class="form-control plan-id" value="${plan.id}"></div>
        <div class="col-md-3"><label class="form-label">Name</label><input class="form-control plan-name" value="${plan.name}"></div>
        <div class="col-md-2"><label class="form-label">BDT</label><input class="form-control plan-bdt" type="number" value="${plan.bdt}"></div>
        <div class="col-md-2"><label class="form-label">USD</label><input class="form-control plan-usd" type="number" value="${plan.usd}"></div>
        <div class="col-md-2"><label class="form-label">Featured</label><select class="form-select plan-featured"><option value="false">No</option><option value="true" ${plan.featured ? "selected" : ""}>Yes</option></select></div>
        <div class="col-12"><label class="form-label">Description</label><input class="form-control plan-description" value="${plan.description || ""}"></div>
        <div class="col-12"><label class="form-label">Features, one per line</label><textarea class="form-control plan-features">${features.join("\n")}</textarea></div>
      </div>
    </div>
  `;
}

function addPlanEditor() {
  const index = document.querySelectorAll(".plan-editor").length;
  const plan = {
    id: `new-plan-${index + 1}`,
    name: "New Plan",
    bdt: 0,
    usd: 0,
    featured: false,
    description: "",
    features: []
  };
  document.getElementById("plansEditor").insertAdjacentHTML("beforeend", planEditor(plan, index));
}

function removePlanEditor(button) {
  const editors = document.querySelectorAll(".plan-editor");
  if (editors.length <= 1) {
    const notice = document.getElementById("plansNotice");
    if (notice) {
      notice.textContent = "At least one plan is required.";
      notice.className = "alert alert-warning mt-3";
    }
    return;
  }
  button.closest(".plan-editor").remove();
}
window.removePlanEditor = removePlanEditor;

async function savePlans(event, currentSettings) {
  event.preventDefault();
  try {
    const plans = [...document.querySelectorAll(".plan-editor")].map((node) => ({
      id: node.querySelector(".plan-id").value.trim(),
      name: node.querySelector(".plan-name").value.trim(),
      bdt: Number(node.querySelector(".plan-bdt").value),
      usd: Number(node.querySelector(".plan-usd").value),
      featured: node.querySelector(".plan-featured").value === "true",
      description: node.querySelector(".plan-description").value.trim(),
      features: node.querySelector(".plan-features").value.split("\n").map((item) => item.trim()).filter(Boolean)
    }));
    await api("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        plans,
        bankDetails: currentSettings.bankDetails,
        mfsAccounts: currentSettings.mfsAccounts,
        supportMessage: currentSettings.supportMessage
      })
    });
    plansNotice.textContent = "Plans saved and file cache refreshed.";
    plansNotice.className = "alert alert-success mt-3";
  } catch (error) {
    plansNotice.textContent = error.message;
    plansNotice.className = "alert alert-danger mt-3";
  }
}

async function loadSettingsPage() {
  requireAdmin();
  document.body.innerHTML = adminLayout("Payment Settings");
  setActiveMenu();
  const settings = await api("/api/admin/settings");
  const bankDetails = Array.isArray(settings.bankDetails) ? settings.bankDetails : [];
  const mfsAccounts = settings.mfsAccounts || {};
  pageContent.innerHTML = `
    <div class="card">
      <h5 class="card-header">Bank, MFS & Support</h5>
      <div class="card-body">
        <form id="settingsForm">
          <div class="settings-grid">
            <div>
              <div class="d-flex align-items-center justify-content-between gap-3 mb-3">
                <h6 class="mb-0">Bank Account Details</h6>
                <button class="btn btn-sm btn-outline-primary" type="button" id="addBankDetailButton">Add Field</button>
              </div>
              <div id="bankDetailsEditor">${bankDetails.map((row) => bankDetailEditor(row)).join("")}</div>
            </div>
            <div>
              <h6>Bkash and Nagad</h6>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label" for="mfsBkashLabel">Bkash Label</label>
                  <input id="mfsBkashLabel" class="form-control" value="${escapeHtml(mfsAccounts.bkash?.label || "Bkash")}">
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="mfsBkashNumber">Bkash Number</label>
                  <input id="mfsBkashNumber" class="form-control" value="${escapeHtml(mfsAccounts.bkash?.number || "")}">
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="mfsNagadLabel">Nagad Label</label>
                  <input id="mfsNagadLabel" class="form-control" value="${escapeHtml(mfsAccounts.nagad?.label || "Nagad")}">
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="mfsNagadNumber">Nagad Number</label>
                  <input id="mfsNagadNumber" class="form-control" value="${escapeHtml(mfsAccounts.nagad?.number || "")}">
                </div>
              </div>
            </div>
          </div>
          <div class="mt-3">
            <label class="form-label" for="supportMessage">Rejected Payment Support Message</label>
            <textarea id="supportMessage" class="form-control">${escapeHtml(settings.supportMessage)}</textarea>
          </div>
          <div id="settingsNotice" class="alert d-none mt-3"></div>
          <button class="btn btn-primary mt-3">Save Settings</button>
        </form>
      </div>
    </div>
  `;
  document.getElementById("addBankDetailButton").addEventListener("click", () => {
    document.getElementById("bankDetailsEditor").insertAdjacentHTML("beforeend", bankDetailEditor({ label: "", value: "" }));
  });
  settingsForm.addEventListener("submit", (event) => savePaymentSettings(event, settings));
}

function bankDetailEditor(row) {
  return `
    <div class="bank-detail-row">
      <div>
        <label class="form-label">Field Name</label>
        <input class="form-control bank-detail-label" value="${escapeHtml(row.label || "")}" placeholder="Account Name">
      </div>
      <div>
        <label class="form-label">Field Value</label>
        <input class="form-control bank-detail-value" value="${escapeHtml(row.value || "")}" placeholder="Powerhouse E-commerce Ltd.">
      </div>
      <button class="btn btn-icon btn-outline-danger" type="button" onclick="removeBankDetail(this)" aria-label="Remove bank field">
        <i class="bx bx-trash"></i>
      </button>
    </div>
  `;
}

function removeBankDetail(button) {
  const rows = document.querySelectorAll(".bank-detail-row");
  if (rows.length <= 1) {
    settingsNotice.textContent = "At least one bank detail is required.";
    settingsNotice.className = "alert alert-warning mt-3";
    return;
  }
  button.closest(".bank-detail-row").remove();
}
window.removeBankDetail = removeBankDetail;

async function savePaymentSettings(event, currentSettings) {
  event.preventDefault();
  try {
    const bankDetails = [...document.querySelectorAll(".bank-detail-row")]
      .map((node) => ({
        label: node.querySelector(".bank-detail-label").value.trim(),
        value: node.querySelector(".bank-detail-value").value.trim()
      }))
      .filter((row) => row.label || row.value);

    if (bankDetails.length === 0) {
      throw new Error("Add at least one bank account detail.");
    }

    await api("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        plans: currentSettings.plans,
        bankDetails,
        mfsAccounts: {
          ...(currentSettings.mfsAccounts || {}),
          bkash: {
            label: mfsBkashLabel.value.trim() || "Bkash",
            number: mfsBkashNumber.value.trim()
          },
          nagad: {
            label: mfsNagadLabel.value.trim() || "Nagad",
            number: mfsNagadNumber.value.trim()
          }
        },
        supportMessage: supportMessage.value.trim()
      })
    });
    settingsNotice.textContent = "Settings saved and file cache refreshed.";
    settingsNotice.className = "alert alert-success mt-3";
  } catch (error) {
    settingsNotice.textContent = error.message;
    settingsNotice.className = "alert alert-danger mt-3";
  }
}

async function loadSupportPage() {
  requireAdmin();
  document.body.innerHTML = adminLayout("Support Messages");
  setActiveMenu();
  const messages = await api("/api/admin/support-messages");
  pageContent.innerHTML = `
    <div id="supportNotice" class="alert d-none"></div>
    <div class="card">
      <div class="card-header d-flex align-items-center justify-content-between gap-3">
        <div>
          <h5 class="mb-0">Contact Support Messages</h5>
          <small class="text-muted">Resolved messages are deleted from this list.</small>
        </div>
        <button class="btn btn-sm btn-outline-primary" id="refreshSupportButton">Refresh</button>
      </div>
      <div class="table-responsive text-nowrap">
        <table class="table">
          <thead><tr><th>Email</th><th>Payment</th><th>Message</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody id="supportMessagesTable">${supportMessageRows(messages)}</tbody>
        </table>
      </div>
    </div>
  `;
  document.getElementById("refreshSupportButton").addEventListener("click", renderLatestSupportMessages);
}

function supportMessageRows(messages) {
  if (!messages.length) {
    return `<tr><td colspan="5" class="text-muted">No open support messages.</td></tr>`;
  }

  return messages.map((message) => `
    <tr>
      <td>${escapeHtml(message.email)}</td>
      <td>${message.payment_id || ""}</td>
      <td class="message-cell">${escapeHtml(message.message)}</td>
      <td>${new Date(message.created_at).toLocaleString()}</td>
      <td><button class="btn btn-sm btn-success" data-support-action onclick="resolveSupportMessage(${message.id})">Resolve</button></td>
    </tr>
  `).join("");
}

async function renderLatestSupportMessages() {
  await runSupportAction(async () => {
    const messages = await api("/api/admin/support-messages");
    document.getElementById("supportMessagesTable").innerHTML = supportMessageRows(messages);
    showSupportNotice("Support messages refreshed.", "success");
  });
}

async function resolveSupportMessage(id) {
  await runSupportAction(async () => {
    await api(`/api/admin/support-messages/${id}`, { method: "DELETE" });
    const messages = await api("/api/admin/support-messages");
    document.getElementById("supportMessagesTable").innerHTML = supportMessageRows(messages);
    showSupportNotice("Support message resolved and deleted.", "success");
  });
}
window.resolveSupportMessage = resolveSupportMessage;

async function runSupportAction(action) {
  setSupportButtonsDisabled(true);
  try {
    await action();
  } catch (error) {
    showSupportNotice(error.message, "danger");
  } finally {
    setSupportButtonsDisabled(false);
  }
}

function setSupportButtonsDisabled(disabled) {
  document.querySelectorAll("[data-support-action], #refreshSupportButton").forEach((button) => {
    button.disabled = disabled;
  });
}

function showSupportNotice(message, type) {
  const notice = document.getElementById("supportNotice");
  if (!notice) return;
  notice.textContent = message;
  notice.className = `alert alert-${type}`;
}
