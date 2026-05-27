import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getWallet } from '../api'

const ASTROLOGERS = [
  { name: 'Guru Ananya Ji', status: 'ONLINE', specialty: 'Kundali & Life Purpose', langs: 'Hindi, English', exp: '2 Years', price: 10, mrp: 20, avatar: '🌙' },
  { name: 'Guru Meera Ji',  status: 'ONLINE', specialty: 'Love & Relationships',   langs: 'Hindi, English', exp: '3 Years', price: 10, mrp: 30, avatar: '🌸' },
  { name: 'Guru Kavya Ji',  status: 'BUSY',   specialty: 'Career & Finance',        langs: 'Hindi, English', exp: '4 Years', price: 10, mrp: 40, avatar: '✦' },
  { name: 'Guru Nandini Ji',status: 'ONLINE', specialty: 'Family & Children',       langs: 'Hindi, English', exp: '5 Years', price: 10, mrp: 50, avatar: '◇' },
]

const PROFILES = [
  { initials: 'RS', name: 'Rohan Sharma', concern: 'Career growth and financial stability', active: true },
  { initials: 'PV', name: 'Priya Verma',  concern: 'Relationship clarity and career direction', active: false },
]

export default function Home() {
  const navigate = useNavigate()
  const [balance, setBalance] = useState(null)
  const email = localStorage.getItem('email') || ''

  useEffect(() => {
    getWallet()
      .then(res => setBalance(res.data.balance))
      .catch(() => setBalance(0))
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('email')
    navigate('/login')
  }

  const onlineCount = ASTROLOGERS.filter(a => a.status === 'ONLINE').length

  return (
    <div style={s.page}>
      <header style={s.header}>
        <div style={s.logoRow}>
          <span style={s.om}>🕉️</span>
          <span style={s.logoText}>VedVani</span>
        </div>
        <div style={s.headerRight}>
          <button style={s.walletChip} onClick={() => navigate('/recharge')}>
            🪙 ₹{balance !== null ? balance.toFixed(0) : '…'}
          </button>
          <span style={s.bell}>🔔</span>
        </div>
      </header>

      <div style={s.body}>
        <div style={s.welcome}>
          <p style={s.greet}>Namaste 🙏</p>
          <p style={s.emailText}>{email}</p>
        </div>

        <div style={s.walletCard}>
          <div>
            <p style={s.walletLabel}>Wallet Balance</p>
            <p style={s.walletAmount}>₹{balance !== null ? balance.toFixed(2) : '—'}</p>
          </div>
          <button style={s.rechargeBtn} onClick={() => navigate('/recharge')}>
            + Recharge
          </button>
        </div>

        <div style={s.section}>
          <div style={s.sectionHeader}>
            <span style={s.sectionTitle}>Recent Profiles</span>
            <span style={s.viewAll}>View all</span>
          </div>
          {PROFILES.map(p => (
            <div key={p.initials} style={{ ...s.profileCard, ...(p.active ? s.profileCardActive : {}) }}>
              <div style={{ ...s.avatar, background: p.active ? '#E67E22' : '#e8e8e8', color: p.active ? '#fff' : '#666' }}>
                {p.initials}
              </div>
              <div style={s.profileInfo}>
                <p style={s.profileName}>{p.name}</p>
                <p style={s.profileConcern}>{p.concern}</p>
              </div>
              {p.active && <span style={s.checkmark}>✓</span>}
            </div>
          ))}
        </div>

        <div style={s.section}>
          <div style={s.sectionHeader}>
            <span style={s.sectionTitle}>Our Astrologers</span>
            <span style={s.onlineBadge}>{onlineCount} Online</span>
          </div>
          {ASTROLOGERS.map(a => (
            <div key={a.name} style={s.astroCard}>
              <div style={s.astroAvatar}>{a.avatar}</div>
              <div style={s.astroInfo}>
                <div style={s.astroNameRow}>
                  <span style={s.astroName}>{a.name}</span>
                  <span style={{ ...s.statusBadge, background: a.status === 'ONLINE' ? '#e6f9ed' : '#fff3e6', color: a.status === 'ONLINE' ? '#27ae60' : '#e67e22' }}>
                    {a.status}
                  </span>
                </div>
                <p style={s.astroSpec}>{a.specialty}</p>
                <p style={s.astroMeta}>{a.langs} · Exp: {a.exp}</p>
                <p style={s.astroPrice}>
                  <strong style={{ color: '#1a1a1a' }}>₹{a.price}/min</strong>{' '}
                  <span style={s.strikePrice}>₹{a.mrp}/min</span>
                </p>
              </div>
              <div style={s.astroActions}>
                <button style={s.actionBtn}>💬<br /><small>Chat</small></button>
                <button style={s.actionBtn}>📞<br /><small>Call</small></button>
              </div>
            </div>
          ))}
        </div>

        <button style={s.logoutBtn} onClick={handleLogout}>Logout</button>
      </div>
    </div>
  )
}

const s = {
  page: { minHeight: '100vh', background: '#f7f3ee' },
  header: {
    background: '#fff', padding: '14px 18px', display: 'flex',
    alignItems: 'center', justifyContent: 'space-between',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', position: 'sticky', top: 0, zIndex: 10,
  },
  logoRow: { display: 'flex', alignItems: 'center', gap: '6px' },
  om: { fontSize: '22px' },
  logoText: { fontSize: '22px', fontWeight: '800', color: '#E67E22' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '12px' },
  walletChip: {
    background: '#fff8f0', border: '1.5px solid #f0c080', borderRadius: '20px',
    padding: '6px 14px', fontSize: '14px', fontWeight: '600', color: '#E67E22', cursor: 'pointer',
  },
  bell: { fontSize: '20px', cursor: 'pointer' },
  body: { padding: '16px 18px', maxWidth: '480px', margin: '0 auto' },
  welcome: { marginBottom: '16px' },
  greet: { fontSize: '18px', fontWeight: '700', color: '#1a1a1a' },
  emailText: { fontSize: '13px', color: '#888', marginTop: '2px' },
  walletCard: {
    background: 'linear-gradient(135deg, #E67E22 0%, #F39C12 100%)',
    borderRadius: '16px', padding: '20px 22px', display: 'flex',
    alignItems: 'center', justifyContent: 'space-between',
    marginBottom: '20px', boxShadow: '0 4px 16px rgba(230,126,34,0.3)',
  },
  walletLabel: { color: 'rgba(255,255,255,0.85)', fontSize: '13px', marginBottom: '4px' },
  walletAmount: { color: '#fff', fontSize: '32px', fontWeight: '800' },
  rechargeBtn: {
    background: 'rgba(255,255,255,0.25)', border: '1.5px solid rgba(255,255,255,0.6)',
    borderRadius: '10px', padding: '10px 18px', color: '#fff',
    fontWeight: '700', fontSize: '14px', cursor: 'pointer',
  },
  section: { marginBottom: '20px' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
  sectionTitle: { fontSize: '16px', fontWeight: '700', color: '#1a1a1a' },
  viewAll: { fontSize: '13px', color: '#E67E22', fontWeight: '600', cursor: 'pointer' },
  onlineBadge: { background: '#e6f9ed', color: '#27ae60', borderRadius: '12px', padding: '4px 10px', fontSize: '12px', fontWeight: '600' },
  profileCard: {
    background: '#fff', borderRadius: '12px', padding: '14px',
    display: 'flex', alignItems: 'center', gap: '12px',
    marginBottom: '8px', border: '1.5px solid #f0e8e0',
  },
  profileCardActive: { borderColor: '#E67E22', background: '#fffaf5' },
  avatar: {
    width: '44px', height: '44px', borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: '700', fontSize: '15px', flexShrink: 0,
  },
  profileInfo: { flex: 1 },
  profileName: { fontWeight: '700', fontSize: '15px', color: '#1a1a1a', marginBottom: '2px' },
  profileConcern: { fontSize: '13px', color: '#888' },
  checkmark: { color: '#27ae60', fontSize: '18px', fontWeight: '700' },
  astroCard: {
    background: '#fff', borderRadius: '14px', padding: '14px',
    display: 'flex', alignItems: 'flex-start', gap: '12px',
    marginBottom: '10px', border: '1px solid #f0e8e0',
  },
  astroAvatar: {
    width: '54px', height: '54px', borderRadius: '50%',
    background: '#fff8f0', border: '2px solid #f0c080',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '22px', flexShrink: 0,
  },
  astroInfo: { flex: 1 },
  astroNameRow: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' },
  astroName: { fontWeight: '700', color: '#E67E22', fontSize: '15px' },
  statusBadge: { borderRadius: '6px', padding: '2px 7px', fontSize: '11px', fontWeight: '700' },
  astroSpec: { fontSize: '13px', color: '#444', marginBottom: '2px' },
  astroMeta: { fontSize: '12px', color: '#999', marginBottom: '4px' },
  astroPrice: { fontSize: '14px' },
  strikePrice: { color: '#aaa', textDecoration: 'line-through', fontSize: '12px' },
  astroActions: { display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' },
  actionBtn: {
    background: '#fff', border: '1.5px solid #e0d0c0', borderRadius: '10px',
    padding: '6px 10px', cursor: 'pointer', fontSize: '18px',
    textAlign: 'center', color: '#E67E22', minWidth: '50px',
  },
  logoutBtn: {
    display: 'block', width: '100%', padding: '13px',
    background: '#fff', border: '1.5px solid #e0d0c0',
    borderRadius: '12px', color: '#cc4400',
    fontWeight: '600', fontSize: '15px', cursor: 'pointer', marginBottom: '20px',
  },
}
