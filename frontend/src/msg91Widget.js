/**
 * MSG91 OTP Widget SDK wrapper.
 * Loads otp-provider.js once, initializes the widget with config fetched
 * from our backend, and exposes promise-based helpers so components can
 * use async/await instead of nested callbacks.
 */

import axios from "axios";
import { BACKEND_URL } from "./apiConfig";

const SCRIPT_SRC = "https://verify.msg91.com/otp-provider.js";

let _ready = false;
let _initPromise = null;

function _loadScript() {
  if (document.getElementById("msg91-sdk")) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.id = "msg91-sdk";
    s.src = SCRIPT_SRC;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load MSG91 widget script"));
    document.head.appendChild(s);
  });
}

/** Call once (LoginScreen mount). Safe to call multiple times — only runs once. */
export async function initWidget() {
  if (_ready) return;
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    const { data } = await axios.get(`${BACKEND_URL}/auth/widget-config`);
    await _loadScript();
    window.initSendOTP({
      widgetId: data.widgetId,
      tokenAuth: data.tokenAuth,
      exposeMethods: true,
      success: () => {},
      failure: () => {},
    });
    _ready = true;
  })();

  return _initPromise;
}

function _extractMsg(val) {
  if (!val) return "";
  console.error("[MSG91 Widget] raw error:", val);   // visible in browser DevTools → Console
  if (typeof val === "string") return val;
  return val.message || val.type || JSON.stringify(val);
}

/** Extract reqId from whatever shape MSG91 returns in sendOtp success callback */
function _extractReqId(data) {
  if (!data) return "";
  return (
    data.reqId ||
    data.request_id ||
    (typeof data.message === "string" ? data.message : "") ||
    ""
  );
}

/**
 * Send OTP to mobile (10-digit, country code added here).
 * Resolves with the reqId string returned by MSG91.
 */
export function sendOtp(mobile) {
  return new Promise((resolve, reject) =>
    window.sendOtp(
      `91${mobile}`,
      (data) => {
        console.log("[MSG91] sendOtp success:", data);
        resolve(_extractReqId(data));
      },
      (err) => {
        reject(new Error(_extractMsg(err) || "Failed to send OTP"));
      }
    )
  );
}

/**
 * Verify the OTP entered by the user.
 * Resolves with the full MSG91 response so the caller can extract the access token.
 */
export function verifyOtp(otp, reqId) {
  return new Promise((resolve, reject) =>
    window.verifyOtp(
      otp,
      (data) => {
        console.log("[MSG91] verifyOtp success:", data);
        resolve(data);
      },
      (err) => reject(new Error(_extractMsg(err) || "Invalid OTP. Please try again.")),
      reqId || undefined
    )
  );
}

/**
 * Retry / resend OTP on the same reqId.
 * Passes null as channel so MSG91 uses the widget's default channel.
 */
export function retryOtp(reqId) {
  return new Promise((resolve, reject) =>
    window.retryOtp(
      null,
      (data) => {
        console.log("[MSG91] retryOtp success:", data);
        resolve(data);
      },
      (err) => reject(new Error(_extractMsg(err) || "Failed to resend OTP")),
      reqId || undefined
    )
  );
}

/** Extract MSG91 access token from verifyOtp success data */
export function extractAccessToken(data) {
  if (!data) return "";
  if (typeof data === "string") return data;
  return (
    data["access-token"] ||
    data.accessToken ||
    data.token ||
    data.message ||
    ""
  );
}
