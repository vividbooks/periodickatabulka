/** Spojení plochy s úlohou Vividboardu; dodá ho `public/stranka.js` v hlavičce. */

export type VBStranka = {
  aktivni: boolean
  /** Která plocha se má ukázat (`?stranka=…`). */
  otazka: string
  je: (id: string) => boolean
  text: (nazev: string, vychozi: string) => string
  cislo: (nazev: string, vychozi: number) => number
  /** Plocha je nakreslená, hostitel schová načítání. */
  pripraveno: () => void
  /** Co je teď na ploše a jestli to odpovídá zadání; `null` = ještě není co odevzdat. */
  stav: (hodnota: string | null, splneno: boolean) => void
  /** Po vyhodnocení se plocha zamkne a ukáže řešení. */
  poVyhodnoceni: (fn: (spravne: boolean) => void) => void
}

export const stranka = (window as unknown as { VBStranka?: VBStranka }).VBStranka
