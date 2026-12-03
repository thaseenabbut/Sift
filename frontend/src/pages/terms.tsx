import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { INTRO, LAST_UPDATED, SECTIONS } from './terms-content'
import type { Block, IconName } from './terms-content'
import '../styles/terms.css'

/* ------------------------------------------------------------------ */
/* Icons (one per table-of-contents entry)                             */
/* ------------------------------------------------------------------ */

// Shapes only. The size, stroke, and colour come from .terms-icon in the CSS.
const ICONS: Record<IconName, ReactNode> = {
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </>
  ),
  check: (
    <>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m22 4-10 10.01-3-3" />
    </>
  ),
  user: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <path d="m17 11 2 2 4-4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </>
  ),
  checklist: (
    <>
      <path d="m9 11 3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </>
  ),
  ban: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m4.93 4.93 14.14 14.14" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </>
  ),
  text: <path d="M17 10H3M21 6H3M21 14H3M17 18H3" />,
  book: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  external: (
    <>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <path d="M15 3h6v6M10 14 21 3" />
    </>
  ),
  activity: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  alert: (
    <>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  briefcase: (
    <>
      <path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </>
  ),
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  power: (
    <>
      <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
      <path d="M12 2v10" />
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
    <svg className="terms-icon" viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Rendering the policy text                                           */
/* ------------------------------------------------------------------ */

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
      return null
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function Terms() {
  const [activeId, setActiveId] = useState(SECTIONS[0].id)
  const [tocOpen, setTocOpen] = useState(false)
  const tocRef = useRef<HTMLElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const articleRef = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = 'Terms of Service - Sift Search'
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
      toc.style.setProperty('--progress', String(progress))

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

  // Keep the current entry visible inside the contents list as you scroll.
  useEffect(() => {
    const toc = tocRef.current
    const wrap = wrapRef.current
    const link = toc?.querySelector<HTMLElement>('a[aria-current="location"]')
    if (!toc || !wrap || !link) return

    // scrolling box is the sidebar on large screens and the dropdown on small ones.
    const box = window.matchMedia('(max-width: 900px)').matches ? wrap : toc
    const l = link.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    if (l.top < b.top) box.scrollTop -= b.top - l.top
    else if (l.bottom > b.bottom) box.scrollTop += l.bottom - b.bottom
  }, [activeId, tocOpen])

  // closing the dorpdown when you click outside it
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
    <div className="sift terms-page">
      <div className="terms-topwrap">
        <div className="terms-top">
          <Link to="/" className="terms-logo" aria-label="Sift home">
            Sift
          </Link>
          <Link to="/" className="terms-back">
            Back to search
          </Link>
        </div>
      </div>

      <header className="terms-hero">
        <div className="terms-hero-inner">
          <p className="terms-eyebrow">Legal</p>
          <h1>Terms of Service</h1>
          <p className="terms-meta">Last updated: {LAST_UPDATED}</p>
          <p className="terms-lead">{INTRO[0]}</p>
          <p className="terms-intro">{INTRO[1]}</p>
        </div>
      </header>

      <div className="terms-layout">
        <nav className="terms-toc" ref={tocRef} aria-label="On this page" data-open={tocOpen}>
          { /* in mobile view, a button to toggle the table of contents is displayed. */ }
          <button
            type="button"
            className="terms-toc-toggle"
            aria-expanded={tocOpen}
            aria-controls="terms-toc-list"
            onClick={() => setTocOpen((open) => !open)}
          >
            <span className="terms-toc-current">
              <Icon name={activeSection.icon} />
              <span className="terms-toc-current-text">{activeSection.title}</span>
            </span>
            <span className="terms-toc-count">
              {activeIndex + 1}/{SECTIONS.length}
            </span>
            <svg className="terms-icon terms-chevron" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <span className="terms-progress" aria-hidden="true" />

          <p className="terms-toc-label">On this page</p>
          <div className="terms-toc-wrap" id="terms-toc-list" ref={wrapRef}>
            <span className="terms-rail" aria-hidden="true">
              <span className="terms-fill" />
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

        <main className="terms-article" ref={articleRef}>
          {SECTIONS.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              className="terms-sec"
              aria-labelledby={`${section.id}-title`}
            >
              <span className="terms-num">{String(i + 1).padStart(2, '0')}</span>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.blocks.map(renderBlock)}
            </section>
          ))}
        </main>
      </div>
    </div>
  )
}

export default Terms