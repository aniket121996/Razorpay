import razorpay
import hmac
import hashlib
import os
from dotenv import load_dotenv

load_dotenv()

KEY_ID = os.getenv("RAZORPAY_KEY_ID", "")
KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")

client = razorpay.Client(auth=(KEY_ID, KEY_SECRET))


def create_order(amount_inr: int) -> dict:
    """
    Create a Razorpay order.
    amount_inr is in rupees; Razorpay needs paise (×100).
    """
    order = client.order.create({
        "amount": amount_inr * 100,
        "currency": "INR",
        "payment_capture": 1,
    })
    return order


def verify_signature(order_id: str, payment_id: str, signature: str) -> bool:
    """
    Verify Razorpay payment signature using HMAC-SHA256.
    Formula: HMAC_SHA256(order_id + "|" + payment_id, key_secret)
    """
    msg = f"{order_id}|{payment_id}"
    expected = hmac.new(
        KEY_SECRET.encode("utf-8"),
        msg.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)
