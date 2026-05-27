import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Shield } from "lucide-react";
import RechargeCard   from "./RechargeCard";
import WalletBalance  from "./WalletBalance";
import RechargeSuccess from "./RechargeSuccess";
import QRScanner      from "./QRScanner";
import { BACKEND_URL } from "../apiConfig";

// ─── Plan catalogue ──────────────────────────────────────────────────────────
export const RECHARGE_PLANS = [
  { id: "p30",  amount: 30,  minutes: 1,  label: "1 Min",  rateLabel: "₹30/min" },
  { id: "p99",  amount: 99,  minutes: 5,  label: "5 Min",  rateLabel: "₹19.8/min", popular: true },
  { id: "p199", amount: 199, minutes: 12, label: "12 Min", rateLabel: "₹16.6/min" },
  { id: "p499", amount: 499, minutes: 35, label: "35 Min", rateLabel: "₹14.3/min", bestValue: true },
];

// ─── Payment method catalogue ────────────────────────────────────────────────
const PAYMENT_METHODS = [
  { id: "upi",        label: "UPI",         icon: "⚡" },
  { id: "gpay",       label: "Google Pay",  icon: "G"  },
  { id: "phonepe",    label: "PhonePe",     icon: "₱"  },
  { id: "paytm",      label: "Paytm",       icon: "P"  },
  { id: "card",       label: "Card",        icon: "💳" },
  { id: "netbanking", label: "Net Banking", icon: "🏦" },
  { id: "wallet",     label: "Wallets",     icon: "👛" },
  { id: "qr",         label: "Scan QR",     icon: "📷" },
];

// Razorpay key from env  →  set VITE_RAZORPAY_KEY_ID=rzp_test_... in frontend/.env
const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID;

// ─── Hook: load Razorpay checkout script once ────────────────────────────────
function useRazorpayScript() {
  const [loaded, setLoaded] = useState(typeof window !== "undefined" && !!window.Razorpay);

  useEffect(() => {
    if (window.Razorpay) { setLoaded(true); return; }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => setLoaded(true);
    s.onerror = () => console.error("[VedVani] Razorpay script failed to load");
    document.head.appendChild(s);
  }, []);

  return loaded;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function RechargeScreen({
  onBack,
  walletSeconds,
  walletBalance,
  onRechargeSuccess,
}) {
  const [selectedPlan,   setSelectedPlan]   = useState(RECHARGE_PLANS[1]); // default ₹99
  const [selectedMethod, setSelectedMethod] = useState("upi");
  const [paying,         setPaying]         = useState(false);
  const [error,          setError]          = useState("");
  const [showSuccess,    setShowSuccess]    = useState(false);
  const [paidPlan,       setPaidPlan]       = useState(null);
  const [showQR,         setShowQR]         = useState(false);

  const razorpayLoaded = useRazorpayScript();

  // ── Open Razorpay checkout ─────────────────────────────────────────────────
  const handlePay = useCallback(async () => {
    if (!selectedPlan || paying) return;
    setError("");

    // QR scanner shortcut
    if (selectedMethod === "qr") {
      setShowQR(true);
      return;
    }

    if (!RAZORPAY_KEY) {
      setError(
        "Razorpay key not configured. Add VITE_RAZORPAY_KEY_ID=rzp_test_... to frontend/.env and restart the dev server."
      );
      return;
    }

    if (!razorpayLoaded) {
      setError("Payment gateway is still loading — please try again in a moment.");
      return;
    }

    setPaying(true);
    try {
      // 1. Create order on backend
      const orderRes = await fetch(`${BACKEND_URL}/payment/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: selectedPlan.amount }),
      });
      const order = await orderRes.json();
      if (!orderRes.ok) throw new Error(order.detail || "Order creation failed");

      // 2. Build prefill based on chosen method
      const prefill = {};
      if (["gpay", "phonepe", "paytm"].includes(selectedMethod)) {
        prefill.method = "upi";
      } else if (selectedMethod === "card") {
        prefill.method = "card";
      } else if (selectedMethod === "netbanking") {
        prefill.method = "netbanking";
      } else if (selectedMethod === "wallet") {
        prefill.method = "wallet";
      }

      // 3. Open Razorpay modal
      const rzpOptions = {
        key:         RAZORPAY_KEY,
        amount:      order.amount,     // paise
        currency:    order.currency,
        name:        "VedVani",
        description: `${selectedPlan.label} Astrology Consultation`,
        order_id:    order.id,
        prefill,
        theme:       { color: "#d4af37" },
        modal:       { ondismiss: () => setPaying(false), confirm_close: false },

        handler: async (response) => {
          try {
            // 4. Verify signature on backend
            const verifyRes = await fetch(`${BACKEND_URL}/payment/verify`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id:   response.razorpay_order_id,
                razorpay_signature:  response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(verifyData.detail || "Verification failed");

            // 5. Success
            setPaidPlan(selectedPlan);
            setShowSuccess(true);
            onRechargeSuccess(selectedPlan);
          } catch (err) {
            setError("Payment verification failed: " + err.message);
          } finally {
            setPaying(false);
          }
        },
      };

      const rzp = new window.Razorpay(rzpOptions);
      rzp.on("payment.failed", (resp) => {
        setError("Payment failed: " + (resp.error?.description || "Unknown error"));
        setPaying(false);
      });
      rzp.open();

    } catch (err) {
      setError(err.message);
      setPaying(false);
    }
  }, [selectedPlan, selectedMethod, razorpayLoaded, paying, onRechargeSuccess]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="page">
      <div className="phone rechargePhone">
        {/* Cosmic glow */}
        <div className="topGlow" />

        {/* ── Header ── */}
        <header className="recharge-header">
          <button className="recharge-back" onClick={onBack} aria-label="Go back">
            <ArrowLeft size={20} />
          </button>
          <div className="recharge-title">
            <span className="recharge-om">ॐ</span>
            Recharge Wallet
          </div>
          <div style={{ width: 38 }} /> {/* spacer to centre the title */}
        </header>

        {/* ── Scrollable body ── */}
        <div className="recharge-scroll">

          {/* Wallet balance */}
          <WalletBalance seconds={walletSeconds} balance={walletBalance} />

          {/* Plans */}
          <section className="recharge-section">
            <div className="recharge-section-title">
              <span className="section-dot" />
              Choose Your Plan
            </div>
            <div className="recharge-plans-grid">
              {RECHARGE_PLANS.map((plan) => (
                <RechargeCard
                  key={plan.id}
                  plan={plan}
                  selected={selectedPlan?.id === plan.id}
                  onSelect={setSelectedPlan}
                />
              ))}
            </div>
          </section>

          {/* Selected plan summary */}
          {selectedPlan && (
            <div className="plan-summary">
              <div className="plan-summary-row">
                <span>Selected Plan</span>
                <span className="plan-summary-val">
                  {selectedPlan.label} &nbsp;·&nbsp; ₹{selectedPlan.amount}
                </span>
              </div>
              <div className="plan-summary-row">
                <span>Consultation Time</span>
                <span className="plan-summary-val">
                  {selectedPlan.minutes} minute{selectedPlan.minutes > 1 ? "s" : ""}
                </span>
              </div>
              <div className="plan-summary-row">
                <span>Effective Rate</span>
                <span className="plan-summary-val plan-summary-rate">
                  {selectedPlan.rateLabel}
                </span>
              </div>
            </div>
          )}

          {/* Payment methods */}
          <section className="recharge-section">
            <div className="recharge-section-title">
              <span className="section-dot" />
              Payment Method
            </div>
            <div className="pm-grid">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  className={`pm-btn ${selectedMethod === m.id ? "pm-btn--active" : ""}`}
                  onClick={() => setSelectedMethod(m.id)}
                  aria-pressed={selectedMethod === m.id}
                >
                  <span className="pm-icon">{m.icon}</span>
                  <span className="pm-label">{m.label}</span>
                </button>
              ))}
            </div>
          </section>

          {error && <div className="recharge-error">{error}</div>}
        </div>

        {/* ── Pay CTA ── */}
        <div className="recharge-cta">
          <button
            className={`recharge-pay-btn ${paying ? "recharge-pay-btn--loading" : ""}`}
            onClick={handlePay}
            disabled={paying || !selectedPlan}
          >
            {paying ? (
              <span className="pay-spinner" />
            ) : selectedMethod === "qr" ? (
              "Open QR Scanner"
            ) : (
              <>
                Pay ₹{selectedPlan?.amount}
                <span className="pay-arrow">→</span>
              </>
            )}
          </button>

          <div className="recharge-secured">
            <Shield size={11} />
            &nbsp;Secured by Razorpay · 256-bit SSL
          </div>
        </div>
      </div>

      {/* Success modal */}
      {showSuccess && paidPlan && (
        <RechargeSuccess
          plan={paidPlan}
          onClose={() => { setShowSuccess(false); onBack(); }}
        />
      )}

      {/* QR scanner sheet */}
      {showQR && (
        <QRScanner
          onScan={(data) => {
            setShowQR(false);
            // Show the scanned UPI VPA to the user
            setError("");
            alert(`UPI QR Scanned:\n${data}\n\nUse this UPI ID in your payment app to complete the payment.`);
          }}
          onClose={() => setShowQR(false)}
        />
      )}
    </div>
  );
}
