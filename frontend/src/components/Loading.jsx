import { useEffect, useState } from 'react'

const Loading = ({ text = 'Đang tải...' }) => {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
    }, 10000)
    return () => clearTimeout(timer)
  }, [])

  if (!isVisible) return null

  return (
    <div className="loading">
      <div className="loading__backdrop"></div>
      <div className="loading__content">
        <div className="loading__spinner">
          <div className="loading__ring"></div>
          <div className="loading__ring"></div>
          <div className="loading__ring"></div>
        </div>
        <p className="loading__text">{text}</p>
      </div>

      <style>{`
        .loading {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: loadingFadeIn 0.3s ease;
        }

        @keyframes loadingFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .loading__backdrop {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(4px);
        }

        .loading__content {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1.5rem;
        }

        .loading__spinner {
          position: relative;
          width: 60px;
          height: 60px;
        }

        .loading__ring {
          position: absolute;
          width: 100%;
          height: 100%;
          border: 4px solid transparent;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: loadingSpin 1.2s linear infinite;
        }

        .loading__ring:nth-child(1) {
          animation-delay: -0.45s;
        }

        .loading__ring:nth-child(2) {
          width: 75%;
          height: 75%;
          top: 12.5%;
          left: 12.5%;
          animation-delay: -0.3s;
          border-top-color: #8b5cf6;
        }

        .loading__ring:nth-child(3) {
          width: 50%;
          height: 50%;
          top: 25%;
          left: 25%;
          animation-delay: -0.15s;
          border-top-color: #ec4899;
        }

        @keyframes loadingSpin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        .loading__text {
          font-size: 1rem;
          font-weight: 500;
          color: #3b82f6;
          animation: loadingPulse 1.5s ease-in-out infinite;
        }

        @keyframes loadingPulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @media (max-width: 640px) {
          .loading__spinner {
            width: 50px;
            height: 50px;
          }

          .loading__text {
            font-size: 0.9rem;
          }
        }
      `}</style>
    </div>
  )
}

export default Loading
