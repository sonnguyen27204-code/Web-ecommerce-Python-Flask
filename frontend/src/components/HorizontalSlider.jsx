import { useRef, useState } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, FreeMode } from 'swiper/modules'
import ProductCard from './ProductCard'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

const HorizontalSlider = ({ products, title }) => {
  const prevRef = useRef(null)
  const nextRef = useRef(null)
  const [isBegin, setIsBegin] = useState(true)
  const [isEnd, setIsEnd] = useState(false)

  const handleSwiper = (swiper) => {
    setIsBegin(swiper.isBeginning)
    setIsEnd(swiper.isEnd)
  }

  const handleSlideChange = (swiper) => {
    setIsBegin(swiper.isBeginning)
    setIsEnd(swiper.isEnd)
  }

  return (
    <div className="horizontal-slider">
      <div className="horizontal-slider__header">
        <h2 className="horizontal-slider__title">{title}</h2>
        <div className="horizontal-slider__nav">
          <button
            ref={prevRef}
            className={`horizontal-slider__btn ${isBegin ? 'horizontal-slider__btn--disabled' : ''}`}
            disabled={isBegin}
            aria-label="Trước"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <button
            ref={nextRef}
            className={`horizontal-slider__btn ${isEnd ? 'horizontal-slider__btn--disabled' : ''}`}
            disabled={isEnd}
            aria-label="Sau"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="horizontal-slider__container">
        <Swiper
          modules={[Navigation, Pagination, FreeMode]}
          spaceBetween={20}
          slidesPerView={4}
          freeMode={{
            enabled: true,
            sticky: false,
            momentumRatio: 0.5,
          }}
          navigation={{
            prevEl: prevRef.current,
            nextEl: nextRef.current,
          }}
          pagination={{
            clickable: true,
            bulletClass: 'horizontal-slider__bullet',
            bulletActiveClass: 'horizontal-slider__bullet--active',
          }}
          onSwiper={handleSwiper}
          onSlideChange={handleSlideChange}
          breakpoints={{
            320: {
              slidesPerView: 1.5,
              spaceBetween: 12,
            },
            480: {
              slidesPerView: 2,
              spaceBetween: 16,
            },
            768: {
              slidesPerView: 2.5,
              spaceBetween: 20,
            },
            1024: {
              slidesPerView: 3,
              spaceBetween: 20,
            },
            1280: {
              slidesPerView: 4,
              spaceBetween: 24,
            },
          }}
        >
          {products.map((product) => (
            <SwiperSlide key={product.id}>
              <ProductCard product={product} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      <div className="horizontal-slider__pagination"></div>

      <style>{`
        .horizontal-slider {
          padding: 2rem 0;
        }

        .horizontal-slider__header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.5rem;
          padding: 0 0.5rem;
        }

        .horizontal-slider__title {
          font-size: 1.5rem;
          font-weight: 700;
          color: #1e293b;
          margin: 0;
        }

        .horizontal-slider__nav {
          display: flex;
          gap: 0.5rem;
        }

        .horizontal-slider__btn {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          background: white;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .horizontal-slider__btn:hover:not(:disabled) {
          background: #2563eb;
          border-color: #2563eb;
          color: white;
          transform: scale(1.05);
        }

        .horizontal-slider__btn--disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .horizontal-slider__container {
          overflow: hidden;
          padding: 0.5rem 0.5rem 2rem;
          margin: -0.5rem -0.5rem -2rem;
        }

        .horizontal-slider__container .swiper {
          overflow: visible;
        }

        .horizontal-slider__container .swiper-slide {
          height: auto;
        }

        .horizontal-slider__pagination {
          display: none;
        }

        .horizontal-slider__bullet {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #cbd5e1;
          display: inline-block;
          margin: 0 4px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .horizontal-slider__bullet--active {
          background: #2563eb;
          width: 24px;
          border-radius: 4px;
        }

        @media (max-width: 768px) {
          .horizontal-slider {
            padding: 1.5rem 0;
          }

          .horizontal-slider__title {
            font-size: 1.25rem;
          }

          .horizontal-slider__nav {
            display: none;
          }

          .horizontal-slider__container {
            padding-bottom: 2.5rem;
          }

          .horizontal-slider__pagination {
            display: flex;
            justify-content: center;
            gap: 6px;
            margin-top: 0.5rem;
          }
        }
      `}</style>
    </div>
  )
}

export default HorizontalSlider
