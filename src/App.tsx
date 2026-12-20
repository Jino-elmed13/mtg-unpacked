import { useEffect, useState } from 'react'
import { useSettings } from './core/settings'
import { unlockAudio } from './core/sound'
import { requestTiltPermission, startTilt, tiltNeedsPermission } from './core/tilt'
import { getSet, SETS } from './sets/registry'
import { Toasts } from './ui/components/Toasts'
import { Collection } from './ui/screens/Collection'
import { Home } from './ui/screens/Home'
import { Opening } from './ui/screens/Opening'
import { Records } from './ui/screens/Records'

/** #/ , #/open/<set>/<pack> , #/box/<set>/<pack> , #/collection/<set> , #/records/<set> の簡易ハッシュルーター */
function useHashRoute(): string[] {
  const read = () => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setRoute(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

/** 効果音（iOS は最初のタップで解除）とジャイロの監視 */
function useDeviceFeatures() {
  const { tilt, sound } = useSettings()

  useEffect(() => {
    if (!sound) return
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    return () => window.removeEventListener('pointerdown', unlock)
  }, [sound])

  useEffect(() => {
    if (!tilt) return
    const stop = startTilt()
    // iOS は読み込みのたびに許可の確認が要る。許可済みならダイアログは出ない
    const ask = () => void requestTiltPermission()
    if (tiltNeedsPermission()) window.addEventListener('click', ask, { once: true })
    return () => {
      stop()
      window.removeEventListener('click', ask)
    }
  }, [tilt])
}

export function App() {
  useDeviceFeatures()
  const [screen, setCode, packId] = useHashRoute()
  const set = getSet(setCode ?? '') ?? SETS[0]

  let page
  if (screen === 'open' || screen === 'box') {
    const pack = set.packs.find((p) => p.id === packId) ?? set.packs[0]
    page = <Opening key={`${screen}-${pack.id}`} set={set} pack={pack} box={screen === 'box'} />
  } else if (screen === 'collection') page = <Collection set={set} />
  else if (screen === 'records') page = <Records set={set} />
  else page = <Home />

  return (
    <>
      {page}
      <Toasts />
    </>
  )
}
