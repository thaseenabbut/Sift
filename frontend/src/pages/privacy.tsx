import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { INTRO, LAST_UPDATED, SECTIONS } from './privacy-content'
import type { Block, DraftBlock, IconName } from './privacy-content'
import '../styles/privacy.css'

const SHOW_DRAFT_NOTES = import.meta.env.DEV

/* ------------------------------------------------------------------ */
/* Icons (one per table-of-contents entry)                             */
/* ------------------------------------------------------------------ */

// Shapes only. The size, stroke, and colour come from .privacy-icon in the CSS.
const ICONS: Record<IconName, ReactNode> = {
  database: (
    <>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </>
  ),
  text: <path d="M17 10H3M21 6H3M21 14H3M17 18H3" />,
  sliders: <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />,
  layers: (
    <>
      <path d="m12 2 10 5-10 5L2 7z" />
      <path d="m2 17 10 5 10-5M2 12l10 5 10-5" />
    </>
  ),
  storage: (
    <>
      <path d="M22 12H2" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
      <path d="M6 16h.01M10 16h.01" />
    </>
  ),
  box: (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="m3.27 6.96 8.73 5.05 8.73-5.05M12 22.08V12" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  user: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <path d="m17 11 2 2 4-4" />
    </>
  ),
  external: (
    <>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <path d="M15 3h6v6M10 14 21 3" />
    </>
  ),
  refresh: (
    <>
      <path d="M23 4v6h-6M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </>
  ),
  mail: (
    <>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <path d="m22 6-10 7L2 6" />
    </>
  ),
}

function Icon({ name }: { name: IconName }) {
  return (
    <svg className="privacy-icon" viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Rendering the policy text                                           */
/* ------------------------------------------------------------------ */

function DraftNote({ block }: { block: DraftBlock }) {
  return (
    <aside className="privacy-draft">
      <span className="privacy-draft-tag">Draft note (development only)</span>
      <p>
        <strong>{block.label ?? 'Confirm before publication:'}</strong> {block.content}
      </p>
      {block.items && (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {block.after && <p>{block.after}</p>}
    </aside>
  )
}

function renderBlock(block: Block, index: number) {
  switch (block.type) {
    case 'p':
      return <p key={index}>{block.content}</p>
    case 'h3':
      return <h3 key={index}>{block.content}</h3>
    case 'ul':
      return (
        <ul key={index}>
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )
    case 'draft':
      return SHOW_DRAFT_NOTES ? <DraftNote key={index} block={block} /> : null
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function Privacy() {
  const [activeId, setActiveId] = useState(SECTIONS[0].id)
  const [tocOpen, setTocOpen] = useState(false) // the dropdown list on small screens
  const tocRef = useRef<HTMLElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const articleRef = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = 'Privacy Policy - Sift Search'
  }, [])

  // Scroll progress (the filled rail) and which section is current.
  useEffect(() => {
    let queued = false

    const update = () => {
      queued = false
      const article = articleRef.current
      const toc = tocRef.current
      if (!article || !toc) return

      // 0 at the top of the article, 1 once its bottom reaches the screen bottom.
      const viewportHeight = window.innerHeight
      const rect = article.getBoundingClientRect()
      const scrollable = rect.height - viewportHeight
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 1
      // The CSS reads this variable for both the side rail and the mobile progress line.
      toc.style.setProperty('--progress', String(progress))

      // The current section is the last one whose top has passed the upper part of the screen.
      let index = 0
      SECTIONS.forEach((section, i) => {
        const el = document.getElementById(section.id)
        if (el && el.getBoundingClientRect().top <= 140) index = i
      })
      const atBottom = viewportHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      if (atBottom) index = SECTIONS.length - 1
      setActiveId(SECTIONS[index].id)
    }

    // Batch scroll events into one update per frame.
    const queue = () => {
      if (queued) return
      queued = true
      requestAnimationFrame(update)
    }

    queue()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])

  // Keep the current entry visible inside the contents list.
  useEffect(() => {
    const toc = tocRef.current
    const wrap = wrapRef.current
    const link = toc?.querySelector<HTMLElement>('a[aria-current="location"]')
    if (!toc || !wrap || !link) return

    // The scrolling box is the sidebar on large screens and the dropdown on small ones.
    const box = window.matchMedia('(max-width: 900px)').matches ? wrap : toc
    const l = link.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    if (l.top < b.top) box.scrollTop -= b.top - l.top
    else if (l.bottom > b.bottom) box.scrollTop += l.bottom - b.bottom
  }, [activeId, tocOpen])

  // Close the dropdown with Escape or by tapping outside it.
  useEffect(() => {
    if (!tocOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTocOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (tocRef.current && !tocRef.current.contains(event.target as Node)) setTocOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [tocOpen])

  const handleTocClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault()
    setTocOpen(false)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById(id)
      ?.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const activeIndex = Math.max(0, SECTIONS.findIndex((section) => section.id === activeId))
  const activeSection = SECTIONS[activeIndex]

  return (
    <div className="sift privacy-page">
      <div className="privacy-topwrap">
        <div className="privacy-top">
          <Link to="/" className="privacy-logo" aria-label="Sift home">
            Sift
          </Link>
          <Link to="/" className="privacy-back">
            Back to search
          </Link>
        </div>
      </div>

      <header className="privacy-hero">
        <div className="privacy-hero-inner">
          <p className="privacy-eyebrow">Legal</p>
          <h1>Privacy Policy</h1>
          <p className="privacy-meta">Last updated: {LAST_UPDATED}</p>
          <p className="privacy-lead">{INTRO[0]}</p>
          <p className="privacy-intro">{INTRO[1]}</p>
        </div>
      </header>

      <div className="privacy-layout">
        <nav className="privacy-toc" ref={tocRef} aria-label="On this page" data-open={tocOpen}>
          {/* Small screens: one bar showing the current section. Tap it to open the full list. */}
          <button
            type="button"
            className="privacy-toc-toggle"
            aria-expanded={tocOpen}
            aria-controls="privacy-toc-list"
            onClick={() => setTocOpen((open) => !open)}
          >
            <span className="privacy-toc-current">
              <Icon name={activeSection.icon} />
              <span className="privacy-toc-current-text">{activeSection.title}</span>
            </span>
            <span className="privacy-toc-count">
              {activeIndex + 1}/{SECTIONS.length}
            </span>
            <svg className="privacy-icon privacy-chevron" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <span className="privacy-progress" aria-hidden="true" />

          <p className="privacy-toc-label">On this page</p>
          <div className="privacy-toc-wrap" id="privacy-toc-list" ref={wrapRef}>
            <span className="privacy-rail" aria-hidden="true">
              <span className="privacy-fill" />
            </span>
            <ol>
              {SECTIONS.map((section) => {
                const isActive = section.id === activeId
                return (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className={isActive ? 'active' : undefined}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(event) => handleTocClick(event, section.id)}
                    >
                      <Icon name={section.icon} />
                      <span>{section.title}</span>
                    </a>
                  </li>
                )
              })}
            </ol>
          </div>
        </nav>

        <main className="privacy-article" ref={articleRef}>
          {SECTIONS.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              className="privacy-sec"
              aria-labelledby={`${section.id}-title`}
            >
              <span className="privacy-num">{String(i + 1).padStart(2, '0')}</span>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.blocks.map(renderBlock)}
            </section>
          ))}
        </main>
      </div>
    </div>
  )
}

export default Privacy