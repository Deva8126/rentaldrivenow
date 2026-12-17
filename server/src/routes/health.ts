import { Router, Request, Response } from "express";
import {
  ensureMongoSeeded,
  getMongoDb,
  getMongoDbName,
  isMongoConfigured,
} from "../config/mongodb";

const router = Router();

router.get("/db", async (_req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.json({
      configured: false,
      connected: false,
      provider: "demo",
      database: getMongoDbName(),
      message: "Set MONGODB_URI in server/.env to connect MongoDB.",
    });
  }

  try {
    const db = await getMongoDb();
    await db.command({ ping: 1 });
    await ensureMongoSeeded(db);

    const [users, cars, bookings, reviews] = await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("cars").countDocuments(),
      db.collection("bookings").countDocuments(),
      db.collection("reviews").countDocuments(),
    ]);

    return res.json({
      configured: true,
      connected: true,
      provider: "mongodb",
      database: getMongoDbName(),
      counts: { users, cars, bookings, reviews },
    });
  } catch (err) {
    console.error("MongoDB health check failed:", err);
    return res.status(500).json({
      configured: true,
      connected: false,
      provider: "mongodb",
      database: getMongoDbName(),
      error: err instanceof Error ? err.message : "Unable to connect to MongoDB",
    });
  }
});

export default router;
