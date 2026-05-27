import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { ArrowLeft } from "lucide-react";
import { verifyOtp, retryOtp, extractAccessToken } from "./msg91Widget";
import { BACKEND_URL } from "./apiConfig";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 30;

export default function OtpScreen({ mobile, reqId, onBack, onSuccess }) {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendTimer, setResendTimer] = useState(RESEND_COOLDOWN);
  const [resendLoading, setResendLoading] = useState(false);
  const inputRefs = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    inputRefs.current[0]?.focus();
    startResendTimer();
    return () => clearInterval(timerRef.current);
  }, []);

  function startResendTimer() {
    clearInterval(timerRef.current);
    setResendTimer(RESEND_COOLDOWN);
    timerRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  }

  function handleDigitChange(index, value) {
    const char = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = char;
    setDigits(next);
    if (error) setError("");
    if (char && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  }

  function handleKeyDown(index, e) {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits]; next[index] = ""; setDigits(next);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
        const next = [...digits]; next[index - 1] = ""; setDigits(next);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  }

  async function handleVerify(e) {
    e.preventDefault();
    const otp = digits.join("");
    if (otp.length !== OTP_LENGTH) {
      setError("Please enter the complete 6-digit OTP");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Step 1: verify OTP client-side via MSG91 widget SDK → returns access token
      const verifyData = await verifyOtp(otp, reqId);
      const accessToken = extractAccessToken(verifyData);

      // Step 2: backend validates the MSG91 access token and issues our JWT
      const res = await axios.post(`${BACKEND_URL}/auth/session`, {
        mobile,
        access_token: accessToken,
      });
      onSuccess(res.data.token, mobile);
    } catch (err) {
      setError(err.message || "Verification failed. Please try again.");
      setDigits(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (resendTimer > 0 || resendLoading) return;
    setResendLoading(true);
    setError("");
    setDigits(Array(OTP_LENGTH).fill(""));

    try {
      await retryOtp(reqId);
      startResendTimer();
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || "Failed to resend OTP.");
    } finally {
      setResendLoading(false);
    }
  }

  const maskedMobile = `+91 ${mobile.slice(0, 2)}••• •••${mobile.slice(-3)}`;
  const otpFilled = digits.every((d) => d !== "");

  return (
    <div className="page">
      <div className="phone authPhone">
        <div className="authTopGlow" />

        <div className="authContent">
          <div className="authBrand">
            <span className="authBrandOm">ॐ</span>
            <span className="authBrandName">VedVani</span>
          </div>

          <div className="authDivider">
            <span className="authDividerStar">✦</span>
            <div className="authDividerLine" />
            <span className="authDividerStar">✦</span>
          </div>

          <div className="authHeading">
            <h1 className="authTitle">OTP Verification</h1>
            <p className="authSubtitle">
              We've sent a 6-digit OTP to<br />
              <span className="authMobileHighlight">{maskedMobile}</span>
            </p>
          </div>

          <form className="authForm" onSubmit={handleVerify} noValidate>
            <div className="otpBoxRow" onPaste={handlePaste}>
              {digits.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (inputRefs.current[i] = el)}
                  className={`otpBox ${digit ? "otpBoxFilled" : ""} ${error ? "otpBoxError" : ""}`}
                  type="tel"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  disabled={loading}
                  autoComplete="one-time-code"
                />
              ))}
            </div>

            {error && <div className="authErrorMsg otpError">{error}</div>}

            <button
              type="submit"
              className="authPrimaryBtn"
              disabled={loading || !otpFilled}
            >
              {loading ? (
                <span className="authSpinner" />
              ) : (
                <>
                  <span className="authBtnStar">✦</span>
                  Verify OTP
                  <span className="authBtnStar">✦</span>
                </>
              )}
            </button>
          </form>

          <div className="otpResendRow">
            {resendTimer > 0 ? (
              <span className="otpResendTimer">Resend OTP in <strong>{resendTimer}s</strong></span>
            ) : (
              <button
                className="otpResendBtn"
                onClick={handleResend}
                disabled={resendLoading}
              >
                {resendLoading ? "Sending..." : "Resend OTP"}
              </button>
            )}
          </div>

          <button className="authBackBtn" onClick={onBack} type="button">
            <ArrowLeft size={15} />
            Change mobile number
          </button>
        </div>

        <div className="authBottomBrand">
          <span className="authBottomSymbol">ॐ</span> Powered by ancient wisdom
        </div>
      </div>
    </div>
  );
}
