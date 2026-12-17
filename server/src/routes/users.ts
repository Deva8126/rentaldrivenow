import { Router, Request, Response } from "express";
import { getMongoDb, isMongoConfigured, stripMongoId } from "../config/mongodb";
import { User } from "../types";

const router = Router();

router.patch("/:id", async (req: Request, res: Response) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: "MongoDB is not configured" });
  }

  try {
    const id = String(req.params.id);
    const body = req.body as Partial<User>;
    const updates: Partial<User> = {};

    if (typeof body.name === "string") updates.name = body.name;
    if (typeof body.phone === "string") updates.phone = body.phone;
    if (typeof body.license === "string") updates.license = body.license;
    if (typeof body.license_url === "string") updates.license_url = body.license_url;
    if (typeof body.verified === "boolean") updates.verified = body.verified;

    const db = await getMongoDb();
    await db.collection<User>("users").updateOne({ id }, { $set: updates });
    const updatedDoc = await db.collection<User>("users").findOne({ id });

    return res.json({
      ok: true,
      user: updatedDoc ? stripMongoId(updatedDoc) : null,
    });
  } catch (err) {
    console.error("PATCH /api/users/:id error:", err);
    return res
      .status(500)
      .json({ error: "Failed to update user in MongoDB" });
  }
});

export default router;
