# Push GeoOffer to Git (GitHub / GitLab)

Follow these steps **in your own terminal** (PowerShell or Command Prompt).

---

## Step 1: Install Git (if you haven’t)

- Download: **https://git-scm.com/download/win**
- Run the installer. On “Adjusting your PATH”, choose **“Git from the command line and also from 3rd-party software”**.
- **Close and reopen** your terminal (or Cursor) after installing.

Check that Git works:

```powershell
git --version
```

You should see something like `git version 2.x.x`.

---

## Step 2: Go to the project and init

```powershell
cd c:\Users\avina\Downloads\GeoOffer_Codebase\geoOffer
git init
```

---

## Step 3: Add and commit

```powershell
git add .
git commit -m "GeoOffer: Supabase integration, admin app, mobile app"
```

---

## Step 4: Create a repo on GitHub (or GitLab)

1. Go to **https://github.com** (or gitlab.com) and sign in.
2. Click **New repository**.
3. Name it (e.g. `GeoOffer`).
4. **Do not** add a README, .gitignore, or license (we already have .gitignore).
5. Click **Create repository**.
6. Copy the repo URL, e.g. `https://github.com/YOUR_USERNAME/GeoOffer.git`

---

## Step 5: Add remote and push

Replace `YOUR_USERNAME` and `GeoOffer` with your actual URL:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/GeoOffer.git
git branch -M main
git push -u origin main
```

If GitHub asks for login, use your username and a **Personal Access Token** (not your normal password).  
Create a token: GitHub → Settings → Developer settings → Personal access tokens.

---

## If you use SSH instead of HTTPS

```powershell
git remote add origin git@github.com:YOUR_USERNAME/GeoOffer.git
git branch -M main
git push -u origin main
```

---

Done. Your code will be on GitHub (or GitLab) and you can share the repo or clone it elsewhere.
