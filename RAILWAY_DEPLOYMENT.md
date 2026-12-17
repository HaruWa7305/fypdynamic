# Deploying RETAINLY on Railway

RETAINLY is pre-configured for **Railway** (`Dockerfile`, `railway.json`, `.dockerignore`, persistent Volume support via `RAILWAY_VOLUME_MOUNT_PATH` / `DATA_DIR`, automatic first-boot seeding, and `/api/health` check).

---

## Step 1: Push Your Code to GitHub
1. Create a new repository on GitHub.
2. From the project root folder (`fyp project`), push the project:
   ```powershell
   git init
   git add .
   git commit -m "Prepare Retainly for Railway deployment"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
   *(`.gitignore` already excludes `node_modules/`, `.env`, `retainly.db*`, and `uploads/`.)*

---

## Step 2: Deploy RETAINLY on Railway
1. Log in to [railway.com](https://railway.com) and click **New Project** → **Deploy from GitHub repo**.
2. Select your RETAINLY repository. Railway automatically reads `railway.json` + `Dockerfile`, builds `frontend/dist`, and starts `node backend/server.js`.
3. Open your service's **Variables** tab and add:
   - `JWT_SECRET` = `<any-long-random-secret-string>`
   - `TZ` = `Asia/Kuala_Lumpur`
4. Open your service's **Settings → Networking** and click **Generate Domain** to get your live public URL (`https://your-app.up.railway.app`).

---

## Step 3: Attach a Persistent Volume (Important for Free/Hobby Tier)
Without a volume, SQLite (`retainly.db`) and uploaded profile photos reset on redeploy:
1. Inside your RETAINLY service on Railway, go to **Settings → Volumes** (or right-click canvas → **Add Volume**).
2. Set **Mount Path** to **`/data`**.
3. Railway automatically sets `RAILWAY_VOLUME_MOUNT_PATH=/data`. RETAINLY detects this automatically, stores `/data/retainly.db` + `/data/uploads/avatars/`, and seeds the initial portfolio + default login (`bil@gmail.com` / `password123`) on first boot.

---

## Step 4 (Optional): Host Sample Client MySQL Databases on Railway
Because Railway cannot connect to `localhost:3306` on your laptop, add a MySQL database inside the same Railway project if you want live MySQL syncing in the cloud:
1. In your Railway project canvas, click **+ Create → Database → Add MySQL**.
2. Open the **MySQL** service → **Variables** tab to copy its **Public Network** host, port, username, and password (or internal host `mysql.railway.internal`, port `3306`).
3. To load the 4 sample client companies (`subscription_db2` to `subscription_db5`) into Railway MySQL from your local VS Code terminal using the public MySQL variables:
   ```powershell
   $env:MYSQLHOST="<railway-mysql-public-host>"
   $env:MYSQLPORT="<railway-mysql-public-port>"
   $env:MYSQLUSER="root"
   $env:MYSQLPASSWORD="<railway-mysql-password>"
   node backend/seed_client_mysql_dbs.js
   ```
   *(Or open MySQL Workbench connected to Railway's Public MySQL host/port and execute `backend/sample_client_databases.sql`.)*
4. Inside your deployed RETAINLY app → **Data Integration → MySQL Database**, connect using:
   - **Host:** `mysql.railway.internal` *(when connecting inside the same Railway project)*
   - **Port:** `3306`
   - **Database Name:** `subscription_db2` *(or `subscription_db3`–`5`)*
   - **Username:** `root`
   - **Password:** `<MYSQLPASSWORD from Railway MySQL service>`
