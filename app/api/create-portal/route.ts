import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    const { email, returnUrl } = await req.json();

    const stripe = getStripe();

    const customers = await stripe.customers.search({
      query: `email:'${email}'`,
    });

    const customerId = customers.data[0]?.id;
    if (!customerId) {
      return NextResponse.json(
        { error: "Customer not found." },
        { status: 404 },
      );
    }

    const originHeader = req.headers.get("origin");
    const forwardedProto = req.headers.get("x-forwarded-proto");
    const forwardedHost = req.headers.get("x-forwarded-host");

    const computedBase =
      originHeader ||
      (forwardedHost
        ? `${forwardedProto || "https"}://${forwardedHost}`
        : process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000");

    const safeReturnUrl =
      typeof returnUrl === "string" &&
      (returnUrl.startsWith("http://") || returnUrl.startsWith("https://"))
        ? returnUrl
        : `${computedBase}/app`;

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: safeReturnUrl,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe Portal Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
