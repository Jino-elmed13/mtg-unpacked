import { useEffect, useState } from 'react'
import { renderShareImage, type ShareInput } from '../share'

/** 結果を画像にして、共有シートか保存で書き出す */
export function ShareSheet({ input, onClose }: { input: ShareInput; onClose: () => void }) {
  const [blob, setBlob] = useState<Blob | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null
    renderShareImage(input)
      .then((b) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(b)
        setBlob(b)
        setUrl(objectUrl)
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
    // 開いたときに1回だけ作る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const file = blob ? new File([blob], 'mtg-unpacked.png', { type: 'image/png' }) : null
  const canShare = !!file && !!navigator.canShare?.({ files: [file] })
  const text = `${input.title} ${input.subtitle} #MTGUnpacked`

  const share = async () => {
    if (!file) return
    try {
      await navigator.share({ files: [file], text })
    } catch {
      // キャンセルされた
    }
  }

  return (
    <div className="modal" onClick={onClose} role="dialog" aria-modal>
      <div className="modal-body share-body" onClick={(e) => e.stopPropagation()}>
        {url ? (
          <img className="share-preview" src={url} alt="開封結果の画像" />
        ) : (
          <div className="share-preview share-loading">{error || '画像を作っています…'}</div>
        )}
        <div className="modal-actions">
          {canShare && (
            <button className="btn btn-primary" onClick={share}>
              共有する
            </button>
          )}
          {url && (
            <a className={`btn ${canShare ? '' : 'btn-primary'}`} href={url} download="mtg-unpacked.png">
              画像を保存
            </a>
          )}
          <button className="btn" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  )
}
