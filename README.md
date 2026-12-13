# 🛒 QShopn – Full Stack E-commerce Platform

QShopn is a modern, scalable full-stack e-commerce platform designed to manage products, orders, payments, and user interactions efficiently. It supports real-time order flow, secure payments, and an admin dashboard for business management.

--- 

## 🚀 Tech Stack

### 🔹 Frontend
- React (Vite) 
- Tailwind CSS
- Axios
- React Router

### 🔹 Backend
- Spring Boot (Java)
- Spring MVC Architecture
- Spring Security (JWT Authentication)
- Hibernate / JPA

### 🔹 Database
- PostgreSQL (Neon DB)

### 🔹 Cloud & Services
- Backend Hosting: Render / GCP VM
- Frontend Hosting: Vercel
- Storage: Cloudflare R2
- Email Service: SendGrid / GoDaddy SMTP
- Payments: Razorpay

---

## ✨ Features

### 👤 User Features
- User Registration & Login (JWT Authentication)
- Browse Products
- Add to Cart
- Place Orders
- Track Order Status
- Payment Integration (UPI / Razorpay)

### 🛠️ Admin Features
- Dashboard Analytics
- Product Management (CRUD)
- Order Management
- Status Flow Control (Pending → Processing → Delivered / Cancelled)
- User Management

### 📦 Order Flow System
- Dynamic Order Status Updates
- Cancel Order with Confirmation Dialog
- Real-time Order Tracking

---

## 🏗️ Architecture

Controller → Service → Repository → Database


- **Controller** → Handles HTTP requests  
- **Service** → Business logic  
- **Repository** → Database access  

---

## 🌐 Deployment

| Service        | Platform            |
|----------------|---------------------|
| Frontend       | Vercel              |
| Backend        | Render / GCP VM     |
| Database       | Neon (PostgreSQL)   |
| Storage        | Cloudflare R2       |
| Email Service  | SendGrid / GoDaddy  |

---

## ⚙️ Environment Variables

### Backend (`application.properties`)
```properties
spring.datasource.url=YOUR_DB_URL
spring.datasource.username=YOUR_DB_USERNAME
spring.datasource.password=YOUR_DB_PASSWORD

jwt.secret=YOUR_SECRET_KEY

spring.mail.username=YOUR_EMAIL
spring.mail.password=YOUR_PASSWORD

razorpay.key=YOUR_KEY
razorpay.secret=YOUR_SECRET

```
---

## 📊 Monitoring & Logs

- Spring Boot Actuator (metrics)
- Logs via:
  - GCP VM logs
  - Render logs
- Optional:
  - Prometheus + Grafana

---

## 📂 Project Structure
```text
qshopn/
├── frontend/                # React + Vite Application
│   ├── src/
│   ├── public/
│   └── package.json
└── backend/                 # Backend API (Layered Architecture)
    ├── controller/          # REST Endpoints & Request Mapping
    ├── service/             # Business Logic & Validation
    ├── repository/          # Data Access Layer & Queries
    ├── model/               # Database Entities & Schemas
    ├── config/              # Security, Database, & App Configs
    └── main.ext             # Application Entry Point
```

---

## 🔐 Security

- JWT-based Authentication
- Role-based Authorization (Admin/User)
- Password Encryption (BCrypt)
- Secure API Endpoints

---

## 🧪 API Testing

- Postman
- Swagger (optional)

---

## 📈 Future Enhancements

- Microservices Architecture Migration
- Kafka for Event Streaming
- Redis for Caching
- Advanced Analytics Dashboard
- AI-based Recommendations

---

## ⭐ Support

If you like this project:
- ⭐ Star the repo  
- 🍴 Fork it  
- 🛠️ Contribute  


QShopn follows a **Monolithic Architecture** using **MVC pattern**:
