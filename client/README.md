# SplitEasy

A full-stack group expense-splitting web application built with the MERN stack. Create groups, log shared expenses, and automatically calculate simplified settlements.

## Live Demo
- **Frontend (Vercel):** https://spliteasy-prajwal.vercel.app
- **Backend API (Render):** https://spliteasy-api-zlkf.onrender.com
- **API Health Check:** https://spliteasy-api-zlkf.onrender.com/api/health

> *Note: The backend runs on Render's free tier, so the first request after inactivity may take 30–50 seconds to wake up.*

## Tech Stack
- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas (Mongoose)
- **Authentication:** JWT (JSON Web Tokens)
- **Deployment:** Vercel (Frontend) & Render (Backend)

## Key Features
- User registration and JWT-based authentication
- Create and manage expense-splitting groups
- Add and track shared group expenses
- Automated settlement calculation (`Settle Up`) to minimize transactions

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Check API server status |
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Log in and receive a JWT |
| `GET / POST` | `/api/groups` | Fetch or create groups |
| `GET / POST` | `/api/expenses` | Fetch or add group expenses |

## Local Setup

### 1. Clone the repository
```bash
git clone [https://github.com/prajwalx115/splitease-prajwal.git](https://github.com/prajwalx115/splitease-prajwal.git)
cd splitease-prajwal