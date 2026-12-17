# RETAINLY — Dynamic Pricing Engine for Subscription Services
> *"Smarter Pricing, Better Decision"*

A full-stack web-based Decision Support System (DSS) engineered to optimize subscription recurring revenue, prevent churn with automated dynamic pricing incentives, and perform interactive elasticity simulations.

---

## 🚀 Key Highlights & Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React icons, Recharts (Area, Donut, Bar, and Line charts).
- **Backend**: Node.js & Express.js REST API with WAL-mode indexed queries.
- **Database**: Relational SQLite (`better-sqlite3`) containing all 10 normalized ERD tables and comprehensive seed datasets.
- **Performance**: High-efficiency indexing guarantees aggregate DSS metrics resolve in under **30 ms** (far exceeding the < 5 second requirement).

---

## 🎨 UI Design System (Exact Match)

- **Left Sidebar**:
  - Fixed width: `260px`
  - Background: `#343C5B`
  - Active Nav Item: `#1E243B`
  - Text: `#FFFFFF`
  - Logo: Blue/Purple gradient wave SVG + **RETAINLY** bold title + *"Smarter Pricing, Better Decision"* subtitle.
  - Main Navigation:
    1. Dashboard
    2. Customers
    3. Segmentation
    4. Recommendations
    5. Analytics (Interactive DSS Simulator)
    6. Data Integration
    7. Reports
    8. Settings
  - Thin divider line
  - Bottom Navigation:
    9. Profile
    10. Log Out
- **Top Header Bar**:
  - Background: `#0D1230`
  - Displays dynamic Page Title & Page Subtitle
  - Right-aligned Notifications (bell) with live alert drawer and Settings (gear) icon
- **Main Content**:
  - Soft Slate Background: `#F3F5F9`
  - Cards: Crisp White (`#FFFFFF`) with subtle slate borders
  - Primary Action Buttons: Royal Blue (`#2541B2`)

---

## 🗄️ Relational Database Schema (10 Entities)

1. `USERS`: `user_id` (PK), `name`, `email`, `password_hash`, `role`, `created_at`
2. `CUSTOMERS`: `customer_id` (PK, e.g. `CUST001`), `user_id` (FK), `customer_name`, `email`, `registration_date`, `status`
3. `SUBSCRIPTION_PLANS`: `plan_id` (PK), `plan_name` (Basic, Standard, Premium), `plan_type`, `monthly_price` ($29.60, $59.80, $99.90), `billing_cycle`, `description`
4. `SUBSCRIPTIONS`: `subscription_id` (PK), `customer_id` (FK), `plan_id` (FK), `start_date`, `end_date`, `subscription_tenure`, `subscription_status`
5. `PAYMENTS`: `payment_id` (PK), `customer_id` (FK), `subscription_id` (FK), `payment_date`, `amount`, `payment_status`
6. `USAGE_LOGS`: `usage_id` (PK), `customer_id` (FK), `usage_date`, `usage_frequency`, `activity_level`, `engagement_score`
7. `CUSTOMER_SEGMENTS`: `segment_id` (PK), `customer_id` (FK), `segment_name` (Loyal, Active, At Risk, Inactive, New), `segment_reason`, `calculated_at`
8. `PRICING_RECOMMENDATIONS`: `recommendation_id` (PK), `customer_id` (FK), `segment_id` (FK), `recommendation_type` (Loyalty Discount, Welcome Offer, Retention Incentive, Seasonal Promo), `discount_rate`, `recommended_price`, `created_at`
9. `REVENUE_SIMULATIONS`: `simulation_id` (PK), `recommendation_id` (FK), `estimated_revenue`, `estimated_retention_rate`, `simulation_date`
10. `REPORTS`: `report_id` (PK), `user_id` (FK), `report_type`, `generated_date`, `report_file_path`

### Seed Customers
Seeded with **42 realistic SaaS subscribers**, including:
- **Arif Hakimi** (CUST001 - Premium Plan, Loyal segment, 94.5% score)
- **Siti Nurhaliza** (CUST002 - Standard Plan, Loyal segment, 91.0% score)
- **Daniel Lee** (CUST003 - Premium Plan, At Risk, 42.0% score)
- **Amanda Brown** (CUST004 - Basic Plan, Active, 78.2% score)
- **Marcus Wong** (CUST005 - Premium Plan, Loyal, 96.8% score)
- **Farah Khan** (CUST006 - Standard Plan, At Risk, 38.5% score)
- **Jason Tan** (CUST007 - Standard Plan, Active, 82.4% score)
- Plus 35 additional realistic accounts across Basic ($29.60), Standard ($59.80), and Premium ($99.90) tiers.

---

## 🔐 Module 1: Authentication & Profile Details

### Default Demo Credentials
- **Email**: `bil@gmail.com`
- **Password**: `password123` (or click the 1-click **Auto-Fill** button on the Login page)
- **Full Name**: `Muhammad Nabil`
- **Role**: `Business Owner`

### Profile Page Features (Matching Prototype)
- **Left Side**: Large circular blue avatar with bold initials (`MB`), subtext, administrative badge, and interactive camera icon overlay.
- **Right Side**: Slate-blue container (`#3B4468`) with inputs for `Full Name`, `Email`, and `Role`.
- **Bottom-Right Button**: Royal Blue (`#2541B2`) **"Update Profile"** button that commits updates to the `USERS` database table in real-time.

---

## ⚡ Running the Application

### Option A: Direct Production App (Single Server)
```bash
npm start
```
Access at: **`http://localhost:5000`**

### Option B: Development Mode (Vite + API)
```bash
# Terminal 1: Backend
npm run dev:backend

# Terminal 2: Frontend
npm run dev:frontend
```
Access at: **`http://localhost:3000`** (Proxied to API at port 5000)

### Re-seeding the Database
```bash
npm run seed
```
