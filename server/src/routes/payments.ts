import { Router, Request, Response } from "express";
import crypto from "crypto";
import Razorpay from "razorpay";

const router = Router();

router.post("/create-order", async (req: Request, res: Response) => {
  try {
    const body = req.body as { amount?: number | string; receipt?: string };
    const amountInRupees = Number(body.amount);
    const receipt = String(body.receipt || `rcpt_${Date.now()}`);

    if (!amountInRupees || amountInRupees <= 0) {
      return res.status(400).json({ error: "Invalid payment amount" });
    }

    const keyId =
      process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (
      keyId &&
      keySecret &&
      !keyId.includes("your_key_id") &&
      !keySecret.includes("your_razorpay_key_secret")
    ) {
      const razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });

      const order = await razorpay.orders.create({
        amount: Math.round(amountInRupees * 100),
        currency: "INR",
        receipt,
      });

      return res.json({
        mode: "live",
        keyId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
      });
    }

    return res.json({
      mode: "sandbox",
      keyId: "rzp_test_drivenow_demo",
      orderId: `order_DN_${Date.now()}`,
      amount: Math.round(amountInRupees * 100),
      currency: "INR",
    });
  } catch (err) {
    console.error("Razorpay create-order error:", err);
    return res.status(500).json({ error: "Unable to create Razorpay order" });
  }
});

router.post("/verify", async (req: Request, res: Response) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      mode,
    } = req.body as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      mode?: string;
    };

    if (mode === "sandbox") {
      return res.json({
        verified: true,
        paymentId: razorpay_payment_id || `pay_DN_${Date.now()}`,
        orderId: razorpay_order_id,
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret || keySecret.includes("your_razorpay_key_secret")) {
      return res.json({
        verified: true,
        paymentId: razorpay_payment_id || `pay_DN_${Date.now()}`,
        orderId: razorpay_order_id,
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res
        .status(400)
        .json({ verified: false, error: "Invalid payment signature" });
    }

    return res.json({
      verified: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
    });
  } catch (err) {
    console.error("Razorpay verify error:", err);
    return res
      .status(500)
      .json({ verified: false, error: "Verification failed" });
  }
});

router.post("/stripe", async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      amount?: number | string;
      carName?: string;
      carId?: string;
      bookingCode?: string;
    };
    const amountInRupees = Number(body.amount);
    const carName = String(body.carName || "DriveNow Car Rental");
    const carId = String(body.carId || "");
    const bookingCode = String(body.bookingCode || `DN-${Date.now()}`);

    if (!amountInRupees || amountInRupees <= 0) {
      return res.status(400).json({ error: "Invalid payment amount" });
    }

    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.CLIENT_URL ||
      "http://localhost:3000";

    if (
      stripeSecret &&
      !stripeSecret.includes("your_stripe_secret") &&
      stripeSecret.startsWith("sk_")
    ) {
      const params = new URLSearchParams();
      params.append("mode", "payment");
      params.append(
        "success_url",
        `${appUrl}/book/${carId}?stripe_status=success&session_id={CHECKOUT_SESSION_ID}`
      );
      params.append(
        "cancel_url",
        `${appUrl}/book/${carId}?stripe_status=cancelled`
      );
      params.append("line_items[0][price_data][currency]", "inr");
      params.append("line_items[0][price_data][product_data][name]", carName);
      params.append(
        "line_items[0][price_data][product_data][description]",
        `Booking Reference ${bookingCode}`
      );
      params.append(
        "line_items[0][price_data][unit_amount]",
        String(Math.round(amountInRupees * 100))
      );
      params.append("line_items[0][quantity]", "1");

      const stripeRes = await fetch(
        "https://api.stripe.com/v1/checkout/sessions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stripeSecret}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );

      const session = (await stripeRes.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };
      if (!stripeRes.ok) {
        return res.status(400).json({
          error: session.error?.message || "Stripe session creation failed",
        });
      }

      return res.json({
        mode: "live",
        sessionId: session.id,
        checkoutUrl: session.url,
      });
    }

    return res.json({
      mode: "sandbox",
      sessionId: `cs_test_DN_${Date.now()}`,
      paymentIntentId: `pi_test_DN_${Date.now()}`,
    });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return res
      .status(500)
      .json({ error: "Unable to initialize Stripe checkout" });
  }
});

export default router;
