import { useMemo, useState } from 'react'

// Your live website address
const SITE_URL = 'https://tapconect.in'

// The "source" part is what Analytics uses to count NFC taps and QR scans
const makeLink = (id, source) =>
  `${SITE_URL}/?id=${encodeURIComponent(id)}&source=${source}`

// Shows the NFC link (and QR link) for any business, with Copy buttons,
// so you can write the NFC link on a chip with an NFC writer app.
// Also downloads a CSV with the links of all businesses.

function NfcLinkTool({ businesses }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [copied, setCopied] = useState('')

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase()

    if (!text) return businesses

    return businesses.filter((item) =>
      `${item.businessName || ''} ${item.id}`.toLowerCase().includes(text)
    )
  }, [businesses, search])

  const selected = businesses.find((item) => item.id === selectedId)
  const nfcLink = selected ? makeLink(selected.id, 'nfc') : ''
  const qrLink = selected ? makeLink(selected.id, 'qr') : ''

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(''), 2000)
    } catch (err) {
      window.prompt('Copy this link (Ctrl + C), then press Enter:', text)
    }
  }

  const downloadCsv = () => {
    const rows = ['business_name,business_id,status,nfc_link,qr_link']

    businesses.forEach((item) => {
      const name = String(item.businessName || '').replace(/"/g, '""')

      rows.push(
        `"${name}",${item.id},${item.status || ''},${makeLink(
          item.id,
          'nfc'
        )},${makeLink(item.id, 'qr')}`
      )
    })

    const blob = new Blob([rows.join('\n')], {
      type: 'text/csv;charset=utf-8'
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'tapconnect-links.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  return (
    <div style={{ marginBottom: '18px' }}>
      <button
        type="button"
        className="secondary-btn"
        onClick={() => setOpen(!open)}
      >
        Get NFC Link
      </button>

      {open && (
        <div className="business-form">
          <h3>NFC link for a business</h3>

          <label>Search by name or code</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. Meenakshi or TC-0002"
          />

          <label>Choose business</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            <option value="">Choose a business</option>

            {filtered.map((item) => (
              <option key={item.id} value={item.id}>
                {item.businessName || item.id} ({item.id})
              </option>
            ))}
          </select>

          {selected && (
            <>
              <label>NFC chip link (write this on the chip)</label>
              <input
                type="text"
                readOnly
                value={nfcLink}
                onFocus={(e) => e.target.select()}
              />

              <button
                type="button"
                className="primary-btn"
                onClick={() => copyText(nfcLink, 'nfc')}
              >
                {copied === 'nfc' ? 'Copied!' : 'Copy NFC Link'}
              </button>

              <label>QR link (for reference)</label>
              <input
                type="text"
                readOnly
                value={qrLink}
                onFocus={(e) => e.target.select()}
              />

              <button
                type="button"
                className="secondary-btn"
                onClick={() => copyText(qrLink, 'qr')}
              >
                {copied === 'qr' ? 'Copied!' : 'Copy QR Link'}
              </button>

              <p>
                Do not open the NFC link in your browser to test it. That
                would count as an NFC tap in Analytics.
              </p>
            </>
          )}

          <hr />

          <button
            type="button"
            className="secondary-btn"
            onClick={downloadCsv}
          >
            Download links of all businesses (CSV)
          </button>
        </div>
      )}
    </div>
  )
}

export default NfcLinkTool