import { useEffect, useRef, useState } from 'react'

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** True once the element has been at least `amount` visible; stays true. */
export function useSeen<T extends HTMLElement>(amount = 0.35) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      es => es.some(e => e.isIntersecting) && (setSeen(true), io.disconnect()),
      { threshold: amount },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, amount])
  return [ref, seen] as const
}

/** Counts from 0 to `to` once `go` is true. Shows the final number at once under reduced motion. */
export function CountUp({ to, go, decimals = 0 }: { to: number; go: boolean; decimals?: number }) {
  const [v, setV] = useState(reducedMotion() ? to : 0)
  useEffect(() => {
    if (!go || reducedMotion()) { setV(to); return }
    const t0 = performance.now(), dur = 1300
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur)
      setV(to * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [go, to])
  return <>{v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</>
}

export function Cover({ id, alt = '', size = 300, className = '' }: { id: string | null; alt?: string; size?: number; className?: string }) {
  if (!id) return <div className={`cover cover-empty ${className}`} aria-hidden />
  return <img className={`cover ${className}`} src={`/art/${id}.webp`} alt={alt} width={size} height={size} loading="lazy" decoding="async" />
}

export const flag = (code: string | null) =>
  code ? String.fromCodePoint(...[...code.toUpperCase()].map(c => 0x1f1a5 + c.charCodeAt(0))) : ''
