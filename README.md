# 🌶️ The Spicy Venue – Smart Restaurant Management System

A full-stack web application for managing a South Indian restaurant.
Built with **Python Flask**, **MySQL**, and vanilla **HTML/CSS/JS**.

---

## 📁 Project Structure

```
spicy-venue/
├── backend/
│   ├── app.py              ← Flask backend (all API routes)
│   ├── requirements.txt    ← Python dependencies
│   └── .env                ← Environment variables (edit this!)
├── frontend/
│   ├── templates/
│   │   └── index.html      ← Main HTML page
│   └── static/
│       ├── css/style.css   ← All styles
│       └── js/app.js       ← Frontend JavaScript (API calls)
└── database/
    └── schema.sql          ← MySQL schema + seed data
```

---

## ⚡ Quick Setup

### 1. Install MySQL and create the database
```bash
mysql -u root -p < database/schema.sql
```

### 2. Configure environment
Edit `backend/.env`:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=spicy_venue
SECRET_KEY=any-random-secret
```

### 3. Install Python dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 4. Run the server
```bash
cd backend
python app.py
```

### 5. Open in browser
```
http://localhost:5000
```

---

## 🔐 Admin Login

URL: `http://localhost:5000` → Click **Admin** in navbar

| Username | Password   |
|----------|------------|
| admin    | admin1234  |

---

## 🌐 API Endpoints

### Menu
| Method | Endpoint              | Description           |
|--------|-----------------------|-----------------------|
| GET    | /api/menu             | Get all menu items    |
| GET    | /api/menu?category=X  | Filter by category    |
| GET    | /api/categories       | Get all categories    |

### Orders
| Method | Endpoint                      | Description           |
|--------|-------------------------------|-----------------------|
| POST   | /api/orders                   | Create new order      |
| GET    | /api/orders                   | List all orders (admin) |
| GET    | /api/orders/:id               | Get order details     |
| PATCH  | /api/orders/:id/status        | Update order status   |

### Payments (Simulated)
| Method | Endpoint                      | Description           |
|--------|-------------------------------|-----------------------|
| POST   | /api/payments/initiate        | Start payment session |
| POST   | /api/payments/verify-otp      | Verify OTP            |
| POST   | /api/payments/confirm         | Confirm & save payment|

### Bookings
| Method | Endpoint                      | Description           |
|--------|-------------------------------|-----------------------|
| POST   | /api/bookings                 | Create booking        |
| GET    | /api/bookings                 | List bookings (admin) |
| PATCH  | /api/bookings/:id/cancel      | Cancel booking        |

### Admin
| Method | Endpoint                      | Description           |
|--------|-------------------------------|-----------------------|
| POST   | /api/admin/login              | Admin login           |
| POST   | /api/admin/logout             | Admin logout          |
| GET    | /api/admin/stats              | Dashboard statistics  |

---

## ✨ Features

- 🍽️ **Menu** – 16 South Indian dishes with real food images, category filter
- 🛒 **Cart** – Add/remove items, auto GST calculation
- 💳 **Payment Gateway** – Simulated Razorpay with UPI, Card, Net Banking, Wallets, COD
- 📅 **Table Booking** – Full reservation form with date/time
- 🔐 **Admin Panel** – Login-protected dashboard with live stats
- 📦 **Order Management** – Real-time order status updates
- 🗄️ **MySQL Database** – Full relational schema with seed data

---

## 🛠️ Tech Stack

| Layer    | Technology            |
|----------|-----------------------|
| Frontend | HTML5, CSS3, Vanilla JS |
| Backend  | Python 3.10+, Flask   |
| Database | MySQL 8.0             |
| Fonts    | Google Fonts (Playfair Display, DM Sans) |

---

## 📝 Notes

- Payment gateway is **simulated** (demo mode). Any 6-digit OTP is accepted.
- To integrate real Razorpay, replace `/api/payments/*` routes with Razorpay SDK calls.
- Images sourced from Wikimedia Commons (freely licensed).
- For production, use `gunicorn` instead of Flask dev server.
