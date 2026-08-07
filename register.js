import { supabase, isConfigured } from './supabase-config.js';
import { setMessage, setBusy, setupPasswordToggles } from './ui.js';

const form = document.getElementById('registration-form');
const message = document.getElementById('form-message');
const registerButton = document.getElementById('register-button');

setupPasswordToggles();

if (!isConfigured) {
  setMessage(message, 'The website is ready, but Supabase has not been connected yet. Add your project URL and anon key in supabase-config.js.', 'info');
  registerButton.disabled = true;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage(message);

  if (!isConfigured || !supabase) return;

  const fullName = form.fullName.value.trim().replace(/\s+/g, ' ');
  const phone = form.phone.value.trim();
  const email = form.email.value.trim().toLowerCase();
  const password = form.password.value;
  const confirmPassword = form.confirmPassword.value;
  const consent = document.getElementById('consent').checked;

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  if (password !== confirmPassword) {
    setMessage(message, 'The passwords do not match.', 'error');
    return;
  }

  if (!consent) {
    setMessage(message, 'Please confirm that the information is correct.', 'error');
    return;
  }

  setBusy(registerButton, true, 'Creating account…', 'Register');

  try {
    const confirmationUrl = new URL('./login.html', window.location.href).href;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: confirmationUrl,
        data: {
          full_name: fullName,
          phone
        }
      }
    });

    if (error) throw error;

    form.reset();

    if (data.session) {
      setMessage(message, 'Registration successful. You are now signed in.', 'success');
    } else {
      setMessage(message, 'Registration successful. Check your email and open the confirmation link before signing in.', 'success');
    }
  } catch (error) {
    console.error(error);
    const text = error?.message?.toLowerCase().includes('already registered')
      ? 'This email is already registered. Use the sign-in page instead.'
      : error?.message || 'Registration failed. Please try again.';
    setMessage(message, text, 'error');
  } finally {
    setBusy(registerButton, false, 'Creating account…', 'Register');
  }
});
