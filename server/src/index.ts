import "dotenv/config";
import express from "express";
import cors from "cors";
import healthRoutes from "./routes/health";
import bootstrapRoutes from "./routes/bootstrap";
import authRoutes from "./routes/auth";
import carsRoutes from "./routes/cars";
import bookingsRoutes from "./routes/bookings";
import usersRoutes from "./routes/users";
import reviewsRoutes from "./routes/reviews";
import paymentRoutes from "./routes/payments";
import { isMongoConfigured } from "./config/mongodb";

const app = express();
const PORT = Number(process.env.PORT || 5000);

const hasExplicitClientUrl = Boolean(process.env.CLIENT_URL?.trim());
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        !hasExplicitClientUrl ||
        allowedOrigins.includes("*") ||
        allowedOrigins.includes(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));

app.get("/", (_req, res) => {
  res.json({
    service: "DriveNow Rentals API Server",
    status: "ok",
    database: isMongoConfigured() ? "mongodb" : "demo",
    endpoints: [
      "GET /api/health/db",
      "GET /api/bootstrap",
      "POST|PUT /api/auth/otp",
      "GET|POST /api/cars",
      "PATCH|DELETE /api/cars/:id",
      "GET|POST /api/bookings",
      "PATCH /api/bookings/:id",
      "PATCH /api/users/:id",
      "POST /api/reviews",
      "POST /api/payments/create-order",
      "POST /api/payments/verify",
      "POST /api/payments/stripe",
    ],
  });
});

app.use("/api/health", healthRoutes);
app.use("/api/bootstrap", bootstrapRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cars", carsRoutes);
app.use("/api/bookings", bookingsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/reviews", reviewsRoutes);
app.use("/api/payments", paymentRoutes);

app.listen(PORT, () => {
  console.log(`DriveNow Express API server listening on http://localhost:${PORT}`);
});
