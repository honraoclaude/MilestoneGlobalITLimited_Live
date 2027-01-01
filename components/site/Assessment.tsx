'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { buildReport, questions, reportMessage, type Answers } from '@/lib/assessment'
import { startEnquiry } from '@/lib/enquiry'
import { signals } from '@/components/scene/story'

const slide = {
  initial: { opacity: 0, x: 28 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -28 },
  transition: { duration: 0.28, ease: 'easeOut' as const },
}

function Report({ answers, restart }: { answers: Answers; restart: () => void }) {
  const r = buildReport(answers)
  const groups = [
    ['Potential automation opportunities', r.automation],
    ['Suggested AI applications', r.applications],
    ['Areas to investigate', r.investigate],
    ['Recommended next steps', r.next],
  ] as const
  return (
    <>
      <h3 id="assessment-focus" tabIndex={-1} className="font-display text-3xl font-medium tracking-[-0.02em] outline-none lg:text-4xl">Your AI opportunity report</h3>
      <p className="mt-3 text-soft/75">Prepared for: {r.business}</p>
      <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {groups.map(([title, items]) => (
          <div key={title} className="border-t border-gold/60 pt-4">
            <h4 className="font-display text-lg">{title}</h4>
            <ul className="mt-3 space-y-2.5 leading-relaxed text-soft/80">
              {items.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-8 border-l-2 border-electric pl-4 text-[0.95rem] leading-relaxed text-soft/80">
        This report offers indicative suggestions based on five answers. It does not guarantee savings or business outcomes.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a
          href="#contact"
          className="btn-gold"
          onClick={() => startEnquiry({ help: 'My AI opportunity report', industry: r.business, message: reportMessage(answers) })}
        >
          Let’s Build Your AI Roadmap
        </a>
        <button type="button" onClick={restart} className="btn-line"><RotateCcw size={16} aria-hidden="true" /> Start again</button>
      </div>
    </>
  )
}

export default function Assessment() {
  const [answers, setAnswers] = useState<(number | undefined)[]>([])
  const [step, setStep] = useState(0)
  const moved = useRef(false)
  const done = step === questions.length

  useEffect(() => {
    signals.quiz = step / questions.length
    signals.quizDone = done ? 1 : 0
  }, [step, done])

  function go(to: number) {
    moved.current = true
    setStep(to)
  }

  // After each step, move focus to the new question so keyboard and screen reader users follow along.
  function focusStep() {
    if (!moved.current) return
    const el = document.getElementById('assessment-focus')
    el?.focus({ preventScroll: true })
    if (el && el.getBoundingClientRect().top < 90) el.scrollIntoView({ block: 'center' })
  }

  const q = questions[step]

  return (
    <section id="assessment" aria-labelledby="assessment-title" className="relative py-[16vh]">
      <div className="wrap">
        <h2 id="assessment-title" data-rise className="h-section max-w-[12ch]">Discover Your AI Opportunity.</h2>
        <p className="mt-6 max-w-[32rem] text-lg leading-relaxed text-soft/80">
          Answer five questions and get an illustrative report on where AI could help.
        </p>

        <div className="mt-12 min-h-[36rem] max-w-[44rem] rounded border border-white/10 bg-charcoal/85 p-5 sm:p-9">
          <AnimatePresence mode="wait" initial={false}>
            {done ? (
              <motion.div key="report" {...slide} onAnimationStart={focusStep}>
                <Report answers={answers as Answers} restart={() => { setAnswers([]); go(0) }} />
              </motion.div>
            ) : (
              <motion.div key={step} {...slide} onAnimationStart={focusStep}>
                <div className="flex min-h-[2.75rem] items-center justify-between gap-4">
                  <p className="text-mute">Question {step + 1} of {questions.length}</p>
                  {step > 0 && (
                    <button type="button" onClick={() => go(step - 1)} className="flex min-h-[2.75rem] items-center gap-2 text-soft/80 hover:text-soft">
                      <ArrowLeft size={16} aria-hidden="true" /> Previous question
                    </button>
                  )}
                </div>
                <div className="mt-2 h-0.5 bg-white/10" aria-hidden="true">
                  <div className="h-full origin-left bg-gold transition-transform duration-500" style={{ transform: `scaleX(${step / questions.length})` }} />
                </div>
                <h3 id="assessment-focus" tabIndex={-1} className="mt-7 max-w-[24ch] text-balance font-display text-2xl font-medium leading-tight tracking-[-0.02em] outline-none lg:text-3xl">{q.ask}</h3>
                <ul className="mt-6 grid gap-2.5">
                  {q.options.map((o, i) => (
                    <li key={o}>
                      <button
                        type="button"
                        aria-pressed={answers[step] === i}
                        onClick={() => { setAnswers((a) => { const n = [...a]; n[step] = i; return n }); go(step + 1) }}
                        className="min-h-[3rem] w-full rounded-sm border border-white/15 px-4 py-2.5 text-left transition-colors hover:border-gold hover:bg-gold/10 aria-pressed:border-gold aria-pressed:bg-gold/15"
                      >
                        {o}
                      </button>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
