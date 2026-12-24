# SplitEasy — Full-Stack Group Expense Tracker

SplitEasy is a full-stack web application built with **ReactJS**, **Node.js**, **Express**, and **MongoDB Atlas** that helps groups track shared expenses, monitor individual balances, and calculate simplified equal-split settlements.

## Features
- **Group Member Management:** Add group members with case-insensitive duplicate protection and block removal of members linked to active expenses.
- **Expense CRUD:** Create, view, edit, and delete group expenses with payer validation against registered members.
- **Live Split & Balance Engine:** Automatically computes total group spend, equal share per member, net balances (`Paid` vs. `Owes`), and simplified **"who pays whom"** settlement transactions.
- **Persistent Storage:** All members and expenses persist in MongoDB Atlas.

## Project Structure
```text
Week1 Spliteasy/
├── client/                 # React + Vite frontend (plain CSS)
│   └── src/
│       ├── App.jsx         # Main UI, state management & settlement logic
│       └── App.css         # Responsive styling
├── server/                 # Node.js + Express REST API
│   ├── models/
│   │   ├── Person.js       # Mongoose schema for group members
│   │   └── Expense.js      # Mongoose schema for expenses
│   ├── Index.js            # Express server, MongoDB connection & API routes
│   └── .env                # Environment variables (MONGO_URI, PORT)
├── .gitignore
└── README.md