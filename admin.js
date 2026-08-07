import { supabase, isConfigured } from './supabase-config.js';
import { setMessage, setBusy, setupPasswordToggles, formatDate, escapeCsv } from './ui.js';

const loginCard = document.getElementById('admin-login-card');
const loginForm = document.getElementById('admin-login-form');
const loginMessage = document.getElementById('admin-login-message');
const loginButton = document.getElementById('admin-login-button');
const dashboardContent = document.getElementById('dashboard-content');
const dashboardMessage = document.getElementById('dashboard-message');
const signoutButton = document.getElementById('admin-signout');
const registrationsBody = document.getElementById('registrations-body');
const totalRegistrations = document.getElementById('total-registrations');
const todayRegistrations = document.getElementById('today-registrations');
const lastRefreshed = document.getElementById('last-refreshed');
const searchInput = document.getElementById('member-search');
const refreshButton = document.getElementById('refresh-button');
const exportButton = document.getElementById('export-button');

let registrations = [];

setupPasswordToggles();

function showLogin() {
  loginCard.classList.remove('hidden');
  dashboardContent.classList.add('hidden');
  signoutButton.classList.add('hidden');
}

function showDashboard() {
  loginCard.classList.add('hidden');
  dashboardContent.classList.remove('hidden');
  signoutButton.classList.remove('hidden');
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function renderRows(rows) {
  registrationsBody.replaceChildren();

  if (!rows.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    cell.className = 'empty-state';
    cell.textContent = 'No matching registrations found.';
    row.appendChild(cell);
    registrationsBody.appendChild(row);
    return;
  }

  rows.forEach((profile, index) => {
    const row = document.createElement('tr');
    const values = [
      index + 1,
      profile.full_name,
      profile.phone,
      profile.email,
      profile.role,
      formatDate(profile.created_at)
    ];

    values.forEach((value) => {
      const cell = document.createElement('td');
      cell.textContent = value ?? '—';
      row.appendChild(cell);
    });

    registrationsBody.appendChild(row);
  });
}

function renderSummary() {
  totalRegistrations.textContent = String(registrations.length);
  const today = startOfToday();
  const todayCount = registrations.filter((item) => new Date(item.created_at) >= today).length;
  todayRegistrations.textContent = String(todayCount);
}

function applySearch() {
  const term = searchInput.value.trim().toLowerCase();
  if (!term) {
    renderRows(registrations);
    return;
  }

  const filtered = registrations.filter((profile) =>
    [profile.full_name, profile.phone, profile.email, profile.role]
      .some((value) => String(value ?? '').toLowerCase().includes(term))
  );
  renderRows(filtered);
}

async function confirmAdmin() {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return false;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (error) throw error;
  return profile.role === 'admin';
}

async function loadRegistrations() {
  setBusy(refreshButton, true, 'Loading…', 'Refresh');
  setMessage(dashboardMessage, 'Loading registrations…', 'info');

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, email, role, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    registrations = data ?? [];
    renderSummary();
    applySearch();
    lastRefreshed.textContent = `Last refreshed: ${formatDate(new Date())}`;
    setMessage(dashboardMessage);
  } catch (error) {
    console.error(error);
    registrations = [];
    renderSummary();
    renderRows([]);
    setMessage(dashboardMessage, error?.message || 'Unable to load registrations.', 'error');
  } finally {
    setBusy(refreshButton, false, 'Loading…', 'Refresh');
  }
}

async function openDashboardForCurrentUser() {
  const isAdmin = await confirmAdmin();
  if (!isAdmin) {
    await supabase.auth.signOut();
    showLogin();
    setMessage(loginMessage, 'This account is not an administrator account.', 'error');
    return;
  }

  showDashboard();
  setMessage(loginMessage);
  await loadRegistrations();
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage(loginMessage);

  if (!loginForm.checkValidity()) {
    loginForm.reportValidity();
    return;
  }

  setBusy(loginButton, true, 'Signing in…', 'Open dashboard');

  try {
    const email = document.getElementById('admin-email').value.trim().toLowerCase();
    const password = document.getElementById('admin-password').value;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await openDashboardForCurrentUser();
  } catch (error) {
    console.error(error);
    setMessage(loginMessage, error?.message || 'Administrator sign-in failed.', 'error');
  } finally {
    setBusy(loginButton, false, 'Signing in…', 'Open dashboard');
  }
});

signoutButton.addEventListener('click', async () => {
  await supabase.auth.signOut();
  registrations = [];
  showLogin();
  setMessage(loginMessage, 'You have signed out.', 'success');
});

refreshButton.addEventListener('click', loadRegistrations);
searchInput.addEventListener('input', applySearch);

exportButton.addEventListener('click', () => {
  if (!registrations.length) {
    setMessage(dashboardMessage, 'There is no registration data to export.', 'info');
    return;
  }

  const headers = ['Full Name', 'Phone', 'Email', 'Role', 'Registered At'];
  const lines = [headers.map(escapeCsv).join(',')];

  registrations.forEach((profile) => {
    lines.push([
      profile.full_name,
      profile.phone,
      profile.email,
      profile.role,
      profile.created_at
    ].map(escapeCsv).join(','));
  });

  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
});

async function initialise() {
  if (!isConfigured || !supabase) {
    setMessage(loginMessage, 'Connect this site to Supabase in supabase-config.js before using the dashboard.', 'info');
    loginButton.disabled = true;
    return;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await openDashboardForCurrentUser();
    } else {
      showLogin();
    }
  } catch (error) {
    console.error(error);
    showLogin();
    setMessage(loginMessage, 'The saved session could not be verified. Please sign in again.', 'error');
  }
}

initialise();
