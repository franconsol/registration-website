# Simple Registration Website

A responsive starter website that can be hosted on GitHub Pages while registrations are stored in Supabase.

## Included

- Public registration form
- Email/password sign-up with Supabase Auth
- Member sign-in page
- Protected administrator dashboard
- Search and CSV export
- Responsive design for phones and computers
- Row Level Security database policies

## 1. Create a Supabase project

1. Open Supabase and create a new project.
2. In the project dashboard, open **SQL Editor**.
3. Copy everything from `supabase-setup.sql` and run it once.

## 2. Connect the website

1. In Supabase, open **Project Settings → API**.
2. Copy the **Project URL**.
3. Copy the browser-safe **anon** or **publishable** key. Do not use the `service_role` or secret key.
4. Open `supabase-config.js` and replace:

```js
const SUPABASE_URL = 'PASTE_YOUR_SUPABASE_URL_HERE';
const SUPABASE_ANON_KEY = 'PASTE_YOUR_SUPABASE_ANON_KEY_HERE';
```

## 3. Create the first administrator

1. Open `index.html` through a local web server or your published GitHub Pages link.
2. Register your own email address.
3. Confirm the email if email confirmation is enabled.
4. In Supabase **SQL Editor**, run this with your actual email:

```sql
update public.profiles
set role = 'admin'
where lower(email) = lower('YOUR-EMAIL@example.com');
```

5. Open `admin.html` and sign in with that account.

## 4. Configure the site URL

In Supabase, open **Authentication → URL Configuration**.

After publishing, add your GitHub Pages addresses, for example:

- Site URL: `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`
- Redirect URL: `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/login.html`

For local testing, you may also add:

- `http://localhost:5500/login.html`
- `http://127.0.0.1:5500/login.html`

## 5. Test locally

Because the JavaScript uses modules, do not test by double-clicking the HTML file. Run a small local server instead.

Using VS Code:

1. Install the **Live Server** extension.
2. Right-click `index.html`.
3. Select **Open with Live Server**.

Or, with Python installed, run from the project folder:

```bash
python -m http.server 5500
```

Then visit `http://localhost:5500`.

## 6. Publish on GitHub Pages

1. Create a new GitHub repository.
2. Upload all files in this folder to the repository root.
3. Open repository **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Choose `main` and `/ (root)`, then save.
6. GitHub will provide the public website address.

## Security notes

- Never place a Supabase `service_role` key, database password or secret key in these files.
- The browser-safe anon/publishable key is protected by the included Row Level Security rules.
- Only profiles marked `admin` can retrieve all registrations.
- This is a starter project. Before collecting sensitive personal or payment data, add a privacy notice, consent wording, data-retention rules and stronger administrative controls.
