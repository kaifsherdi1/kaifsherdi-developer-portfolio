import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Check, Copy } from 'lucide-react'
import { profile } from '../data/content'
import { useReveal } from '../hooks/useReveal'
import { useLocalTime } from '../hooks/useLocalTime'
import { vi } from '../lib/style'
import { ArrowRight, ArrowUpRight } from '../components/Icons'
import { Pill } from '../components/Pill'

const intents = ['Full-time role', 'Freelance project', 'Something else'] as const
type Intent = (typeof intents)[number]

type Values = { name: string; message: string }
type Errors = Partial<Record<keyof Values, string>>

function validate(v: Values): Errors {
  const e: Errors = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your name.'
  if (v.message.trim().length < 10) e.message = 'A few more words, please: at least 10 characters.'
  return e
}

const links: { label: string; handle: string; href: string; download?: string }[] = [
  { label: 'GitHub', handle: profile.githubHandle, href: profile.github },
  { label: 'LinkedIn', handle: profile.linkedinHandle, href: profile.linkedin },
  { label: 'WhatsApp', handle: profile.whatsappNumber, href: profile.whatsappLink },
  { label: 'Resume', handle: 'PDF', href: profile.resume.href, download: profile.resume.fileName },
]

export function Contact() {
  const intro = useReveal<HTMLDivElement>(0.25)
  const [copied, setCopied] = useState(false)
  const [intent, setIntent] = useState<Intent>('Freelance project')
  const [values, setValues] = useState<Values>({ name: '', message: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({})
  const [status, setStatus] = useState<'idle' | 'sent'>('idle')
  const formRef = useRef<HTMLFormElement>(null)
  const time = useLocalTime(profile.timeZone)

  const [user, domain] = profile.email.split('@')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
    } catch {
      // Clipboard API unavailable (e.g. insecure context): fall back to a hidden textarea.
      const ta = document.createElement('textarea')
      ta.value = profile.email
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2200)
  }

  const update = (key: keyof Values, value: string) => {
    const next = { ...values, [key]: value }
    setValues(next)
    if (touched[key]) setErrors(validate(next))
  }
  const blur = (key: keyof Values) => {
    setTouched((t) => ({ ...t, [key]: true }))
    setErrors(validate(values))
  }

  /** The WhatsApp chat with Kaif, the visitor's message already typed in: they only press send. */
  const whatsAppLink = () => {
    const text = `Hi Kaif, I’m ${values.name.trim()}.\nReaching out about: ${intent}\n\n${values.message.trim()}`
    return `${profile.whatsappLink}?text=${encodeURIComponent(text)}`
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    setTouched({ name: true, message: true })
    const firstInvalid = (Object.keys(found) as (keyof Values)[])[0]
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }
    const url = whatsAppLink()
    // A new tab on desktop (WhatsApp Web or the app); phones hand the link to the app. If the
    // tab is blocked, go there in this one.
    const tab = window.open(url, '_blank')
    if (tab) tab.opener = null
    else window.location.href = url
    setStatus('sent')
  }

  const field = (
    key: keyof Values,
    label: string,
    opts: { type?: string; textarea?: boolean; auto?: string; placeholder: string },
  ) => {
    const invalid = Boolean(touched[key] && errors[key])
    const id = `contact-${key}`
    const common = {
      id,
      name: key,
      value: values[key],
      placeholder: opts.placeholder,
      'aria-invalid': invalid,
      'aria-describedby': `${id}-error`,
      onBlur: () => blur(key),
      required: true,
    }
    return (
      <div className={`field-input${opts.textarea ? ' field-input--wide' : ''}`} data-invalid={invalid}>
        <label htmlFor={id}>{label}</label>
        <div style={{ position: 'relative' }}>
          {opts.textarea ? (
            <textarea {...common} rows={5} onChange={(e) => update(key, e.target.value)} />
          ) : (
            <input
              {...common}
              type={opts.type ?? 'text'}
              autoComplete={opts.auto}
              onChange={(e) => update(key, e.target.value)}
            />
          )}
          <span className="field-input__line" aria-hidden="true" />
        </div>
        <p className="field-input__error" id={`${id}-error`} aria-live="polite">
          {invalid ? errors[key] : ''}
        </p>
      </div>
    )
  }

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="wrap contact__intro" ref={intro}>
        <p className="contact__kicker mono fade">
          <i className="pulse-dot" aria-hidden="true" />
          <span data-scramble>07 — Contact · {profile.availability}</span>
        </p>
        <h2 id="contact-title" className="contact__title">
          <span className="rise" style={vi(1)}>
            <span>Let’s build</span>
          </span>
          <span className="rise tone" style={vi(2)}>
            <span>something great.</span>
          </span>
        </h2>
        <p className="contact__body fade" style={vi(3)}>
          Have a role or a project in mind? A full-time position or a freelance build, tell me what you’re working on
          and I’ll get back to you.
        </p>
        <div className="contact__mail fade" style={vi(4)}>
          <a className="contact__address" href={`mailto:${profile.email}`} data-cursor="Write">
            {user}
            <span className="contact__at">@</span>
            {domain}
          </a>
          <button type="button" className="pill contact__copy" onClick={copy} aria-live="polite">
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy email'}
          </button>
        </div>
        <ul className="contact__links fade" style={vi(5)}>
          {links.map((l) => (
            <li key={l.label}>
              {l.download ? (
                <a href={l.href} download={l.download}>
                  {l.label}
                  <span className="contact__link-handle">{l.handle}</span>
                  <ArrowRight className="contact__link-arrow contact__link-arrow--down" />
                  <span className="sr-only"> (downloads)</span>
                </a>
              ) : (
                <a href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                  <span className="contact__link-handle">{l.handle}</span>
                  <ArrowUpRight className="contact__link-arrow" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="wrap contact__grid">
        <aside className="contact__details" aria-label="Contact details">
          <p className="label" style={{ marginTop: 0 }}>
            Details
          </p>
          <dl>
            <div>
              <dt className="mono">Name</dt>
              <dd>{profile.name}</dd>
            </div>
            <div>
              <dt className="mono">Email</dt>
              <dd>
                <a className="link" href={`mailto:${profile.email}`}>
                  {profile.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="mono">WhatsApp</dt>
              <dd>
                <a className="link" href={profile.whatsappLink} target="_blank" rel="noopener noreferrer">
                  {profile.whatsappNumber}
                </a>
              </dd>
            </div>
            <div>
              <dt className="mono">Based in</dt>
              <dd>
                {profile.locationLong} · {time} IST
              </dd>
            </div>
            <div>
              <dt className="mono">Availability</dt>
              <dd>{profile.availabilityLong}</dd>
            </div>
          </dl>
        </aside>

        <form ref={formRef} className="form" noValidate onSubmit={submit} aria-labelledby="form-title">
          <p className="form__head mono">
            <span>Write to me</span>
            <span>Opens in WhatsApp</span>
          </p>
          <h3 id="form-title" className="form__title">
            Tell me about it.
          </h3>
          <fieldset className="form__intent">
            <legend>I’m reaching out about</legend>
            {intents.map((i) => (
              <label key={i}>
                <input type="radio" name="intent" value={i} checked={intent === i} onChange={() => setIntent(i)} />
                <span>{i}</span>
              </label>
            ))}
          </fieldset>
          <div className="form__fields">
            {field('name', 'Your name', { auto: 'name', placeholder: 'Jane Doe' })}
            {field('message', 'Message', { textarea: true, placeholder: 'What are you building, and how can I help?' })}
          </div>
          <div className="form__foot">
            <p className="form__note mono">
              Nothing is stored here. WhatsApp opens with your message typed in: press send there.
            </p>
            <div className="form__buttons">
              <Pill type="submit" solid arrow="out" cursor="Send">
                Send on WhatsApp
              </Pill>
            </div>
          </div>
          <AnimatePresence>
            {status === 'sent' && (
              <m.p
                className="form__status"
                role="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <strong>Your message is ready in WhatsApp.</strong> Press send there to deliver it. If nothing opened,{' '}
                <a className="link" href={whatsAppLink()} target="_blank" rel="noopener noreferrer">
                  open the chat here
                </a>
                .
              </m.p>
            )}
          </AnimatePresence>
        </form>
      </div>
    </section>
  )
}
