/** Elektrony do vrstev obalu; model atomu je ten z detailu prvku. */

import { useEffect, useState } from 'react'
import { Atom2DModel } from '../components/Atom2DModel'
import { cilovyObal, obalAtomu, prvek } from './podminky'
import { stranka } from './vb'

/** Víc se jich do vrstvy v 8. třídě nedává; strop nechává místo i na chybu. */
const NEJVIC = 18

export function Obal({ params, konec, siroka }: { params: URLSearchParams; konec: boolean; siroka: boolean }) {
  const el = prvek(params.get('prvek') ?? '')
  const cil = cilovyObal(el, params.get('naboj') ?? '0')
  const start = params.get('zacatek') === 'atom' ? [...obalAtomu(el.z), 0, 0].slice(0, 3) : [0, 0, 0]
  const [vrstvy, setVrstvy] = useState(start)
  const zmeneno = vrstvy.some((n, i) => n !== start[i])
  const splneno = vrstvy.every((n, i) => n === cil[i])

  useEffect(() => {
    if (!konec) stranka?.stav(zmeneno ? `elektrony ve vrstvách ${vrstvy.join(', ')}` : null, zmeneno && splneno)
  }, [vrstvy, zmeneno, splneno, konec])

  const zmen = (i: number, o: number) => setVrstvy((v) => v.map((n, j) => (j === i ? Math.max(0, Math.min(NEJVIC, n + o)) : n)))

  return (
    <div className={`st-obal ${siroka ? 'st-obal--siroka' : ''}`}>
      <div className="st-atom" inert><Atom2DModel element={el} shells={konec ? cil : vrstvy} /></div>
      <div className="st-vrstvy">
        {vrstvy.map((n, i) => {
          const dobre = n === cil[i]
          return (
            <div key={i} className={`st-vrstva ${konec ? (dobre ? 'st-vrstva--spravne' : 'st-vrstva--chyba') : ''}`} data-vrstva={i + 1}>
              <span>{i + 1}. vrstva</span>
              <div>
                {konec ? null : <button type="button" className="vb-tl" disabled={n === 0} aria-label={`Ubrat elektron z ${i + 1}. vrstvy`} onClick={() => zmen(i, -1)}>−</button>}
                <b aria-live="polite">{konec && !dobre ? <><s>{n}</s> {cil[i]}</> : n}</b>
                {konec ? null : <button type="button" className="vb-tl" disabled={n === NEJVIC} aria-label={`Přidat elektron do ${i + 1}. vrstvy`} onClick={() => zmen(i, 1)}>+</button>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
