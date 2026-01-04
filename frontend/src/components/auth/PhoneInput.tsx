import React, { useRef, useEffect } from 'react'
import { Input } from 'antd'
import { PhoneOutlined } from '@ant-design/icons'
import type { InputProps } from 'antd'

interface PhoneInputProps extends Omit<InputProps, 'onChange' | 'value'> {
  value?: string
  onChange?: (value: string) => void
  autoComplete?: string
}

export const PhoneInput: React.FC<PhoneInputProps> = ({ value = '', onChange, autoComplete, ...props }) => {
  const inputRef = useRef<any>(null)

  // Format phone number with mask: +7 (XXX) XXX-XX-XX
  const formatPhoneNumber = (input: string): string => {
    // Remove all non-digit characters
    const digitsOnly = input.replace(/\D/g, '')
    
    // If starts with 7, remove it (we'll add +7)
    const cleanDigits = digitsOnly.startsWith('7') ? digitsOnly.slice(1) : digitsOnly
    
    // Always start with +7
    if (cleanDigits.length === 0) return '+7 ('
    
    // Format based on number of digits
    if (cleanDigits.length <= 3) {
      return `+7 (${cleanDigits}`
    } else if (cleanDigits.length <= 6) {
      return `+7 (${cleanDigits.slice(0, 3)}) ${cleanDigits.slice(3)}`
    } else if (cleanDigits.length <= 8) {
      return `+7 (${cleanDigits.slice(0, 3)}) ${cleanDigits.slice(3, 6)}-${cleanDigits.slice(6)}`
    } else {
      return `+7 (${cleanDigits.slice(0, 3)}) ${cleanDigits.slice(3, 6)}-${cleanDigits.slice(6, 8)}-${cleanDigits.slice(8, 10)}`
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value
    
    // Always format, even on deletion
    const formattedValue = formatPhoneNumber(inputValue)
    onChange?.(formattedValue)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow: backspace, delete, tab, escape, enter, arrow keys
    if ([8, 9, 27, 13, 46, 35, 36, 37, 38, 39, 40].indexOf(e.keyCode) !== -1 ||
        // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
        (e.keyCode === 65 && e.ctrlKey === true) ||
        (e.keyCode === 67 && e.ctrlKey === true) ||
        (e.keyCode === 86 && e.ctrlKey === true) ||
        (e.keyCode === 88 && e.ctrlKey === true)) {
      return
    }
    
    // Ensure that it's a number and stop the keypress if it's not
    if ((e.shiftKey || (e.keyCode < 48 || e.keyCode > 57)) && (e.keyCode < 96 || e.keyCode > 105)) {
      e.preventDefault()
    }
  }

  // Initialize with +7 ( if empty
  useEffect(() => {
    if (!value && onChange) {
      onChange('+7 (')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Input
      {...props}
      ref={inputRef}
      prefix={<PhoneOutlined />}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder="+7 (XXX) XXX-XX-XX"
      maxLength={18}
      autoComplete={autoComplete}
    />
  )
}
