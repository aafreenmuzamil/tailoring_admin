import { useRef } from 'react';

const OtpInput = ({ value = '', onChange, disabled = false }) => {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 4 }, (_, i) => value[i] || '');

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      const next = [...digits];
      next[index] = '';
      onChange(next.join(''));
      return;
    }

    if (raw.length > 1) {
      const pasted = raw.slice(0, 4);
      onChange(pasted);
      const focusIdx = Math.min(pasted.length, 3);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = raw;
    onChange(next.join(''));
    if (index < 3) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (pasted) {
      onChange(pasted);
      const focusIdx = Math.min(pasted.length, 3);
      inputsRef.current[focusIdx]?.focus();
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '12px',
        margin: '12px 0 18px',
      }}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          aria-label={`OTP digit ${index + 1}`}
          className="input"
          style={{
            width: '54px',
            height: '56px',
            textAlign: 'center',
            fontSize: '22px',
            fontWeight: 700,
            padding: 0,
            letterSpacing: 0,
          }}
        />
      ))}
    </div>
  );
};

export default OtpInput;
