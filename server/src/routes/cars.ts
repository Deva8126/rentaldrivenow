import { Router, Request, Response } from "express";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
  stripMongoId,
} from "../config/mongodb";
import { Car } from "../types";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const docs = await db
      .collection<Car>("cars")
      .find({})
      .sort({ created_at: -1 })
      .toArray();
    return res.json({ cars: docs.map(stripMongoId) });
  } catch (err) {
    console.error("GET /api/cars error:", err);
    return res.status(500).json({ error: "Failed to fetch cars from MongoDB" });
  }
});

router.post("/", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const body = req.body as Partial<Car>;
    if (!body.name || !body.brand || !body.price_per_day || !body.owner_id) {
      return res.status(400).json({ error: "Missing required car fields" });
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const newCar: Car = {
      id: body.id || `car-${Date.now()}`,
      owner_id: body.owner_id,
      owner_name: body.owner_name,
      owner_phone: body.owner_phone,
      owner_verified: body.owner_verified,
      name: body.name,
      brand: body.brand,
      model_year: Number(body.model_year || 2024),
      car_type: body.car_type || "SUV",
      price_per_day: Number(body.price_per_day),
      image: body.image || "",
      images: Array.isArray(body.images) ? body.images : [],
      seats: Number(body.seats || 5),
      fuel: body.fuel || "Petrol",
      transmission: body.transmission || "Auto",
      mileage: body.mileage || "18 km/l",
      ac: body.ac ?? true,
      features: Array.isArray(body.features) ? body.features : [],
      location: body.location || "Cyber Hub, Gurugram",
      available: body.available ?? true,
      approved: body.approved ?? false,
      rating: Number(body.rating ?? 5.0),
      reviews_count: Number(body.reviews_count ?? 0),
      created_at: body.created_at || new Date().toISOString(),
    };

    await db.collection<Car>("cars").insertOne(newCar);
    return res.status(201).json({ car: newCar });
  } catch (err) {
    console.error("POST /api/cars error:", err);
    return res.status(500).json({ error: "Failed to save car in MongoDB" });
  }
});

router.patch("/:id", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const id = String(req.params.id);
    const updates = req.body as Partial<Car>;
    const sanitized = { ...updates };
    delete (sanitized as Record<string, unknown>)._id;
    delete sanitized.id;

    const db = await getMongoDb();
    await db.collection<Car>("cars").updateOne({ id }, { $set: sanitized });

    return res.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/cars/:id error:", err);
    return res.status(500).json({ error: "Failed to update car in MongoDB" });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const id = String(req.params.id);
    const db = await getMongoDb();
    await db.collection<Car>("cars").deleteOne({ id });
    return res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/cars/:id error:", err);
    return res.status(500).json({ error: "Failed to delete car from MongoDB" });
  }
});

export default router;
