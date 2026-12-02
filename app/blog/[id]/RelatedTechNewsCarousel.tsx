'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight, Radio, Tv2 } from 'lucide-react'
import styles from '../blog.module.css'

export interface RelatedNewsCardItem {
  id: string
  title: string
  category: string
  readingTime: number
  excerpt: string
  imageUrl?: string
}

interface RelatedTechNewsCarouselProps {
  posts: RelatedNewsCardItem[]
}

export default function RelatedTechNewsCarousel({ posts }: RelatedTechNewsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const pendingTargetRef = useRef<number | null>(null)
  const lastAnnouncedRef = useRef<number>(-1)
  const settledTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rafRef = useRef<number | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(posts.length > 1)
  const [statusAnnouncement, setStatusAnnouncement] = useState('')
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})

  const getSlides = useCallback((): HTMLElement[] => {
    const track = trackRef.current
    if (!track) return []
    return Array.from(track.querySelectorAll<HTMLElement>('[data-carousel-slide="true"]'))
  }, [])

  const findNearestSlideIndex = useCallback((): number => {
    const track = trackRef.current
    const slides = getSlides()
    if (!track || slides.length === 0) return 0

    const trackRect = track.getBoundingClientRect()
    let nearestIndex = 0
    let smallestDistance = Number.POSITIVE_INFINITY

    slides.forEach((slide, idx) => {
      const distance = Math.abs(slide.getBoundingClientRect().left - trackRect.left)
      if (distance < smallestDistance) {
        smallestDistance = distance
        nearestIndex = idx
      }
    })

    return nearestIndex
  }, [getSlides])

  const syncScrollMetrics = useCallback(() => {
    const track = trackRef.current
    if (!track) return

    const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth)
    setCanScrollLeft(track.scrollLeft > 4)
    setCanScrollRight(maxScrollLeft > 4 && track.scrollLeft < maxScrollLeft - 4)

    if (pendingTargetRef.current === null) {
      const nearest = findNearestSlideIndex()
      setActiveIndex((prev) => (prev !== nearest ? nearest : prev))
    }
  }, [findNearestSlideIndex])

  const handleSettledScroll = useCallback(() => {
    const track = trackRef.current
    if (!track) return

    const nearest = pendingTargetRef.current ?? findNearestSlideIndex()
    pendingTargetRef.current = null
    setActiveIndex(nearest)

    const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth)
    setCanScrollLeft(track.scrollLeft > 4)
    setCanScrollRight(maxScrollLeft > 4 && track.scrollLeft < maxScrollLeft - 4)

    if (lastAnnouncedRef.current !== nearest && posts.length > 0) {
      lastAnnouncedRef.current = nearest
      setStatusAnnouncement(`Story ${nearest + 1} of ${posts.length}: ${posts[nearest]?.title ?? ''}`)
    }
  }, [findNearestSlideIndex, posts])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    syncScrollMetrics()
    lastAnnouncedRef.current = 0

    const supportsScrollEnd = 'onscrollend' in window

    const onScroll = () => {
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null
          syncScrollMetrics()
        })
      }

      if (!supportsScrollEnd) {
        if (settledTimerRef.current) clearTimeout(settledTimerRef.current)
        settledTimerRef.current = setTimeout(handleSettledScroll, 120)
      }
    }

    const onScrollEnd = () => {
      handleSettledScroll()
    }

    track.addEventListener('scroll', onScroll, { passive: true })
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', onScrollEnd)
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncScrollMetrics())
        : null
    resizeObserver?.observe(track)

    return () => {
      track.removeEventListener('scroll', onScroll)
      if (supportsScrollEnd) {
        track.removeEventListener('scrollend', onScrollEnd)
      }
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (settledTimerRef.current) clearTimeout(settledTimerRef.current)
      resizeObserver?.disconnect()
    }
  }, [handleSettledScroll, syncScrollMetrics])

  const scrollToSlide = useCallback(
    (targetIndex: number) => {
      const track = trackRef.current
      const slides = getSlides()
      if (!track || slides.length === 0) return

      const wrappedIndex = ((targetIndex % slides.length) + slides.length) % slides.length
      const targetSlide = slides[wrappedIndex]
      if (!targetSlide) return

      pendingTargetRef.current = wrappedIndex
      setActiveIndex(wrappedIndex)

      const trackRect = track.getBoundingClientRect()
      const slideRect = targetSlide.getBoundingClientRect()
      const rawLeft = track.scrollLeft + (slideRect.left - trackRect.left)
      const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth)
      const targetLeft = Math.max(0, Math.min(rawLeft, maxScrollLeft))

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches

      track.scrollTo({
        left: targetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      })

      if (prefersReducedMotion) {
        handleSettledScroll()
      }
    },
    [getSlides, handleSettledScroll]
  )

  const stepCarousel = (direction: 'previous' | 'next') => {
    const slides = getSlides()
    if (slides.length <= 1) return

    const current = pendingTargetRef.current ?? activeIndex
    const nextIndex = direction === 'next' ? current + 1 : current - 1
    scrollToSlide(nextIndex)
  }

  if (posts.length === 0) return null

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Related Tech News"
      className={`${styles.relatedNewsSection} mt-8 sm:mt-12 border-y sm:border border-slate-200 bg-white/95 px-4 py-6 sm:rounded-3xl sm:p-8 shadow-sm`}
    >
      {/* Header + Controls (placed before the track in DOM order for keyboard accessibility) */}
      <div className="mb-5 flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-red-600">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            BridgeTech Tech News Channel
          </p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
            Related Tech News
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Swipe or scroll left and right to browse more headlines
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          {posts.length > 1 && (
            <div className="inline-flex items-center gap-1.5" role="group" aria-label="Scroll related tech news">
              <button
                type="button"
                onClick={() => stepCarousel('previous')}
                aria-label="Scroll related tech news left"
                className={styles.newsCarouselNavBtn}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => stepCarousel('next')}
                aria-label="Scroll related tech news right"
                className={styles.newsCarouselNavBtn}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
          >
            <Tv2 className="h-3.5 w-3.5 text-red-600" />
            <span>Open Tech News Channel</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Horizontal Bidirectional Scroll Track */}
      <div className={styles.newsCarouselViewport}>
        <div
          className={`${styles.newsCarouselFadeLeft} ${canScrollLeft ? styles.newsCarouselFadeVisible : ''}`}
          aria-hidden="true"
        />
        <div
          className={`${styles.newsCarouselFadeRight} ${canScrollRight ? styles.newsCarouselFadeVisible : ''}`}
          aria-hidden="true"
        />

        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label="Related Tech News stories"
          className={styles.newsCarouselTrack}
        >
          {posts.map((related, index) => {
            const showImage = Boolean(related.imageUrl && !failedImages[related.id])
            return (
              <div
                key={related.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${posts.length}: ${related.title}`}
                data-carousel-slide="true"
                className={styles.newsCarouselSlide}
              >
                <Link
                  href={`/blog/${related.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 transition-all duration-300 hover:border-red-300 hover:bg-white hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <div className="relative mb-3.5 aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-200">
                    {showImage ? (
                      <img
                        src={related.imageUrl}
                        alt={related.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [related.id]: true }))
                        }
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-red-900 text-xs font-extrabold uppercase tracking-[0.18em] text-white/90">
                        Tech News
                      </div>
                    )}
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                      {related.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <span className="text-red-600">Tech News</span>
                        <span aria-hidden="true">•</span>
                        <span>{related.readingTime} min read</span>
                      </div>
                      <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-red-600">
                        {related.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {related.excerpt}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-xs font-bold text-blue-700 group-hover:text-red-600">
                      <span>Read Full Story</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              </div>
            )
          })}
        </div>
      </div>

      {/* Screen-reader live announcement when settled */}
      <p className="sr-only" role="status" aria-live="polite">
        {statusAnnouncement}
      </p>

      {/* Slide Markers (active state communicated by width + color) */}
      {posts.length > 1 && (
        <nav
          aria-label="Choose a related tech news story"
          className="mt-3 flex flex-wrap items-center justify-center gap-1"
        >
          {posts.map((related, idx) => {
            const isActive = idx === activeIndex
            return (
              <button
                key={related.id}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Go to story ${idx + 1}: ${related.title}`}
                aria-current={isActive ? 'true' : undefined}
                className={styles.newsCarouselDotBtn}
              >
                <span
                  className={`${styles.newsCarouselDotPill} ${isActive ? styles.newsCarouselDotPillActive : ''}`}
                />
              </button>
            )
          })}
        </nav>
      )}
    </section>
  )
}
