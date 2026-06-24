"""Gmail SMTP wrapper for sending OTP verification emails."""
import os
import random
import smtplib
from email.mime.text import MIMEText
from dotenv import load_dotenv

load_dotenv()

SMTP_HOST = os.getenv('SMTP_HOST', 'smtp.gmail.com')
SMTP_PORT = int(os.getenv('SMTP_PORT', 587))
SMTP_USER = os.getenv('SMTP_USER', '')
SMTP_PASS = os.getenv('SMTP_PASS', '')
FROM_NAME = os.getenv('SMTP_FROM_NAME', 'TechStore')


def generate_otp() -> str:
    """Generate a 6-digit numeric OTP code."""
    return f"{random.randint(0, 999999):06d}"


def _is_configured() -> bool:
    return bool(SMTP_USER and SMTP_PASS)


def send_otp_email(to_email: str, otp: str, purpose: str = 'register') -> tuple:
    """
    Send OTP email via Gmail SMTP.
    Returns (ok: bool, message: str).
    purpose: 'register' | 'login' | 'reset_password'
    """
    if not _is_configured():
        return False, 'SMTP chưa được cấu hình trong .env (SMTP_USER/SMTP_PASS)'

    subject_map = {
        'register': '[TechStore] Mã xác thực đăng ký tài khoản',
        'login': '[TechStore] Mã đăng nhập OTP',
        'reset_password': '[TechStore] Mã đặt lại mật khẩu',
    }
    purpose_label = {
        'register': 'xác thực tài khoản',
        'login': 'đăng nhập',
        'reset_password': 'đặt lại mật khẩu',
    }

    subject = subject_map.get(purpose, subject_map['register'])
    label = purpose_label.get(purpose, purpose_label['register'])

    body = (
        f"Xin chào,\n\n"
        f"Mã {label} của bạn là:\n\n"
        f"    {otp}\n\n"
        f"Mã có hiệu lực trong 10 phút. "
        f"Vui lòng không chia sẻ mã này cho bất kỳ ai.\n\n"
        f"Trân trọng,\nĐội ngũ TechStore"
    )

    msg = MIMEText(body, 'plain', 'utf-8')
    msg['Subject'] = subject
    msg['From'] = f'{FROM_NAME} <{SMTP_USER}>'
    msg['To'] = to_email

    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)
        return True, 'sent'
    except smtplib.SMTPAuthenticationError:
        return False, 'SMTP_USER/SMTP_PASS không hợp lệ (kiểm tra App Password Gmail)'
    except smtplib.SMTPException as e:
        return False, f'SMTP error: {str(e)[:120]}'
    except Exception as e:
        return False, f'Gửi email thất bại: {str(e)[:120]}'


def send_otp_to_console(to_email: str, otp: str, purpose: str = 'register') -> None:
    """Dev fallback: in OTP ra console thay vì gửi email (khi SMTP chưa cấu hình)."""
    import sys
    line = f'[DEV-MODE OTP] purpose={purpose} to={to_email} code={otp}'
    print('=' * 60)
    print(line)
    print('=' * 60)
    sys.stdout.flush()