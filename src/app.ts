import express from "express";

import authRoutes from "./modules/auth/auth.routes.js";
import { errorMiddleware  } from "./middleware/error.middleware.js";
import { notFoundHandler } from "./middleware/not-found.middleware.js";

import adminRoutes from "./modules/admin/admin.routes.js";
import cowRoutes from "./modules/cows/cow.routes.js";
import farmRoutes from "./modules/admin/farm-member.routes.js"
import capitalRoutes from "./modules/capital-contributions/capital-contribution.routes.js"

import cors from 'cors';
import expenseRoutes from "./modules/expenses/expense.routes.js";
import paymentRoutes from "./modules/payments/payment.routes.js";
import incomeRoutes from "./modules/incomes/income.routes.js";
import milkProductionRoutes from "./modules/milk-production/milk-production.routes.js";
import feedRoutes from "./modules/feed/feed.routes.js";

const app = express();


app.use(cors({
  origin: [
    'http://localhost:4200', 
    'http://mca-elite.s3-website-ap-southeast-2.amazonaws.com'
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));


app.use(express.json());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Cow Farm API is running",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/admin", adminRoutes);
app.use("/api/cows", cowRoutes);
app.use("/admin",farmRoutes);
app.use("/capital",capitalRoutes);
app.use('/expenses', expenseRoutes);

app.use('/expenses', paymentRoutes);

app.use('/incomes', incomeRoutes);
app.use('/milk-production', milkProductionRoutes);

app.use('/feed', feedRoutes);


app.use(notFoundHandler);
app.use(errorMiddleware );

export default app;


