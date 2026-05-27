import { useEffect } from "react";

const STAR_POSITIONS = [
  { left: "12%", top: "18%",  dur: "2.8s", delay: "0s"    },
  { left: "80%", top: "12%",  dur: "3.2s", delay: "0.4s"  },
  { left: "25%", top: "75%",  dur: "2.5s", delay: "0.8s"  },
  { left: "70%", top: "65%",  dur: "3.5s", delay: "0.2s"  },
  { left: "50%", top: "88%",  dur: "2.2s", delay: "1.1s"  },
  { left: "90%", top: "40%",  dur: "3.0s", delay: "0.6s"  },
  { left: "8%",  top: "55%",  dur: "2.6s", delay: "1.4s"  },
];

export default function RechargeSuccess({ plan, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 5500);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div className="success-overlay" onClick={onClose}>
      <div className="success-modal" onClick={(e) => e.stopPropagation()}>

        {/* Floating star particles */}
        <div className="success-stars-bg">
          {STAR_POSITIONS.map((s, i) => (
            <div
              key={i}
              className="star-particle"
              style={{
                left: s.left,
                top: s.top,
                "--dur": s.dur,
                "--delay": s.delay,
              }}
            />
          ))}
        </div>

        {/* Animated icon */}
        <div className="success-anim">
          <div className="success-ring" />
          <div className="success-ring" style={{ animationDelay: "0.5s" }} />
          <div className="success-icon-wrap">
            <span className="success-check">✓</span>
          </div>
        </div>

        <div className="success-title">Recharge Successful!</div>
        <div className="success-plan">
          ₹{plan.amount} &nbsp;·&nbsp; {plan.label}
        </div>
        <div className="success-sub">
          {plan.minutes} minute{plan.minutes > 1 ? "s" : ""} of consultation time added to your wallet
        </div>

        <div className="success-stars-row">✨ 🙏 ✨</div>

        <button className="success-btn" onClick={onClose}>
          Continue to VedVani
        </button>
      </div>
    </div>
  );
}
