import { Router, Request, Response } from "express";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
  stripMongoId,
} from "../config/mongodb";
import { Booking, BookingStatus } from "../types";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const docs = await db
      .collection<Booking>("bookings")
      .find({})
      .sort({ created_at: -1 })
      .toArray();
    return res.json({ bookings: docs.map(stripMongoId) });
  } catch (err) {
    console.error("GET /api/bookings error:", err);
    return res
      .status(500)
      .json({ error: "Failed to fetch bookings from MongoDB" });
  }
});

router.post("/", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const body = req.body as Partial<Booking>;
    if (!body.car_id || !body.user_id || !body.start_date || !body.end_date) {
      return res
        .status(400)
        .json({ error: "Missing required booking fields" });
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const bookingsCol = db.collection<Booking>("bookings");

    const conflict = await bookingsCol.findOne({
      car_id: body.car_id,
      status: { $in: ["pending", "confirmed"] },
      start_date: { $lte: body.end_date },
      end_date: { $gte: body.start_date },
    });

    if (conflict) {
      return res.status(409).json({
        error: "Selected dates overlap with an existing reservation.",
      });
    }

    const newBooking: Booking = {
      id: body.id || `bk-${Date.now()}`,
      booking_code: body.booking_code || `DN-${Date.now().toString().slice(-6)}`,
      car_id: body.car_id,
      user_id: body.user_id,
      car_name: body.car_name,
      car_image: body.car_image,
      car_location: body.car_location,
      owner_id: body.owner_id,
      start_date: body.start_date,
      end_date: body.end_date,
      days: Number(body.days || 1),
      base_amount: Number(body.base_amount || 0),
      insurance_amount: Number(body.insurance_amount || 0),
      tax_amount: Number(body.tax_amount || 0),
      total_price: Number(body.total_price || 0),
      driver_name: body.driver_name || "",
      driver_phone: body.driver_phone || "",
      driver_email: body.driver_email || "",
      license_number: body.license_number || "",
      license_url: body.license_url,
      status: body.status || "pending",
      payment_status: body.payment_status || "pending",
      payment_method: body.payment_method || "razorpay",
      razorpay_order_id: body.razorpay_order_id,
      razorpay_payment_id: body.razorpay_payment_id,
      created_at: body.created_at || new Date().toISOString(),
    };

    await bookingsCol.insertOne(newBooking);
    return res.status(201).json({ booking: newBooking });
  } catch (err) {
    console.error("POST /api/bookings error:", err);
    return res
      .status(500)
      .json({ error: "Failed to save booking in MongoDB" });
  }
});

router.patch("/:id", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const id = String(req.params.id);
    const body = req.body as { status?: BookingStatus };
    if (!body.status) {
      return res.status(400).json({ error: "Booking status is required" });
    }

    const nextPaymentStatus =
      body.status === "rejected" || body.status === "cancelled"
        ? "refunded"
        : undefined;

    const db = await getMongoDb();
    await db.collection<Booking>("bookings").updateOne(
      { id },
      {
        $set: nextPaymentStatus
          ? { status: body.status, payment_status: nextPaymentStatus }
          : { status: body.status },
      }
    );

    return res.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/bookings/:id error:", err);
    return res
      .status(500)
      .json({ error: "Failed to update booking in MongoDB" });
  }
});

export default router;
