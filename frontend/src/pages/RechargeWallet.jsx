import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getWallet, createOrder, verifyPayment, getTransactions } from '../api'

// ─── Constants ────────────────────────────────────────────────────────────────
const PLANS = [
  { amount: 30,  tag: null,          color: '#f5f5f5' },
  { amount: 99,  tag: '⭐ Popular',  color: '#fff8f0' },
  { amount: 199, tag: null,          color: '#f5f5f5' },
  { amount: 499, tag: '🔥 Best Value', color: '#fff8f0' },
]

const TEST_TABS = ['UPI', 'Cards', 'Wallets', 'Netbanking']

const TEST_DATA = {
  UPI: [
    { label: 'Collect VPA', value: 'success@razorpay', desc: 'Attempted through Razorpay UPI collect flow' },
    { label: 'Failure VPA', value: 'failure@razorpay', desc: 'Works only if Razorpay allows collect flow' },
  ],
  Cards: [
    { label: '✅ Success Card', value: '4718 6091 0820 4366', desc: 'Domestic Indian Visa test card — any CVV, any future expiry' },
    { label: '❌ Failure Card', value: '4000 0000 0000 0002', desc: 'Always declined' },
    { label: '🔁 Auth Card',   value: '4000 0025 0000 3155', desc: 'Triggers 3D Secure flow' },
  ],
  Wallets: [
    { label: 'Test Mobile',    value: '9999999999', desc: 'Use any wallet — enter this number' },
    { label: 'OTP',            value: '123456',     desc: 'Enter this OTP when prompted' },
  ],
  Netbanking: [
    { label: 'Any Bank', value: 'Select any bank', desc: 'Pick any bank from the list' },
    { label: 'User ID',  value: 'success',          desc: 'Enter this as User ID / Customer ID' },
    { label: 'Password', value: 'success',          desc: 'Enter this as Password' },
  ],
}

// ─── Toast component ──────────────────────────────────────────────────────────
function Toast({ toast }) {
  if (!toast) return null
  const bg = toast.type === 'success' ? '#1a7a3a' : toast.type === 'error' ? '#b91c1c' : '#b45309'
  return (
    <div style={{
      position: 'fixed', top: '16px', right: '16px', zIndex: 9999,
      background: bg, color: '#fff', borderRadius: '12px',
      padding: '14px 20px', maxWidth: '320px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
      display: 'flex', alignItems: 'flex-start', gap: '10px',
      animation: 'slideIn 0.3s ease',
    }}>
      <span style={{ fontSize: '20px', flexShrink: 0 }}>
        {toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : '⚠️'}
      </span>
      <div>
        <p style={{ fontWeight: '700', fontSize: '14px', marginBottom: '2px' }}>{toast.title}</p>
        <p style={{ fontSize: '13px', opacity: 0.9 }}>{toast.message}</p>
      </div>
    </div>
  )
}

// ─── Copy button ──────────────────────────────────────────────────────────────
function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button onClick={copy} style={{
      background: copied ? '#dcfce7' : '#f3f4f6', border: 'none',
      borderRadius: '6px', padding: '3px 8px', fontSize: '11px',
      cursor: 'pointer', color: copied ? '#166534' : '#374151',
      fontWeight: '600', transition: 'all 0.2s',
    }}>
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function RechargeWallet() {
  const navigate = useNavigate()
  const [balance, setBalance]           = useState(null)
  const [selectedAmount, setSelected]   = useState(99)
  const [payLoading, setPayLoading]     = useState(false)
  const [toast, setToast]               = useState(null)
  const [transactions, setTransactions] = useState([])
  const [txLoading, setTxLoading]       = useState(true)
  const [activeTab, setActiveTab]       = useState('UPI')
  const RAZORPAY_KEY                    = import.meta.env.VITE_RAZORPAY_KEY_ID

  const showToast = useCallback((type, title, message, duration = 4000) => {
    setToast({ type, title, message })
    setTimeout(() => setToast(null), duration)
  }, [])

  const fetchAll = useCallback(async () => {
    try {
      const [walletRes, txRes] = await Promise.all([getWallet(), getTransactions()])
      setBalance(walletRes.data.balance)
      setTransactions(txRes.data)
    } catch {
      setBalance(0)
    } finally {
      setTxLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const buildDisplayConfig = (testOptions) => {
    if (testOptions.method === 'upi') {
      return {
        display: {
          blocks: {
            upi_collect: {
              name: 'Pay via UPI ID',
              instruments: [
                {
                  method: 'upi',
                  flows: ['collect'],
                },
              ],
            },
          },
          hide: [
            {
              method: 'upi',
              flows: ['qr'],
            },
          ],
          sequence: ['block.upi_collect'],
          preferences: {
            show_default_blocks: false,
          },
        },
      }
    }

    return {
      display: {
        blocks: {
          test_preferred: {
            name: 'Recommended test methods',
            instruments: [
              { method: testOptions.method || 'card' },
              { method: 'netbanking' },
              { method: 'wallet' },
            ],
          },
        },
        sequence: ['block.test_preferred'],
        preferences: { show_default_blocks: true },
      },
    }
  }

  // ── Core payment handler ───────────────────────────────────────────────────
  const handlePay = useCallback(async (amount, testOptions = {}) => {
    setPayLoading(true)
    try {
      const orderRes = await createOrder(amount)
      const { order_id } = orderRes.data

      const legacyTestVpa = typeof testOptions === 'string' ? testOptions : null
      const normalizedTestOptions = legacyTestVpa
        ? { method: 'upi', vpa: legacyTestVpa }
        : testOptions
      const preferredMethod = normalizedTestOptions.method || null

      const prefill = {
        email: localStorage.getItem('email') || 'test@vedvani.local',
        contact: localStorage.getItem('contact') || '9999999999',
      }
      if (normalizedTestOptions.vpa) {
        prefill.method = 'upi'
        prefill.vpa = normalizedTestOptions.vpa
      } else if (preferredMethod) {
        prefill.method = preferredMethod
      }

      const options = {
        key: RAZORPAY_KEY,
        amount: amount * 100,
        currency: 'INR',
        name: 'VedVani',
        description: 'Wallet Recharge',
        order_id,
        prefill,
        theme: { color: '#E67E22' },
        config: buildDisplayConfig(normalizedTestOptions),
        handler: async (response) => {
          try {
            const verifyRes = await verifyPayment({
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              amount,
            })
            setBalance(verifyRes.data.wallet_balance)
            showToast('success', 'Payment Successful!', verifyRes.data.message)
            fetchAll()
          } catch {
            showToast('error', 'Verification Failed', 'Payment received but verification failed. Contact support.')
          } finally {
            setPayLoading(false)
          }
        },
        modal: { ondismiss: () => setPayLoading(false) },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (resp) => {
        showToast('error', 'Payment Failed', resp.error?.description || 'Payment was not completed.')
        setPayLoading(false)
        fetchAll()
      })
      rzp.open()
    } catch (err) {
      showToast('error', 'Order Failed', err.response?.data?.detail || 'Could not create payment order.')
      setPayLoading(false)
    }
  }, [RAZORPAY_KEY, showToast, fetchAll])

  const statusStyle = (status) => ({
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '700',
    background: status === 'success' ? '#dcfce7' : status === 'failed' ? '#fee2e2' : '#fef9c3',
    color:      status === 'success' ? '#166534' : status === 'failed' ? '#b91c1c' : '#854d0e',
  })

  return (
    <div style={s.page}>
      <style>{`
        @keyframes slideIn { from { transform: translateX(100px); opacity:0 } to { transform: translateX(0); opacity:1 } }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>

      <Toast toast={toast} />

      {/* ── Header ── */}
      <header style={s.header}>
        <button style={s.back} onClick={() => navigate('/')}>← Back</button>
        <h1 style={s.headerTitle}>Recharge Wallet</h1>
        <div />
      </header>

      <div style={s.body}>

        {/* ── Balance Card ── */}
        <div style={s.balCard}>
          <p style={s.balLabel}>Current Balance</p>
          <p style={s.balAmt}>₹{balance !== null ? balance.toFixed(2) : '—'}</p>
          <p style={s.balNote}>💡 Add money to consult with astrologers</p>
        </div>

        {/* ── TEST MODE Banner ── */}
        <div style={s.testBanner}>
          <span style={s.testBannerIcon}>🧪</span>
          <div>
            <p style={s.testBannerTitle}>TEST MODE ACTIVE</p>
            <p style={s.testBannerText}>
              Do <strong>NOT</strong> use real UPI apps or real cards. Use Razorpay test credentials only (shown below).
            </p>
          </div>
        </div>

        {/* ── Plan Selection ── */}
        <p style={s.sectionLabel}>Select Amount</p>
        <div style={s.plansGrid}>
          {PLANS.map(plan => (
            <button
              key={plan.amount}
              style={{
                ...s.planCard,
                background: selectedAmount === plan.amount ? '#fff8f0' : '#fff',
                border: `2px solid ${selectedAmount === plan.amount ? '#E67E22' : '#e8e0d8'}`,
                boxShadow: selectedAmount === plan.amount ? '0 0 0 3px rgba(230,126,34,0.15)' : 'none',
              }}
              onClick={() => setSelected(plan.amount)}
            >
              {plan.tag && <span style={s.planTag}>{plan.tag}</span>}
              <p style={{ ...s.planAmt, color: selectedAmount === plan.amount ? '#E67E22' : '#1a1a1a' }}>
                ₹{plan.amount}
              </p>
            </button>
          ))}
        </div>

        {/* ── Pay Button ── */}
        <button
          style={{ ...s.bigPayBtn, opacity: payLoading ? 0.7 : 1 }}
          onClick={() => handlePay(selectedAmount)}
          disabled={payLoading}
        >
          {payLoading
            ? <span style={s.spinner} />
            : `Pay ₹${selectedAmount} →`}
        </button>

        {/* ── Quick Test Buttons ── */}
        <div style={s.quickTestBox}>
          <p style={s.quickTestTitle}>⚡ Quick Test Buttons</p>
          <p style={s.quickTestDesc}>Try UPI collect first. If Razorpay still shows QR, use card or netbanking.</p>
          <div style={s.quickTestBtns}>
            <button
              style={{ ...s.testBtn, ...s.testBtnUpi }}
              onClick={() => handlePay(selectedAmount, { method: 'upi', vpa: 'success@razorpay' })}
              disabled={payLoading}
            >
              {payLoading ? '...' : `⚡ Try UPI Collect ₹${selectedAmount}`}
            </button>
            <button
              style={{ ...s.testBtn, ...s.testBtnSuccess }}
              onClick={() => handlePay(selectedAmount, { method: 'card' })}
              disabled={payLoading}
            >
              {payLoading ? '...' : `💳 Test Card ₹${selectedAmount}`}
            </button>
          </div>
        </div>

        {/* ── Test Credentials Guide ── */}
        <div style={s.guideBox}>
          <p style={s.guideTitle}>📋 Test Credentials Guide</p>

          {/* Tabs */}
          <div style={s.tabs}>
            {TEST_TABS.map(tab => (
              <button
                key={tab}
                style={{ ...s.tab, ...(activeTab === tab ? s.tabActive : {}) }}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div style={s.tabContent}>
            {TEST_DATA[activeTab].map(item => (
              <div key={item.label} style={s.credRow}>
                <div style={s.credLeft}>
                  <span style={s.credLabel}>{item.label}</span>
                  <span style={s.credDesc}>{item.desc}</span>
                </div>
                <div style={s.credRight}>
                  <code style={s.credValue}>{item.value}</code>
                  <CopyBtn text={item.value.replace(/\s/g, '')} />
                </div>
              </div>
            ))}

            {activeTab === 'UPI' && (
              <div style={s.upiNote}>
                ⚠️ <strong>Important:</strong> This page now requests UPI collect and hides QR in the
                Razorpay display config. If Checkout still shows QR, Razorpay is overriding collect for
                your account/platform and it cannot be forced from React.
              </div>
            )}
          </div>
        </div>

        {/* ── Transaction History ── */}
        <div style={s.txBox}>
          <p style={s.txTitle}>📜 Transaction History</p>

          {txLoading ? (
            <p style={s.txEmpty}>Loading...</p>
          ) : transactions.length === 0 ? (
            <p style={s.txEmpty}>No transactions yet. Make your first recharge above!</p>
          ) : (
            <div>
              {transactions.map(tx => (
                <div key={tx.id} style={s.txRow}>
                  <div style={s.txLeft}>
                    <span style={s.txAmount}>+ ₹{tx.amount}</span>
                    <span style={s.txDate}>{tx.created_at}</span>
                  </div>
                  <div style={s.txRight}>
                    <span style={statusStyle(tx.status)}>{tx.status.toUpperCase()}</span>
                    {tx.razorpay_payment_id !== '—' && (
                      <span style={s.txId}>{tx.razorpay_payment_id}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = {
  page: { minHeight: '100vh', background: '#f4f0ec', fontFamily: "'Segoe UI', sans-serif" },

  header: {
    background: '#fff', padding: '14px 18px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', position: 'sticky', top: 0, zIndex: 10,
  },
  back: { background: 'none', border: 'none', color: '#E67E22', fontSize: '15px', fontWeight: '600', cursor: 'pointer' },
  headerTitle: { fontSize: '17px', fontWeight: '700', color: '#1a1a1a' },

  body: { padding: '16px', maxWidth: '520px', margin: '0 auto' },

  // Balance card
  balCard: {
    background: 'linear-gradient(135deg, #E67E22 0%, #F39C12 100%)',
    borderRadius: '18px', padding: '24px 22px', textAlign: 'center',
    marginBottom: '14px', boxShadow: '0 6px 20px rgba(230,126,34,0.35)',
  },
  balLabel: { color: 'rgba(255,255,255,0.85)', fontSize: '13px', marginBottom: '6px' },
  balAmt:   { color: '#fff', fontSize: '44px', fontWeight: '800', letterSpacing: '-1px', marginBottom: '6px' },
  balNote:  { color: 'rgba(255,255,255,0.8)', fontSize: '12px' },

  // Test banner
  testBanner: {
    background: '#fffbeb', border: '1.5px solid #fbbf24', borderRadius: '12px',
    padding: '12px 14px', marginBottom: '18px', display: 'flex', gap: '10px', alignItems: 'flex-start',
  },
  testBannerIcon:  { fontSize: '22px', flexShrink: 0 },
  testBannerTitle: { fontWeight: '800', fontSize: '12px', color: '#92400e', letterSpacing: '1px', marginBottom: '2px' },
  testBannerText:  { fontSize: '12px', color: '#78350f', lineHeight: '1.5' },

  // Plan cards
  sectionLabel: { fontSize: '14px', fontWeight: '700', color: '#444', marginBottom: '10px' },
  plansGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px', marginBottom: '14px' },
  planCard: {
    padding: '14px 8px', borderRadius: '12px', cursor: 'pointer',
    textAlign: 'center', position: 'relative', transition: 'all 0.2s',
  },
  planTag: {
    position: 'absolute', top: '-9px', left: '50%', transform: 'translateX(-50%)',
    background: '#E67E22', color: '#fff', fontSize: '9px', fontWeight: '700',
    padding: '2px 8px', borderRadius: '20px', whiteSpace: 'nowrap',
  },
  planAmt: { fontSize: '18px', fontWeight: '800', margin: 0 },

  // Pay button
  bigPayBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    width: '100%', padding: '15px',
    background: 'linear-gradient(135deg, #E67E22, #F39C12)',
    color: '#fff', border: 'none', borderRadius: '14px',
    fontSize: '17px', fontWeight: '700', cursor: 'pointer',
    marginBottom: '14px', boxShadow: '0 4px 14px rgba(230,126,34,0.4)',
    gap: '8px',
  },
  spinner: {
    width: '20px', height: '20px', border: '3px solid rgba(255,255,255,0.3)',
    borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block',
    animation: 'spin 0.7s linear infinite',
  },

  // Quick test
  quickTestBox: {
    background: '#fff', borderRadius: '14px', padding: '16px',
    marginBottom: '14px', border: '1.5px solid #e8e0d8',
  },
  quickTestTitle: { fontWeight: '700', color: '#1a1a1a', fontSize: '14px', marginBottom: '4px' },
  quickTestDesc:  { fontSize: '12px', color: '#888', marginBottom: '12px' },
  quickTestBtns:  { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
  testBtn: {
    padding: '12px 10px', border: 'none', borderRadius: '10px',
    fontSize: '13px', fontWeight: '700', cursor: 'pointer',
    transition: 'all 0.2s',
  },
  testBtnSuccess: { background: '#dcfce7', color: '#166534' },
  testBtnUpi:     { background: '#e0f2fe', color: '#075985' },
  testBtnFail:    { background: '#fee2e2', color: '#991b1b' },

  // Guide box
  guideBox: {
    background: '#fff', borderRadius: '14px', padding: '16px',
    marginBottom: '14px', border: '1.5px solid #e8e0d8',
  },
  guideTitle: { fontWeight: '700', color: '#1a1a1a', fontSize: '14px', marginBottom: '12px' },
  tabs: { display: 'flex', gap: '6px', marginBottom: '14px', flexWrap: 'wrap' },
  tab: {
    padding: '6px 14px', borderRadius: '20px', border: '1.5px solid #e8e0d8',
    background: '#f9f9f9', fontSize: '13px', fontWeight: '600',
    cursor: 'pointer', color: '#666', transition: 'all 0.15s',
  },
  tabActive: { background: '#E67E22', border: '1.5px solid #E67E22', color: '#fff' },
  tabContent: {},
  credRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '10px 0', borderBottom: '1px solid #f0ece8',
  },
  credLeft:  { flex: 1 },
  credLabel: { display: 'block', fontWeight: '600', fontSize: '13px', color: '#333', marginBottom: '2px' },
  credDesc:  { display: 'block', fontSize: '11px', color: '#999' },
  credRight: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' },
  credValue: {
    background: '#f3f4f6', borderRadius: '6px', padding: '3px 8px',
    fontSize: '12px', fontFamily: 'monospace', color: '#1a1a1a', fontWeight: '700',
  },
  upiNote: {
    marginTop: '12px', background: '#fef9c3', borderRadius: '8px',
    padding: '10px 12px', fontSize: '12px', color: '#78350f', lineHeight: '1.7',
  },
  inlineCode: {
    background: '#fde68a', padding: '1px 6px', borderRadius: '4px',
    fontFamily: 'monospace', fontWeight: '700',
  },

  // Transaction history
  txBox: {
    background: '#fff', borderRadius: '14px', padding: '16px',
    border: '1.5px solid #e8e0d8', marginBottom: '20px',
  },
  txTitle: { fontWeight: '700', color: '#1a1a1a', fontSize: '14px', marginBottom: '12px' },
  txEmpty: { textAlign: 'center', color: '#aaa', fontSize: '13px', padding: '16px 0' },
  txRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: '12px 0', borderBottom: '1px solid #f0ece8',
  },
  txLeft:   { display: 'flex', flexDirection: 'column', gap: '4px' },
  txAmount: { fontSize: '16px', fontWeight: '700', color: '#166534' },
  txDate:   { fontSize: '11px', color: '#aaa' },
  txRight:  { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' },
  txId:     { fontSize: '10px', color: '#bbb', fontFamily: 'monospace' },
}
