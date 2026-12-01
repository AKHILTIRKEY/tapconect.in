import { useState } from 'react'
import QRCode from 'qrcode'
import JSZip from 'jszip'

// Your live website address (used inside the QR and NFC links)
const SITE_URL = 'https://tapconect.in'

// Used in the QR Codes section. Makes ONE zip file for a range of cards,
// for example TC-0001 to TC-0050 (the cards must already exist in Businesses):
//   png/TC-0001.png ...  (print quality QR, 1200 x 1200 pixels)
//   svg/TC-0001.svg ...  (never gets blurry, if the print shop asks for it)
//   cards.csv            (card code, QR link, NFC link)

function CardPrintTool({ existingCodes }) {
  const [open, setOpen] = useState(false)
  const [prefix, setPrefix] = useState('TC')
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(10)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const cleanPrefix = prefix.trim().toUpperCase()
  const first = Number(from)
  const last = Number(to)

  const makeCode = (number) =>
    `${cleanPrefix}-${String(number).padStart(4, '0')}`

  const inputsAreValid =
    /^[A-Z]{1,6}$/.test(cleanPrefix) &&
    Number.isInteger(first) &&
    Number.isInteger(last) &&
    first >= 1 &&
    last >= first &&
    last - first < 200

  const handleDownload = async (e) => {
    e.preventDefault()
    setMessage('')

    if (!inputsAreValid) {
      setMessage(
        'Check the prefix (letters only) and the numbers. You can download up to 200 cards at a time.'
      )
      return
    }

    const codes = []
    for (let number = first; number <= last; number++) {
      codes.push(makeCode(number))
    }

    const notCreated = codes.filter(
      (code) =>
        !existingCodes.some((item) => String(item).toUpperCase() === code)
    )

    if (notCreated.length > 0) {
      setMessage(
        `These cards are not created yet: ${notCreated.slice(0, 5).join(', ')}${
          notCreated.length > 5 ? '...' : ''
        }. Create them first with + Create Blank Cards in the Businesses section.`
      )
      return
    }

    setBusy(true)

    try {
      const zip = new JSZip()
      const pngFolder = zip.folder('png')
      const svgFolder = zip.folder('svg')
      const csvRows = ['card_code,qr_link,nfc_link']

      for (const code of codes) {
        const qrLink = `${SITE_URL}/q/${code}`
        const nfcLink = `${SITE_URL}/n/${code}`

        const pngDataUrl = await QRCode.toDataURL(qrLink, {
          width: 1200,
          margin: 4,
          errorCorrectionLevel: 'Q'
        })

        const svgText = await QRCode.toString(qrLink, {
          type: 'svg',
          margin: 4,
          errorCorrectionLevel: 'Q'
        })

        pngFolder.file(`${code}.png`, pngDataUrl.split(',')[1], {
          base64: true
        })
        svgFolder.file(`${code}.svg`, svgText)
        csvRows.push(`${code},${qrLink},${nfcLink}`)
      }

      zip.file('cards.csv', csvRows.join('\n'))

      const blob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${codes[0]}_to_${codes[codes.length - 1]}.zip`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)

      setMessage(
        `Downloaded ${codes.length} cards: ${codes[0]} to ${codes[codes.length - 1]}`
      )
    } catch (err) {
      console.error('Error making print files:', err)
      setMessage('Could not make the print files. Check the Console for the error.')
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
        Download Print Files
      </button>

      {open && (
        <form onSubmit={handleDownload} className="business-form">
          <h3>Download QR files for the print shop</h3>

          <label>Code prefix (letters only)</label>
          <input
            type="text"
            value={prefix}
            maxLength={6}
            onChange={(e) => setPrefix(e.target.value)}
            required
          />

          <label>From number</label>
          <input
            type="number"
            min="1"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            required
          />

          <label>To number</label>
          <input
            type="number"
            min="1"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
          />

          {inputsAreValid && (
            <p>
              Files for {makeCode(first)} to {makeCode(last)} ({last - first + 1}{' '}
              cards). Example link: {SITE_URL}/q/{makeCode(first)}
            </p>
          )}

          <button type="submit" className="primary-btn" disabled={busy}>
            {busy ? 'Making files...' : 'Download ZIP'}
          </button>

          {message && <p>{message}</p>}
        </form>
      )}
    </div>
  )
}

export default CardPrintTool