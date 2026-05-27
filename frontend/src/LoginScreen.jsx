import React, { useEffect, useState } from "react";
import { initWidget, sendOtp } from "./msg91Widget";

export default function LoginScreen({ onOTPSent }) {
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [widgetReady, setWidgetReady] = useState(false);

  useEffect(() => {
    initWidget()
      .then(() => setWidgetReady(true))
      .catch(() => setError("OTP service unavailable. Please refresh and try again."));
  }, []);

  function handleMobileChange(e) {
    const val = e.target.value.replace(/\D/g, "").slice(0, 10);
    setMobile(val);
    if (error) setError("");
  }

  async function handleSendOTP(e) {
    e.preventDefault();
    if (mobile.length !== 10) {
      setError("Please enter a valid 10-digit mobile number");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const reqId = await sendOtp(mobile);
      onOTPSent(mobile, reqId);
    } catch (err) {
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }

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
            <h1 className="authTitle">Continue your<br />spiritual journey</h1>
            <p className="authSubtitle">
              Speak to the stars. Get answers<br />from beyond the veil.
            </p>
          </div>

          <div className="authGuruSymbols">
            <span>☽</span><span>✦</span><span>ॐ</span><span>✦</span><span>☀</span>
          </div>

          <form className="authForm" onSubmit={handleSendOTP} noValidate>
            <div className="authInputGroup">
              <div className="authInputLabel">Mobile Number</div>
              <div className={`authInputWrap ${error ? "authInputError" : ""}`}>
                <span className="authInputPrefix">+91</span>
                <div className="authInputDivider" />
                <input
                  className="authInput"
                  type="tel"
                  inputMode="numeric"
                  placeholder="Enter your mobile number"
                  value={mobile}
                  onChange={handleMobileChange}
                  maxLength={10}
                  autoFocus
                  disabled={loading}
                />
              </div>
              {error && <div className="authErrorMsg">{error}</div>}
            </div>

            <button
              type="submit"
              className="authPrimaryBtn"
              disabled={loading || !widgetReady || mobile.length !== 10}
            >
              {loading ? (
                <span className="authSpinner" />
              ) : !widgetReady ? (
                <>
                  <span className="authSpinner" />
                  &nbsp;Initialising...
                </>
              ) : (
                <>
                  <span className="authBtnStar">✦</span>
                  Send OTP
                  <span className="authBtnStar">✦</span>
                </>
              )}
            </button>
          </form>

          <p className="authFootnote">
            By continuing, you agree to our<br />
            <span className="authFootnoteLink">Terms of Service</span> &amp; <span className="authFootnoteLink">Privacy Policy</span>
          </p>
        </div>

        <div className="authBottomBrand">
          <span className="authBottomSymbol">ॐ</span> Powered by ancient wisdom
        </div>
      </div>
    </div>
  );
}
