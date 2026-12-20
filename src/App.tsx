import { useEffect, useState } from 'react'
import { getSet, SETS } from './sets/registry'
import { Collection } from './ui/screens/Collection'
import { Home } from './ui/screens/Home'
import { Opening } from './ui/screens/Opening'

/** #/ , #/open/<set>/<pack> , #/collection/<set> の簡易ハッシュルーター */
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

export function App() {
  const [screen, setCode, packId] = useHashRoute()
  const set = getSet(setCode ?? '') ?? SETS[0]

  if (screen === 'open') {
    const pack = set.packs.find((p) => p.id === packId) ?? set.packs[0]
    return <Opening key={pack.id} set={set} pack={pack} />
  }
  if (screen === 'collection') return <Collection set={set} />
  return <Home />
}
