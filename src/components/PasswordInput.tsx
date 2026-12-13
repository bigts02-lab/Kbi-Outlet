import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoFocus?: boolean;
  autoComplete?: string;
  showLeadingIcon?: boolean;
  inputClassName?: string;
  ariaDescribedBy?: string;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  id,
  value,
  onChange,
  placeholder = 'Enter password',
  required = false,
  minLength,
  autoFocus = false,
  autoComplete,
  showLeadingIcon = false,
  inputClassName = 'min-h-[44px] w-full border border-[#D6CFC3] bg-white text-sm text-[#111113] focus:border-[#111113] focus:outline-none',
  ariaDescribedBy,
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {showLeadingIcon && (
        <Lock
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
        />
      )}
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        aria-describedby={ariaDescribedBy}
        className={`${inputClassName} ${showLeadingIcon ? 'pl-10' : 'pl-3.5'} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#57534E] transition-colors hover:text-[#111113] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111113]"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
};
