import {useState} from 'react'
import {set, type StringInputProps} from 'sanity'
import {encryptAdminPasscode} from './adminPasscodeCrypto'

const publicKeyJson = process.env.SANITY_STUDIO_ADMIN_ACCESS_PUBLIC_KEY
const sixDigits = /^\d{6}$/

export function AdminPasscodeInput({value, onChange, readOnly, elementProps}: StringInputProps) {
  const [pin, setPin] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const canSet = Boolean(publicKeyJson && !readOnly && !busy && sixDigits.test(pin) && pin === confirmation)
  async function save() {
    if (!canSet || !publicKeyJson) return
    setBusy(true)
    setMessage('')
    try {
      const ciphertext = await encryptAdminPasscode(pin, publicKeyJson)
      onChange(set(ciphertext))
      setMessage('Encrypted passcode saved to draft. Publish Admin access to activate it.')
    } catch {
      setMessage('Unable to encrypt. Check the Studio public-key configuration. No PIN was stored.')
    } finally {
      setPin(''); setConfirmation(''); setBusy(false)
    }
  }
  const inputStyle = {display: 'block', width: '100%', padding: '10px', border: '1px solid currentColor', borderRadius: 5, background: 'transparent', color: 'inherit', font: 'inherit'}
  return <div style={{display: 'grid', gap: 12}}>
    <p style={{margin: 0}}>{value ? 'An encrypted passcode is configured. Enter a new value to replace it.' : 'No passcode has been configured.'}</p>
    {!publicKeyJson && <p role="status">The deployment public key is missing. Configure it before setting your PIN.</p>}
    <label>New six-digit passcode
      <input id={elementProps.id} type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} disabled={readOnly || busy || !publicKeyJson} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} style={inputStyle}/>
    </label>
    <label>Confirm passcode
      <input type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={confirmation} disabled={readOnly || busy || !publicKeyJson} onChange={e => setConfirmation(e.target.value.replace(/\D/g, '').slice(0, 6))} style={inputStyle}/>
    </label>
    <button type="button" disabled={!canSet} onClick={save} style={{...inputStyle, cursor: canSet ? 'pointer' : 'not-allowed', opacity: canSet ? 1 : 0.5}}> {busy ? 'Encrypting…' : 'Set encrypted passcode'} </button>
    <p role="status" style={{margin: 0}}>{message || 'The original passcode cannot be displayed or recovered from Studio. Sanity account authentication is still required.'}</p>
  </div>
}
