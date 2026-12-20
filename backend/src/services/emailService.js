import { Resend } from 'resend';
import { ApiError } from '../middleware/errorHandler.js';

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      'Email service is not configured. Please set RESEND_API_KEY.'
    );
  }
  return new Resend(apiKey);
};

export const sendOtpEmail = async ({ to, otp, purpose, resendClient }) => {
  const resend = resendClient || getResendClient();
  const from =
    process.env.RESEND_FROM?.trim() || 'NiNila Tailoring & Designs <onboarding@resend.dev>';

  const isReset = purpose === 'reset';
  const subject = isReset
    ? 'NiNila – Password Reset Verification Code'
    : 'NiNila – Verify Your Admin Account';
  const heading = isReset
    ? 'Password Reset Verification'
    : 'Admin Account Verification';
  const intro = isReset
    ? 'Your password reset verification code is:'
    : 'Welcome to NiNila – Tailoring & Designs. Your verification code is:';

  const text = `${
    isReset
      ? 'Your password reset verification code is:'
      : 'Your NiNila verification code is:'
  } ${otp}\n\nThis code expires in 5 minutes.\nDo not share this code with anyone.`;

  const html = `
    <div style="background-color:#FAF8F3;padding:32px 16px;font-family:Georgia,serif;color:#30262B;">
      <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E9E2E4;border-radius:12px;padding:32px;">
        <div style="text-align:center;margin-bottom:20px;">
          <div style="font-size:28px;font-weight:700;color:#741B43;">NiNila</div>
          <div style="font-size:11px;letter-spacing:2px;color:#C8A45D;font-family:Arial,sans-serif;text-transform:uppercase;margin-top:4px;">
            Tailoring &amp; Designs
          </div>
        </div>
        <h2 style="font-size:20px;margin:0 0 12px;color:#30262B;text-align:center;">${heading}</h2>
        <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#30262B;margin:0 0 20px;">
          ${intro}
        </p>
        <div style="text-align:center;margin:24px 0;">
          <span style="display:inline-block;padding:14px 28px;font-family:Arial,sans-serif;font-size:28px;font-weight:700;letter-spacing:10px;color:#741B43;background:#F5E9EE;border:1px solid #E9E2E4;border-radius:8px;">
            ${otp}
          </span>
        </div>
        <p style="font-family:Arial,sans-serif;font-size:13px;color:#82777B;margin:0 0 10px;text-align:center;">
          This OTP expires in <strong>5 minutes</strong> and can only be used once.
        </p>
        <p style="font-family:Arial,sans-serif;font-size:12px;color:#A63A4B;margin:16px 0 0;text-align:center;">
          Security Notice: Do not share this OTP with anyone.
        </p>
      </div>
    </div>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      text,
      html,
    });

    if (error) {
      console.error('[Resend Delivery Error]', {
        purpose,
        to,
        name: error.name,
        message: error.message,
      });
      throw new ApiError(
        502,
        'Unable to send verification email at this moment. Please try again later.'
      );
    }

    console.log('[Resend] Email dispatched', {
      purpose,
      to,
      id: data?.id,
    });
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    console.error('[Resend Delivery Error]', {
      purpose,
      to,
      message: err.message,
    });
    throw new ApiError(
      502,
      'Unable to send verification email at this moment. Please try again later.'
    );
  }
};
