# NIGRANI — Civic Issue Reporting App 🏛️🚀

Nigraani is a mobile-first, production-ready civic issue reporting and tracking web application designed for Pune, India. It empowers citizens to report public infrastructure issues directly to the municipal corporation and allows government administrators and contractors to manage, assign, and resolve tasks transparently.

---

## ⚡ Quick Start: How to Run the App

> [!IMPORTANT]
> **No need to run `npm install` every time!**
> `npm install` is only a **one-time setup step** (already completed). For daily development and runs, you only need to run the start commands directly.

### Terminal 1: Start the Backend Server
```bash
cd backend
node server.js
```
*The backend will run on **http://localhost:5001**.*

### Terminal 2: Start the Frontend Server
Open a **new terminal window** in the root of the project:
```bash
npm run dev
```
*Open **http://localhost:5173** in your browser to run the application.*

---

## 🏗️ System Architecture

The application is built using a modern decoupled architecture:

```
                  ┌────────────────────────┐
                  │   React 19 Frontend    │ (Vite Dev Server: http://localhost:5173)
                  └───────────┬────────────┘
                              │
                    HTTP REST API Calls
                              │
                  ┌───────────▼────────────┐
                  │  Node/Express Backend  │ (Express Server: http://localhost:5001)
                  └───────────┬────────────┘
                              │
                      MySQL Connection
                              │
                  ┌───────────▼────────────┐
                  │     MySQL Database     │ (nigraani_db)
                  └────────────────────────┘
```

1. **Frontend (Client)**: Built with React 19, Vite 8, Zustand 5 (state management), and Leaflet Maps (interactive geo-tagging).
2. **Backend (API)**: Powered by Node.js and Express.js, handling JWT authentication, route authorization guards, and query execution.
3. **Database (Storage)**: A relational MySQL schema storing wards, users, complaints, assignments, contractor metadata, and real-time notifications.

---

## 🛠️ Tech Stack & Key Dependencies

### Frontend
- **React 19**: Modern UI rendering with Fast Refresh.
- **Vite 8**: High-performance bundler.
- **Zustand 5**: Light, responsive client-side state.
- **Leaflet & React Leaflet 5**: Interactive Pune map integration.
- **React Hook Form 7**: Validated, responsive multi-step forms.

### Backend
- **Express.js**: REST API routing.
- **MySQL2**: Connection pooling with promise support.
- **jsonwebtoken (JWT)**: Secure user session validation.
- **bcryptjs**: Industrial password hashing.
- **cors**: Cross-Origin Resource Sharing middleware.
- **dotenv**: Secure environment configurations.

---

## 🔑 Demo Access Credentials

The database comes fully populated with Pune wards and standard testing roles:

| Role | Email Address | Password | Functionality |
|---|---|---|---|
| **Citizen** | `citizen@example.com` | `password123` | Report issues with GPS & photo, view my complaints, upvote reports. |
| **Admin** | `admin@example.com` | `password123` | Oversee all municipal complaints, assign contractors, view budget stats. |
| **Contractor** | `contractor@example.com` | `password123` | Access assigned tasks, update job progress (assigned → in progress → resolved). |

---

## 🚀 Getting Started

### Prerequisites
Make sure you have the following installed:
- **Node.js** (v18 or higher recommended)
- **MySQL Server** (running locally via XAMPP, MySQL Installer, or Docker)

---

### Step 1: Clone and Configure Backend

1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install the backend dependencies:
   ```bash
   npm install
   ```
3. Configure the environment variables by inspecting or creating `backend/.env`:
   ```env
   PORT=5001
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=nigraani_db
   JWT_SECRET=nigrani_top_secret_key_2025
   ```

---

### Step 2: Database Creation & Seeding

Run the seed script from the backend folder to completely construct the MySQL database, create all tables and indexes, and populate initial data:
```bash
node seed-db.js
```
*Expected Output:*
```
🔗 Connected to MySQL server...
✅ Database "nigraani_db" created fresh.
🏗️  Creating tables...
🎉 SUCCESS: All tables created and initial data seeded!
```

Next, insert the default testing users (Citizen, Admin, Contractor) into the database:
```bash
node setup-demo-users.js
```
*Expected Output:*
```
✅ User citizen@example.com (citizen) ensured.
✅ User admin@example.com (admin) ensured.
✅ User contractor@example.com (contractor) ensured.
✅ Contractor profile created.
```

---

### Step 3: Run the Servers

#### 1. Start the Backend Server
From the `backend/` directory:
```bash
npm run dev
# or
node server.js
```
The server will print:
`🚀 Server running on http://localhost:5001`
`✅ Connected to MySQL Database`

#### 2. Start the Frontend Server
Open a new terminal window, navigate to the **root** project directory, and start Vite:
```bash
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser to run the application.

---

## 💡 Key Developer Notes

> [!IMPORTANT]
> **macOS Port 5000 AirPlay Conflict:**
> On macOS Monterey and later, Apple runs the **AirPlay Receiver** service on port `5000` by default. To prevent connection drops and CORS failures, the Nigraani backend is configured to run on **Port `5001`**. All frontend state stores and dashboards are matched to communicate directly with `http://localhost:5001`.

### Route Guards & Middleware
The backend incorporates custom middlewares in `backend/routes/management.js` to prevent illegal dashboard cross-access:
- `isAdmin`: Ensures the requester has a valid JWT with the `'admin'` role.
- `isContractor`: Restricts access to user IDs registered with the `'contractor'` or `'admin'` roles.

Citizen	citizen@example.com	password123
Admin	admin@example.com	password123
Contractor	contractor@example.com	password123



1. Start the Backend Server (Terminal 1)
bash
cd backend
node server.js
2. Start the Frontend Server (Terminal 2)
Open a new terminal window in the project root and run:

bash
npm run dev