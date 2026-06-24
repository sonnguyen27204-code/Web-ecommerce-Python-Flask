import { Link } from 'react-router-dom'
import { FaMapMarkerAlt, FaPhoneAlt, FaEnvelope, FaClock, FaFacebookF, FaInstagram, FaTwitter, FaYoutube } from 'react-icons/fa'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer" id="contact-footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand Column */}
          <div>
            <div className="footer-logo">PREDATOR<span>.</span></div>
            <p className="footer-description">
              Premium fashion & tech store. Limited releases, exclusive drops, 
              and the latest trends for the modern disruptor.
            </p>
            <div className="footer-social">
              <a href="#" className="footer-social-link" aria-label="Facebook">
                <FaFacebookF />
              </a>
              <a href="#" className="footer-social-link" aria-label="Instagram">
                <FaInstagram />
              </a>
              <a href="#" className="footer-social-link" aria-label="Twitter">
                <FaTwitter />
              </a>
              <a href="#" className="footer-social-link" aria-label="Youtube">
                <FaYoutube />
              </a>
            </div>
          </div>

          {/* Shop Column */}
          <div>
            <h4 className="footer-title">Shop</h4>
            <div className="footer-links">
              <Link to="/products" className="footer-link">All Products</Link>
              <Link to="/products?category=gaming" className="footer-link">Gaming</Link>
              <Link to="/products?category=smartphone" className="footer-link">Smartphone</Link>
              <Link to="/products?category=laptop" className="footer-link">Laptop</Link>
              <Link to="/products?category=fashion" className="footer-link">Fashion</Link>
              <Link to="/products?sale=true" className="footer-link">Sale</Link>
            </div>
          </div>

          {/* Support Column */}
          <div>
            <h4 className="footer-title">Support</h4>
            <div className="footer-links">
              <Link to="#" className="footer-link">Shipping Info</Link>
              <Link to="#" className="footer-link">Returns</Link>
              <Link to="#" className="footer-link">Size Guide</Link>
              <Link to="#" className="footer-link">FAQ</Link>
              <Link to="#" className="footer-link">Contact Us</Link>
            </div>
          </div>

          {/* Contact Column */}
          <div>
            <h4 className="footer-title">Contact</h4>
            <div className="footer-links">
              <div className="footer-contact-item">
                <FaMapMarkerAlt />
                <span>123 Nguyen Trai, District 1, HCMC</span>
              </div>
              <div className="footer-contact-item">
                <FaPhoneAlt />
                <span>1900 1234</span>
              </div>
              <div className="footer-contact-item">
                <FaEnvelope />
                <span>contact@predator.vn</span>
              </div>
              <div className="footer-contact-item">
                <FaClock />
                <span>Mon-Fri: 8AM - 8PM</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <p>© {currentYear} PREDATOR. All rights reserved.</p>
          <div className="footer-bottom-links">
            <Link to="#" className="footer-bottom-link">Terms</Link>
            <Link to="#" className="footer-bottom-link">Privacy</Link>
            <Link to="#" className="footer-bottom-link">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
