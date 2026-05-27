from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from datetime import datetime
import os
from dotenv import load_dotenv

from database import engine, Base, get_db
import models
import schemas
from auth import hash_password, verify_password, create_access_token, decode_token
import razorpay_service

load_dotenv()

# ── App setup ─────────────────────────────────────────────────────────────────

Base.metadata.create_all(bind=engine)

app = FastAPI(title="VedVani API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()


# ── Auth dependency ───────────────────────────────────────────────────────────

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> models.User:
    token = credentials.credentials
    email = decode_token(token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user


# ── Auth routes ───────────────────────────────────────────────────────────────

@app.post("/auth/signup", response_model=schemas.TokenResponse)
def signup(request: schemas.SignupRequest, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == request.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = models.User(
        email=request.email,
        password_hash=hash_password(request.password),
    )
    db.add(user)
    db.flush()  # get user.id without committing

    wallet = models.Wallet(user_id=user.id, balance=0.0)
    db.add(wallet)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}


@app.post("/auth/login", response_model=schemas.TokenResponse)
def login(request: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == request.email).first()
    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}


# ── Wallet routes ─────────────────────────────────────────────────────────────

@app.get("/wallet", response_model=schemas.WalletResponse)
def get_wallet(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    wallet = (
        db.query(models.Wallet)
        .filter(models.Wallet.user_id == current_user.id)
        .first()
    )
    if not wallet:
        wallet = models.Wallet(user_id=current_user.id, balance=0.0)
        db.add(wallet)
        db.commit()
        db.refresh(wallet)
    return {"balance": wallet.balance}


# ── Payment routes ────────────────────────────────────────────────────────────

@app.post("/payment/create-order", response_model=schemas.CreateOrderResponse)
def create_order(
    request: schemas.CreateOrderRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        order = razorpay_service.create_order(request.amount)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not create Razorpay order: {str(e)}",
        )

    payment = models.Payment(
        user_id=current_user.id,
        razorpay_order_id=order["id"],
        amount=request.amount,
        status="pending",
    )
    db.add(payment)
    db.commit()

    return {
        "order_id": order["id"],
        "amount": request.amount,
        "currency": "INR",
    }


@app.post("/payment/verify", response_model=schemas.VerifyPaymentResponse)
def verify_payment(
    request: schemas.VerifyPaymentRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # 1. Verify signature
    is_valid = razorpay_service.verify_signature(
        request.razorpay_order_id,
        request.razorpay_payment_id,
        request.razorpay_signature,
    )
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment signature verification failed",
        )

    # 2. Update payment record
    payment = (
        db.query(models.Payment)
        .filter(
            models.Payment.razorpay_order_id == request.razorpay_order_id,
            models.Payment.user_id == current_user.id,
        )
        .first()
    )
    if payment:
        payment.razorpay_payment_id = request.razorpay_payment_id
        payment.status = "success"

    # 3. Credit wallet
    wallet = (
        db.query(models.Wallet)
        .filter(models.Wallet.user_id == current_user.id)
        .first()
    )
    if not wallet:
        wallet = models.Wallet(user_id=current_user.id, balance=0.0)
        db.add(wallet)

    wallet.balance += request.amount
    wallet.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(wallet)

    return {
        "success": True,
        "wallet_balance": wallet.balance,
        "message": f"₹{request.amount} added to your wallet!",
    }


# ── Transaction history ───────────────────────────────────────────────────────

@app.get("/transactions")
def get_transactions(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payments = (
        db.query(models.Payment)
        .filter(models.Payment.user_id == current_user.id)
        .order_by(models.Payment.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": p.id,
            "amount": p.amount,
            "status": p.status,
            "razorpay_payment_id": p.razorpay_payment_id or "—",
            "razorpay_order_id": p.razorpay_order_id,
            "created_at": p.created_at.strftime("%d %b %Y, %I:%M %p") if p.created_at else "—",
        }
        for p in payments
    ]


# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "VedVani API is running 🕉️"}
