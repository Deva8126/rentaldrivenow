import { Router, Request, Response } from "express";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
  OtpDocument,
  stripMongoId,
} from "../config/mongodb";
import { User, UserRole } from "../types";

const router = Router();

router.post("/otp", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const body = req.body as { email?: string };
    const email = body.email?.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return res
        .status(400)
        .json({ error: "Please enter a valid email address." });
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

    await db.collection<OtpDocument>("otps").updateOne(
      { email },
      {
        $set: {
          email,
          otp,
          createdAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
        },
      },
      { upsert: true }
    );

    return res.json({ ok: true, demoOtp: otp });
  } catch (err) {
    console.error("POST /api/auth/otp error:", err);
    return res.status(500).json({ error: "Failed to generate OTP" });
  }
});

router.put("/otp", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const body = req.body as {
      email?: string;
      otp?: string;
      role?: UserRole;
      name?: string;
      phone?: string;
    };

    const email = body.email?.trim().toLowerCase();
    const otp = body.otp?.trim();
    if (!email || !otp) {
      return res
        .status(400)
        .json({ error: "Email and OTP are required." });
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const otpsCol = db.collection<OtpDocument>("otps");
    const otpDoc = await otpsCol.findOne({ email });

    if (
      !otpDoc ||
      otpDoc.otp !== otp ||
      new Date(otpDoc.expiresAt).getTime() < Date.now()
    ) {
      return res
        .status(400)
        .json({ error: "Invalid or expired OTP code. Please try again." });
    }

    await otpsCol.deleteOne({ email });

    const usersCol = db.collection<User>("users");
    const existing = await usersCol.findOne({ email });
    const role: UserRole = body.role || existing?.role || "customer";

    if (existing) {
      const updatedFields: Partial<User> = {
        role,
        name: body.name?.trim() || existing.name,
        phone: body.phone?.trim() || existing.phone,
      };
      await usersCol.updateOne({ email }, { $set: updatedFields });
      const refreshed = await usersCol.findOne({ email });
      return res.json({
        user: refreshed ? stripMongoId(refreshed) : stripMongoId(existing),
      });
    }

    const newUser: User = {
      id: `u-${Date.now()}`,
      name: body.name?.trim() || email.split("@")[0],
      email,
      role,
      phone: body.phone?.trim() || "+91 98110 22334",
      verified: role === "admin",
      created_at: new Date().toISOString(),
    };
    await usersCol.insertOne(newUser);
    return res.status(201).json({ user: newUser });
  } catch (err) {
    console.error("PUT /api/auth/otp error:", err);
    return res.status(500).json({ error: "Failed to verify OTP" });
  }
});

export default router;
