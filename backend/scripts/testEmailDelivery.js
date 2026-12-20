import assert from 'assert';
import { sendOtpEmail } from '../src/services/emailService.js';

const runTests = async () => {
  // 1. Missing RESEND_API_KEY throws 503
  const origKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  let missingKeyErr = null;
  try {
    await sendOtpEmail({ to: 'admin@example.com', otp: '1234', purpose: 'reset' });
  } catch (err) {
    missingKeyErr = err;
  }
  assert(missingKeyErr && missingKeyErr.statusCode === 503, 'Expected 503 when RESEND_API_KEY is missing');
  console.log('PASS: Missing RESEND_API_KEY rejected with 503');

  // 2. Successful Resend send
  process.env.RESEND_FROM = 'NiNila <onboarding@resend.dev>';
  let sentPayload = null;
  const mockResend = {
    emails: {
      send: async (payload) => {
        sentPayload = payload;
        return { data: { id: 're_msg_123' }, error: null };
      },
    },
  };

  await sendOtpEmail({
    to: 'admin.user@gmail.com',
    otp: '4829',
    purpose: 'reset',
    resendClient: mockResend,
  });
  assert.strictEqual(sentPayload.to, 'admin.user@gmail.com');
  assert.strictEqual(sentPayload.from, 'NiNila <onboarding@resend.dev>');
  assert(sentPayload.text.includes('4829'));
  console.log('PASS: Resend API dispatched OTP to recipient');

  // 3. Resend API error throws 502
  const failingResend = {
    emails: {
      send: async () => ({
        data: null,
        error: { name: 'validation_error', message: 'Invalid from domain' },
      }),
    },
  };

  let apiErr = null;
  try {
    await sendOtpEmail({
      to: 'admin.user@gmail.com',
      otp: '4829',
      purpose: 'reset',
      resendClient: failingResend,
    });
  } catch (err) {
    apiErr = err;
  }
  assert(apiErr && apiErr.statusCode === 502, 'Expected 502 on Resend API error');
  console.log('PASS: Resend API error handled with 502');

  process.env.RESEND_API_KEY = origKey;
};

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
