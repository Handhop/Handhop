import type { Metadata } from "next";

export const metadata: Metadata = { title: "Payment | Handhop", robots: { index: false } };

// PayMongo sends people here after the payment page. The money is added by the server, not by this page.
export default function TopupDone() {
  return (
    <main style={{ maxWidth: "32rem", margin: "4rem auto", padding: "0 1rem", fontFamily: "system-ui, sans-serif" }}>
      <h1>Thanks!</h1>
      <p>If your payment went through, your Handhop Wallet is topped up in a minute.</p>
      <p>Go back to the Handhop app and open the Wallet tab.</p>
    </main>
  );
}
