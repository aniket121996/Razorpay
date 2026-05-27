import { useEffect, useRef, useState } from "react";

const QR_DIV_ID = "vedvani-qr-reader";

export default function QRScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const [scanned, setScanned] = useState(null);
  const [error, setError]   = useState("");

  useEffect(() => {
    let scanner = null;

    import("html5-qrcode")
      .then(({ Html5Qrcode }) => {
        scanner = new Html5Qrcode(QR_DIV_ID);
        scannerRef.current = scanner;

        return scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            // Stop scanning after first successful read
            scanner
              .stop()
              .then(() => scanner.clear())
              .catch(() => {});
            setScanned(decodedText);
          },
          () => { /* ignore per-frame decode failures */ }
        );
      })
      .catch((err) => {
        setError(
          err?.message?.includes("permission")
            ? "Camera permission denied. Please allow camera access."
            : "Could not start camera. Make sure html5-qrcode is installed."
        );
      });

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current.clear().catch(() => {});
      }
    };
  }, []);

  function handleConfirm() {
    if (scanned) onScan(scanned);
  }

  return (
    <div className="qr-overlay" onClick={onClose}>
      <div className="qr-modal" onClick={(e) => e.stopPropagation()}>

        <div className="qr-handle" />

        <div className="qr-header">
          <span className="qr-title">Scan UPI QR Code</span>
          <button className="qr-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <p className="qr-hint">
          Point your camera at the merchant's UPI QR code to pay securely.
        </p>

        {error ? (
          <div className="recharge-error">{error}</div>
        ) : (
          <div id={QR_DIV_ID} />
        )}

        {scanned && (
          <>
            <div className="qr-result">
              <strong>Scanned:</strong> {scanned}
            </div>
            <button
              className="recharge-pay-btn"
              style={{ marginTop: 16 }}
              onClick={handleConfirm}
            >
              Confirm & Pay
            </button>
          </>
        )}
      </div>
    </div>
  );
}
