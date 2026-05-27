from pydantic import BaseModel
from typing import Optional


# ── Auth ──────────────────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str


# ── Wallet ────────────────────────────────────────────────────────────────────

class WalletResponse(BaseModel):
    balance: float


# ── Payment ───────────────────────────────────────────────────────────────────

class CreateOrderRequest(BaseModel):
    amount: int  # amount in INR


class CreateOrderResponse(BaseModel):
    order_id: str
    amount: int
    currency: str


class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    amount: int


class VerifyPaymentResponse(BaseModel):
    success: bool
    wallet_balance: float
    message: str
