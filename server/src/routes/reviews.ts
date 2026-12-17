import { Router, Request, Response } from "express";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
} from "../config/mongodb";
import { Car, Review } from "../types";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const body = req.body as Partial<Review>;
    if (!body.car_id || !body.user_id || !body.comment || !body.rating) {
      return res
        .status(400)
        .json({ error: "Missing required review fields" });
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const newReview: Review = {
      id: body.id || `rev-${Date.now()}`,
      car_id: body.car_id,
      user_id: body.user_id,
      user_name: body.user_name || "Verified Renter",
      rating: Math.min(5, Math.max(1, Number(body.rating))),
      comment: body.comment,
      created_at: body.created_at || new Date().toISOString(),
    };

    const reviewsCol = db.collection<Review>("reviews");
    await reviewsCol.insertOne(newReview);

    const carReviews = await reviewsCol
      .find({ car_id: body.car_id })
      .toArray();
    const avg =
      carReviews.reduce((acc, r) => acc + Number(r.rating), 0) /
      Math.max(1, carReviews.length);
    const roundedAvg = Number(avg.toFixed(1));

    const carsCol = db.collection<Car>("cars");
    const existingCar = await carsCol.findOne({ id: body.car_id });
    const nextCount = Math.max(
      (existingCar?.reviews_count || 0) + 1,
      carReviews.length
    );
    await carsCol.updateOne(
      { id: body.car_id },
      { $set: { rating: roundedAvg, reviews_count: nextCount } }
    );

    return res.status(201).json({
      review: newReview,
      rating: roundedAvg,
      reviews_count: nextCount,
    });
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return res
      .status(500)
      .json({ error: "Failed to save review in MongoDB" });
  }
});

export default router;
