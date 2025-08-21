"use client";

import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!stripe || !elements) return;

    setLoading(true);
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    });

    setLoading(false);

    if (error) {
      setMessage(error.message ?? "Payment failed.");
      return;
    }
    if (paymentIntent?.status === "succeeded") {
      setMessage("✅ Payment successful!");
    } else if (paymentIntent?.status === "processing") {
      setMessage("⏳ Payment processing…");
    } else {
      setMessage("⚠️ Payment status: " + (paymentIntent?.status ?? "unknown"));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        maxWidth: 420,
        margin: "40px auto",
        padding: 24,
        borderRadius: 12,
        boxShadow: "0 8px 30px rgba(0,0,0,.08)",
      }}
    >
      <h2 style={{ marginBottom: 16 }}>Pay $10.00 (Test)</h2>
      <PaymentElement />
      <button
        type="submit"
        disabled={!stripe || loading}
        style={{
          marginTop: 16,
          width: "100%",
          padding: "12px 16px",
          borderRadius: 10,
          fontWeight: 600,
        }}
      >
        {loading ? "Processing..." : "Pay"}
      </button>
      {message && <p style={{ marginTop: 12 }}>{message}</p>}
      <p style={{ marginTop: 16, fontSize: 12, opacity: 0.7 }}>
        Use test card <code>4242 4242 4242 4242</code>, any future expiry, any
        CVC.
      </p>
    </form>
  );
}

export default function Page() {
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  useEffect(() => {
    // Create a PaymentIntent when the page loads
    fetch("/api/create-payment-intent", { method: "POST" })
      .then((r) => r.json())
      .then((data) => setClientSecret(data.clientSecret))
      .catch((e) => console.error(e));
  }, []);

  if (!clientSecret)
    return (
      <div style={{ padding: 24, textAlign: "center" }}>
        Initializing checkout…
      </div>
    );

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: { theme: "stripe" },
      }}
    >
      <CheckoutForm />
    </Elements>
  );
}
