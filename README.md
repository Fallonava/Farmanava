# Farmanava Enterprise ERP 🏥💊

Farmanava is a modern, high-performance Enterprise Resource Planning (ERP) system specifically designed for pharmacies and clinics. Built with a focus on speed, aesthetics, and robust data handling, it provides a comprehensive suite for managing multi-branch operations.

## ✨ Features

### 🏢 Multi-Branch Management
- Real-time stock aggregation across all branches.
- Inter-branch stock transfers and mutation tracking.
- Branch-specific petty cash management.

### 📦 Inventory & Procurement
- Smart inventory tracking with batch and expiration management.
- Supplier (PBF) management and purchase order tracking.
- Stock adjustments and ledger history.
- Defecta system for automatic stock replenishment alerts.

### 👥 Human Resource Information System (HRIS)
- **Shift Scheduling**: Dynamic rostering for employees across branches.
- **Attendance**: Real-time clock-in/out with status tracking (Present, Late, Absent).
- **Payroll**: Automated salary calculation based on attendance, roles, and allowances.

### 💰 Point of Sale (POS) & Finance
- Modern, "Apple-style" POS interface with keyboard shortcuts.
- Digital prescription (E-Resep) management.
- Daily financial books and petty cash tracking.
- Activity logs for every critical action (Audit Trail).

## 🛠 Tech Stack

- **Backend**: Laravel 13 (PHP 8.3+), MySQL/PostgreSQL, Laravel Sanctum (Auth).
- **Frontend**: React, Vite, TanStack Router, TanStack Query, Framer Motion (Animations).
- **Styling**: Modern CSS with Glassmorphism and Premium Aesthetics.
- **Observability**: Spatie Activity Log, Laravel Pail.

## 🚀 Getting Started

### Prerequisites
- PHP 8.3 or higher
- Composer
- Node.js & npm
- Database (MySQL, PostgreSQL, or SQLite)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/farmanava.git
   cd farmanava
   ```

2. **Setup Backend (API)**:
   ```bash
   cd api
   composer install
   cp .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve
   ```

3. **Setup Frontend**:
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```

## 🎨 Design Philosophy
Farmanava follows a "Premium & Clean" aesthetic, drawing inspiration from Apple's design language. It utilizes glassmorphism, smooth micro-animations, and a focus on UX efficiency to ensure that managing a pharmacy feels like using a state-of-the-art consumer app.

## 📄 License
This project is licensed under the MIT License.
