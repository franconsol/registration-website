import { supabase, isConfigured } from './supabase-config.js';
import { setMessage, setBusy, setupPasswordToggles, formatDate } from './ui.js';

const form = document.getElementById('login-form');
const message = document.getElementById('login-message');
const loginButton = document.getElementById('login-button');
const memberArea = document.getElementById('member-area');
const memberDetails = document.getElementById('member-details');
const signoutButton = document.getElementById('member-signout');

setupPasswordToggles();

function showSignedOut() {
  form.classList.remove('hidden');
  memberArea.classList.add('hidden');
  memberDetails.replaceChildren();
}

function addDetail(label, value) {
  const term = document.createElement('dt');
  const description = document.createElement('dd');
  term.textContent = label;
  description.textContent = value || '—';
  memberDetails.append(term, description);
}

async function showMember(user) {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name, phone, email, role, created_at')
    .eq('id', user.id)
    .single();

  if (error) throw error;

  form.classList.add('hidden');
  memberArea.classList.remove('hidden');
  memberDetails.replaceChildren();
  addDetail('Name', profile.full_name);
  addDetail('Phone', profile.phone);
  addDetail('Email', profile.email);
  addDetail('Registered', formatDate(profile.created_at));
  setMessage(message);
}

async function restoreSession() {
  if (!isConfigured || !supabase) {
    setMessage(message, 'Connect this site to Supabase in supabase-config.js before signing in.', 'info');
    loginButton.disabled = true;
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user) {
    try {
      await showMember(session.user);
    } catch (error) {
      console.error(error);
      setMessage(message, 'You are signed in, but your profile could not be loaded.', 'error');
    }
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage(message);

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  setBusy(loginButton, true, 'Signing in…', 'Sign in');

  try {
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await showMember(data.user);
  } catch (error) {
    console.error(error);
    setMessage(message, error?.message || 'Sign-in failed. Check your email and password.', 'error');
  } finally {
    setBusy(loginButton, false, 'Signing in…', 'Sign in');
  }
});

signoutButton.addEventListener('click', async () => {
  await supabase.auth.signOut();
  showSignedOut();
  setMessage(message, 'You have signed out.', 'success');
});

restoreSession();
