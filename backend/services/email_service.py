import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv


def get_smtp_settings():
    # Force reload from .env in case user updated credentials while server is running
    load_dotenv(override=True)
    
    raw_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    # If user accidentally entered their email as the host, automatically correct to smtp.gmail.com
    if "@" in raw_host or "." not in raw_host:
        smtp_host = "smtp.gmail.com"
    else:
        smtp_host = raw_host
        
    try:
        smtp_port = int(os.getenv("SMTP_PORT", 587))
    except (ValueError, TypeError):
        smtp_port = 587
        
    smtp_user = os.getenv("SMTP_USER", "").strip()
    # Google App Passwords often have spaces like 'tqhv laqw iifa ucvw' -> strip all spaces
    smtp_password = os.getenv("SMTP_PASSWORD", "").strip().replace(" ", "")
    
    smtp_from = os.getenv("SMTP_FROM", "").strip()
    if not smtp_from:
        smtp_from = smtp_user or "security@cloudmapper.io"
        
    return smtp_host, smtp_port, smtp_user, smtp_password, smtp_from


def send_real_otp_email(to_email: str, otp_code: str) -> tuple[bool, str]:
    """
    Sends real OTP verification code to user's registered email address.
    Uses SMTP with STARTTLS (Gmail, Outlook, custom SMTP).
    Returns (success: bool, message: str).
    """
    to_email = to_email.strip()
    smtp_host, smtp_port, smtp_user, smtp_password, smtp_from = get_smtp_settings()

    print(f"\n=======================================================")
    print(f"[SECURITY OTP DISPATCH] Target User: {to_email}")
    print(f"[SECURITY OTP DISPATCH] Verification OTP: {otp_code}")
    print(f"[SMTP CONFIG] Host: {smtp_host}:{smtp_port} | User: {smtp_user}")
    print(f"=======================================================\n")

    if not smtp_user or not smtp_password:
        err = "SMTP_USER or SMTP_PASSWORD not configured in backend/.env"
        print(f"[SMTP INFO] {err}")
        return False, err

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"CloudMapper Verification Code: {otp_code}"
        msg["From"] = f"CloudMapper Security <{smtp_from}>"
        msg["To"] = to_email

        text_content = (
            f"CloudMapper Security Verification\n\n"
            f"Your 6-digit login verification code is: {otp_code}\n\n"
            f"This code will expire in 5 minutes.\n"
            f"If you did not initiate this login request, please secure your account immediately.\n"
        )

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
        </head>
        <body style="margin: 0; padding: 0; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #09090b; padding: 40px 20px;">
            <tr>
              <td align="center">
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #121217; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 16px; padding: 36px 32px; text-align: center; color: #ffffff;">
                  <tr>
                    <td>
                      <div style="display: inline-block; margin-bottom: 12px;">
                        <span style="font-size: 28px;">🛡️</span>
                      </div>
                      <h1 style="margin: 0 0 6px 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px; color: #ffffff;">
                        CloudMapper Security
                      </h1>
                      <p style="margin: 0 0 24px 0; font-size: 13px; color: #a1a1aa;">
                        Two-Factor Authentication Verification Code
                      </p>
                      
                      <div style="background-color: #18181b; border: 1px solid rgba(59, 130, 246, 0.4); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                        <span style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #60a5fa;">
                          {otp_code}
                        </span>
                      </div>

                      <p style="margin: 0 0 16px 0; font-size: 13px; color: #d4d4d8; line-height: 1.6;">
                        Enter this verification code in your browser to complete login and access your cloud security dashboard.
                      </p>

                      <p style="margin: 0; font-size: 11px; color: #71717a; border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 16px;">
                        This code is valid for 5 minutes. If you did not request this verification, please contact your administrator.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
        """

        msg.attach(MIMEText(text_content, "plain"))
        msg.attach(MIMEText(html_content, "html"))

        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_user, smtp_password)
            server.sendmail(smtp_from, [to_email], msg.as_string())

        print(f"[EMAIL SUCCESS] Real OTP email successfully delivered to {to_email} via {smtp_host}!")
        return True, "Email sent successfully"

    except Exception as e:
        error_details = str(e)
        print(f"[SMTP ERROR] Failed to send email via SMTP to {to_email}: {error_details}")
        print(f"[FALLBACK LOG] Developer OTP for {to_email}: {otp_code}")
        return False, error_details
