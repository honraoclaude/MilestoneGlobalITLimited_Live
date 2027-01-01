'use client'

import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { dwell, signals } from '@/components/scene/story'

gsap.registerPlugin(ScrollTrigger, SplitText)

/**
 * All page-level motion in one place. Content is readable without it: the
 * starting states are set here, so nothing is hidden if this never runs.
 */
export default function Motion() {
  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({ lerp: 0.11, anchors: true })
      lenis.on('scroll', ScrollTrigger.update)
      const tick = (t: number) => lenis.raf(t * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)

      // Hero: the opening copy hands over to four captions as the stone changes
      const hero = gsap.timeline({ scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom bottom', scrub: true } })
      hero.to('[data-hero-copy]', { autoAlpha: 0, y: -70, duration: 0.09, ease: 'none' }, 0.06)
      const beats = gsap.utils.toArray<HTMLElement>('[data-beat]')
      const times = [[0.2, 0.36], [0.42, 0.57], [0.64, 0.79], [0.88, 2]]
      beats.forEach((el, i) => {
        hero.fromTo(el, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: 'none' }, times[i][0])
        if (times[i][1] < 1) hero.to(el, { autoAlpha: 0, y: -36, duration: 0.05, ease: 'none' }, times[i][1])
      })
      hero.to({}, { duration: 0.001 }, 0.999)

      // Journey: the panels travel sideways in step with the milestones
      const track = document.querySelector<HTMLElement>('[data-track]')
      if (track) {
        gsap.to(track, {
          x: () => -(track.scrollWidth - window.innerWidth), ease: dwell,
          scrollTrigger: {
            trigger: '#journey-run', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
            onUpdate: (s) => { signals.journey = dwell(s.progress) },
          },
        })
      }

      // Section headings rise line by line
      let splits: SplitText[] = []
      let live = true
      document.fonts.ready.then(() => {
        if (!live) return
        splits = gsap.utils.toArray<HTMLElement>('[data-rise]').map((el) =>
          SplitText.create(el, {
            type: 'lines', mask: 'lines', autoSplit: true,
            onSplit: (s) => gsap.from(s.lines, {
              yPercent: 105, duration: 1, stagger: 0.09, ease: 'power4.out',
              scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            }),
          })
        )
        ScrollTrigger.refresh()
      })
      gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((el) => {
        gsap.from(el.children, {
          autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.07, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        })
      })

      const watch = new ResizeObserver(() => ScrollTrigger.refresh())
      watch.observe(document.body)
      return () => {
        live = false
        watch.disconnect()
        splits.forEach((s) => s.revert())
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    })
    return () => mm.revert()
  }, [])

  return null
}
