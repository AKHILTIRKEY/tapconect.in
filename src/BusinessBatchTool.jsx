import { useState } from 'react'
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'

// Creates a batch of BLANK businesses with card codes (TC-0001, TC-0002 ...).
// The card code is the business ID, so the printed QR link /q/TC-0001
// will open this business. Fill in the details later with the Edit button.
//
// Each blank business is saved in two places (same as Add Business):
//   businesses/TC-0001        (private record)
//   publicBusinesses/TC-0001  (what the profile page reads)

function BusinessBatchTool({ user, existingBusinesses, onCreated }) {
  const [open, setOpen] = useState(false)
  const [prefix, setPrefix] = useState('TC')
  const [start, setStart] = useState(1)
  const [count, setCount] = useState(10)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const cleanPrefix = prefix.trim().toUpperCase()
  const first = Number(start)
  const total = Number(count)

  const makeCode = (number) =>
    `${cleanPrefix}-${String(number).padStart(4, '0')}`

  const inputsAreValid =
    /^[A-Z]{1,6}$/.test(cleanPrefix) &&
    Number.isInteger(first) &&
    first >= 1 &&
    Number.isInteger(total) &&
    total >= 1 &&
    total <= 100

  const handleCreate = async (e) => {
    e.preventDefault()
    setMessage('')

    if (!user) {
      setMessage('Please sign in again.')
      return
    }

    if (!inputsAreValid) {
      setMessage(
        'Use 1 to 6 letters for the prefix, a start number of 1 or more, and 1 to 100 cards.'
      )
      return
    }

    const codes = Array.from({ length: total }, (_, index) =>
      makeCode(first + index)
    )

    const alreadyTaken = codes.filter((code) =>
      existingBusinesses.some((item) => item.id.toUpperCase() === code)
    )

    if (alreadyTaken.length > 0) {
      setMessage(
        `These codes already exist: ${alreadyTaken.slice(0, 5).join(', ')}${
          alreadyTaken.length > 5 ? '...' : ''
        }. Change the start number.`
      )
      return
    }

    const confirmed = window.confirm(
      `Create ${total} blank businesses (${codes[0]} to ${codes[codes.length - 1]})? This adds ${total} records to your database.`
    )

    if (!confirmed) return

    setBusy(true)

    try {
      const batch = writeBatch(db)

      codes.forEach((code) => {
        batch.set(doc(db, 'businesses', code), {
          cardCode: code,
          productType: 'all_in_one',
          businessName: code,
          category: '',
          ownerName: '',
          phone: '',
          email: '',
          instagram: '',
          whatsapp: '',
          googleReview: '',
          address: '',
          status: 'unassigned',
          createdBy: user.uid,
          createdAt: serverTimestamp()
        })

        batch.set(doc(db, 'publicBusinesses', code), {
          businessId: code,
          cardCode: code,
          productType: 'all_in_one',
          businessName: code,
          category: '',
          phone: '',
          instagram: '',
          whatsapp: '',
          googleReview: '',
          address: '',
          status: 'unassigned'
        })
      })

      await batch.commit()

      setMessage(
        `Created ${total} blank businesses: ${codes[0]} to ${codes[codes.length - 1]}`
      )
      setStart(first + total)

      if (onCreated) {
        await onCreated()
      }
    } catch (err) {
      console.error('Error creating blank businesses:', err)
      setMessage('Could not create the businesses. Check Firestore permissions.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ marginBottom: '18px' }}>
      <button
        type="button"
        className="secondary-btn"
        onClick={() => setOpen(!open)}
      >
        + Create Blank Cards
      </button>

      {open && (
        <form onSubmit={handleCreate} className="business-form">
          <h3>Create Blank Cards (print first, fill in later)</h3>

          <label>Code prefix (letters only)</label>
          <input
            type="text"
            value={prefix}
            maxLength={6}
            onChange={(e) => setPrefix(e.target.value)}
            required
          />

          <label>Start number</label>
          <input
            type="number"
            min="1"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            required
          />

          <label>How many cards (maximum 100)</label>
          <input
            type="number"
            min="1"
            max="100"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            required
          />

          {inputsAreValid && (
            <p>
              These will be created: {makeCode(first)} to{' '}
              {makeCode(first + total - 1)}
            </p>
          )}

          <button type="submit" className="primary-btn" disabled={busy}>
            {busy ? 'Creating...' : 'Create Blank Cards'}
          </button>

          {message && <p>{message}</p>}
        </form>
      )}
    </div>
  )
}

export default BusinessBatchTool