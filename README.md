# Campus IT Manager

Asset register, QR scan, tickets and purchase approvals for Thangavelu Engineering College.

**Rules:** everyone who logs in sees the same data. Only `system_admin` can add / edit / delete.
Exceptions: anyone can report a problem; the principal approves requests; hod / lab_incharge can upload bills.

## 1. Supabase setup
1. Create a project at https://supabase.com (**Region: Mumbai ap-south-1** — much faster for India).
2. SQL Editor → run **in order**: `supabase/migrations/0001` → `0002` → `0003` → `0004` → `0005` → `0006`.
3. Project Settings → API — copy these values:

| Variable | What to paste | Where to find it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, e.g. `https://xxxx.supabase.co` | API page → *Project URL* |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key (`eyJ...`) | API page → *Project API keys → anon public* |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key — **SECRET** | API page → *service_role* → Reveal |
| `ANTHROPIC_API_KEY` | optional, for "Scan with AI" on bills | console.anthropic.com → API Keys |
| `NEXT_PUBLIC_SITE_URL` | address of this app (used inside QR codes) | local: `http://localhost:3000`; live: your domain |

4. Authentication → Users → *Add user* (your email + password). Then in the SQL Editor:
   `insert into user_roles(user_id, role) values ('<that user UUID>', 'system_admin');`
   Create all other users from the app's **Users** page.

## 2. Run
```
cp .env.example .env.local      # fill in the values above
npm install
npm run build && npm start      # fast mode (npm run dev is always slower)
```

## 3. Push to GitHub
```
git init && git add . && git commit -m "Campus IT Manager"
git branch -M main
git remote add origin https://github.com/<username>/IT-MANAGEMENT.git
git push -u origin main
```
`.env.local` is in `.gitignore`, so your keys are not uploaded. If keys were ever pushed before, reset them in Supabase (API → roll keys) and Anthropic console.

## 4. Host on Vercel
Import the GitHub repo → add the 5 environment variables above → Deploy.
Set the Function Region to **Mumbai (bom1)**. After the first deploy, set `NEXT_PUBLIC_SITE_URL` to the Vercel URL and redeploy.
Supabase → Authentication → URL Configuration → *Site URL* = the same URL.

## 5. Light HTML version (`static-html/index.html`)
A single file with no Next.js server. Edit `SB_URL` (Project URL) and `SB_KEY` (**anon** key — never service_role).
Serve with `npx serve static-html` or host on Netlify / Cloudflare Pages. It has no Users creation, AI scan, Excel import, Stock or Reports.

## QR / Barcode
Assets → **QR labels** → print and stick on each device. Scan with `/scan` (camera or USB barcode gun) or any phone camera.
Asset page → **Report a problem**; the admin's fix appears under **Problems & fixes**.
