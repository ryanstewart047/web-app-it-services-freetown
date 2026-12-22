'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useScrollAnimations } from '@/hooks/useScrollAnimations'
import { usePageLoader } from '@/hooks/usePageLoader'
import LoadingOverlay from '@/components/LoadingOverlay'
import { ArrowLeft, Save, Eye, Upload, X, Image as ImageIcon, Video, Lock, Sparkles, RefreshCw, Trash2, List, Edit, Search, ExternalLink, Globe, Newspaper, Zap, Filter, ChevronRight, CheckCircle2, Undo2, Redo2, Maximize2, Minimize2, Table, Minus, Quote, Star } from 'lucide-react'
import toast from 'react-hot-toast'
import { createBlogPost, fetchBlogPosts, deleteBlogPost, updateBlogPost } from '@/lib/github-blog-storage'
import dynamic from 'next/dynamic'
import { useAdminSession } from '../../../src/hooks/useAdminSession'
import { buildBlogShareMessage, cleanPromptSubject, decodeHtmlEntities, getVideoEmbed, stripHtml } from '../blog-utils'

const BLOG_FONT_SIZE_OPTIONS: Array<string | false> = [
  '12px',
  '14px',
  false,
  '18px',
  '20px',
  '24px',
  '28px',
  '32px',
  '36px',
]

const BLOG_FONT_OPTIONS: Array<{ value: string | false; label: string; cssFamily: string }> = [
  { value: false, label: 'Default Sans', cssFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif' },
  { value: 'Inter, sans-serif', label: 'Inter', cssFamily: 'Inter, sans-serif' },
  { value: 'Plus Jakarta Sans, sans-serif', label: 'Plus Jakarta Sans', cssFamily: 'Plus Jakarta Sans, sans-serif' },
  { value: 'Roboto, Arial, sans-serif', label: 'Roboto', cssFamily: 'Roboto, Arial, sans-serif' },
  { value: 'Merriweather, Georgia, serif', label: 'Merriweather', cssFamily: 'Merriweather, Georgia, serif' },
  { value: 'Source Serif 4, Georgia, serif', label: 'Source Serif 4', cssFamily: 'Source Serif 4, Georgia, serif' },
  { value: 'Lora, Georgia, serif', label: 'Lora', cssFamily: 'Lora, Georgia, serif' },
  { value: 'Playfair Display, Georgia, serif', label: 'Playfair Display', cssFamily: 'Playfair Display, Georgia, serif' },
  { value: 'Georgia, serif', label: 'Georgia Classic', cssFamily: 'Georgia, serif' },
  { value: 'JetBrains Mono, monospace', label: 'JetBrains Mono', cssFamily: 'JetBrains Mono, monospace' },
]

// Dynamically import ReactQuill and register style-based sizing, professional fonts, and undo/redo icons
const ReactQuill = dynamic(
  async () => {
    const mod = await import('react-quill')
    const RQ = mod.default as any
    const Quill = RQ?.Quill
    if (Quill) {
      const SizeStyle = Quill.import('attributors/style/size')
      SizeStyle.whitelist = BLOG_FONT_SIZE_OPTIONS.filter(Boolean)
      Quill.register(SizeStyle, true)

      const FontStyle = Quill.import('attributors/style/font')
      FontStyle.whitelist = BLOG_FONT_OPTIONS.map((f) => f.value).filter(Boolean)
      Quill.register(FontStyle, true)

      const icons = Quill.import('ui/icons')
      if (icons) {
        icons.undo =
          '<svg viewBox="0 0 18 18"><polygon class="ql-fill ql-stroke" points="6 10 4 12 2 10 6 10"></polygon><path class="ql-stroke" d="M8.09,13.91A4.6,4.6,0,0,0,9,14,5,5,0,1,0,4,9"></path></svg>'
        icons.redo =
          '<svg viewBox="0 0 18 18"><polygon class="ql-fill ql-stroke" points="12 10 14 12 16 10 12 10"></polygon><path class="ql-stroke" d="M9.91,13.91A4.6,4.6,0,0,1,9,14a5,5,0,1,1,5-5"></path></svg>'
      }
    }

    const WrappedQuill = ({ forwardedRef, ...props }: any) => <RQ ref={forwardedRef} {...props} />
    WrappedQuill.displayName = 'WrappedQuill'
    return WrappedQuill
  },
  {
    ssr: false,
    loading: () => <div className="animate-pulse bg-gray-200 h-64 rounded">Loading editor...</div>,
  }
)

interface MediaItem {
  id: string
  type: 'image' | 'video'
  url: string
  caption?: string
  isOg?: boolean
}

interface BlogPost {
  id: string
  title: string
  content: string
  author: string
  date: string
  likes: number
  dislikes: number
  comments: any[]
  media?: MediaItem[]
}

// Rich text editor configuration
const quillModules = {
  history: {
    delay: 600,
    maxStack: 200,
    userOnly: true,
  },
  toolbar: {
    container: [
      ['undo', 'redo'],
      [{ header: [1, 2, 3, 4, false] }],
      [{ font: BLOG_FONT_OPTIONS.map((f) => f.value) }],
      [{ size: BLOG_FONT_SIZE_OPTIONS }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ color: [] }, { background: [] }],
      [{ script: 'sub' }, { script: 'super' }],
      [{ list: 'ordered' }, { list: 'bullet' }, { list: 'check' }],
      [{ indent: '-1' }, { indent: '+1' }],
      [{ align: [] }],
      ['blockquote', 'code-block'],
      ['link', 'image', 'video'],
      ['clean'],
    ],
    handlers: {
      undo: function () {
        // @ts-ignore
        this.quill?.history?.undo()
      },
      redo: function () {
        // @ts-ignore
        this.quill?.history?.redo()
      },
      image: function () {
        const url = prompt('Enter image URL (e.g. from Imgur or PostImages):')
        if (url) {
          // @ts-ignore
          const quill = this.quill
          const range = quill.getSelection(true)
          quill.insertEmbed(range.index, 'image', url)
        }
      },
      video: function () {
        const url = prompt('Enter video URL (e.g. YouTube embed URL):')
        if (url) {
          // @ts-ignore
          const quill = this.quill
          const range = quill.getSelection(true)
          quill.insertEmbed(range.index, 'video', url)
        }
      },
    },
  },
}

const quillFormats = [
  'header',
  'font',
  'size',
  'bold', 'italic', 'underline', 'strike',
  'color', 'background',
  'script',
  'list', 'bullet', 'check',
  'indent',
  'align',
  'blockquote', 'code-block',
  'link',
  'image',
  'video',
]

const AdminLoginForm = ({ 
  isLoading, 
  handleLogin, 
  password, 
  setPassword, 
  showPasswordError, 
  setShowPasswordError, 
  router,
  authStep,
  setAuthStep,
  handle2FASubmit,
  twoFACode,
  setTwoFACode,
  twoFAMode,
  twoFAMethod,
  setTwoFAMethod,
  twoFARecipient,
  twoFAError,
  twoFASubmitting
}: any) => {
  return (
    <>
      <LoadingOverlay show={isLoading} />
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white py-20 flex items-center justify-center">
        <div className="max-w-md w-full mx-auto px-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 scroll-animate">
            {authStep === '2fa' ? (
              <>
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 bg-amber-100 text-amber-600">
                    <Lock className="w-8 h-8" />
                  </div>
                  <h1 className="text-2xl font-bold mb-2 text-gray-900">
                    Two-Factor Authentication
                  </h1>
                  <p className="text-sm text-gray-600">
                    {twoFAMethod === 'email'
                      ? <>Code sent to <span className="font-semibold text-gray-800">{twoFARecipient}</span></>
                      : <>Enter the 6-digit code from your <span className="font-semibold text-gray-800">Authenticator App</span></>
                    }
                  </p>
                </div>

                {twoFAMode === 'both' && (
                  <div className="flex rounded-lg overflow-hidden border border-gray-200 mb-6 text-sm">
                    <button
                      type="button"
                      onClick={() => setTwoFAMethod('email')}
                      className={`flex-1 py-2 font-medium transition-colors ${twoFAMethod === 'email' ? 'bg-amber-500 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                    >
                      Email Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setTwoFAMethod('totp')}
                      className={`flex-1 py-2 font-medium transition-colors ${twoFAMethod === 'totp' ? 'bg-amber-500 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                    >
                      Auth App
                    </button>
                  </div>
                )}

                <form onSubmit={handle2FASubmit} className="space-y-6" data-no-analytics="true">
                  <div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={twoFACode}
                      onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 text-center text-2xl tracking-[0.5em] font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                      maxLength={6}
                      autoFocus
                      disabled={twoFASubmitting}
                    />
                    {twoFAError && (
                      <p className="mt-2 text-sm text-red-600">
                        {twoFAError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={twoFASubmitting || twoFACode.length < 6}
                    className="w-full bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold py-3 px-4 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {twoFASubmitting ? 'Verifying...' : 'Verify 2FA Code'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAuthStep('password')}
                    className="w-full text-xs text-gray-500 hover:text-gray-700 text-center block"
                  >
                    ← Back to Password
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #040e40 100%)' }}>
                    <Lock className="w-8 h-8 text-white" />
                  </div>
                  <h1 className="text-3xl font-bold mb-2" style={{ color: '#040e40' }}>
                    Admin Access Required
                  </h1>
                  <p className="text-gray-600">
                    Enter the admin password to create blog posts
                  </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6" data-no-analytics="true">
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                      Password
                    </label>
                    <input
                      type="password"
                      id="password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        setShowPasswordError(false)
                      }}
                      className={`w-full px-4 py-3 rounded-xl border ${showPasswordError ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:border-[#ef4444] focus:ring-[#ef4444]'} focus:outline-none focus:ring-2 transition-colors`}
                      placeholder="Enter password..."
                      data-lpignore="true"
                      data-form-type="other"
                    />
                    {showPasswordError && (
                      <p className="mt-2 text-sm text-red-600 animate-pulse">
                        Incorrect password. Please try again.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold py-3 px-4 rounded-xl shadow-lg hover:shadow-xl hover:from-red-600 hover:to-red-700 transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!password}
                  >
                    Access Admin Dashboard
                  </button>
                </form>

                <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                  <button
                    onClick={() => router.push('/blog')}
                    className="text-gray-600 hover:text-gray-900 text-sm flex items-center justify-center mx-auto"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Blog
                  </button>
                </div>

                <div className="mt-8 p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
                  <p className="font-semibold mb-1">💡 Admin Password:</p>
                  <p className="text-xs">Contact the site administrator for access</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default function BlogAdminPage() {
  // Admin session management - auto-logout after 5 minutes of inactivity
  const { showIdleWarning, getRemainingTime } = useAdminSession({
    idleTimeout: 5 * 60 * 1000, // 5 minutes
    warningTime: 30 * 1000 // 30 seconds warning
  });

  const router = useRouter()
  const { isLoading } = usePageLoader()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [showPasswordError, setShowPasswordError] = useState(false)
  // 2FA state for blog/admin
  const [authStep, setAuthStep] = useState<'password' | '2fa'>('password')
  const [pendingToken, setPendingToken] = useState('')
  const [twoFACode, setTwoFACode] = useState('')
  const [twoFAMode, setTwoFAMode] = useState<'email' | 'totp' | 'both'>('email')
  const [twoFAMethod, setTwoFAMethod] = useState<'email' | 'totp'>('email')
  const [twoFARecipient, setTwoFARecipient] = useState('')
  const [twoFAError, setTwoFAError] = useState('')
  const [twoFASubmitting, setTwoFASubmitting] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [author, setAuthor] = useState('BridgeTech IT Services')
  const [preview, setPreview] = useState(false)
  const [media, setMedia] = useState<MediaItem[]>([])
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [setNewImageAsOg, setSetNewImageAsOg] = useState(true)
  const [lastSavedShareUrl, setLastSavedShareUrl] = useState('')
  const [copiedShareMode, setCopiedShareMode] = useState<'full' | 'url' | null>(null)
  const copiedShareTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const [generatingContent, setGeneratingContent] = useState(false)
  const [contentPrompt, setContentPrompt] = useState('')
  const [showAIHelper, setShowAIHelper] = useState(false)
  const [deepInvestigate, setDeepInvestigate] = useState(true)
  const [aiProgressMessage, setAiProgressMessage] = useState('')
  const [publishProgress, setPublishProgress] = useState(0)
  const [isPublishing, setIsPublishing] = useState(false)
  const [showManagePosts, setShowManagePosts] = useState(false)
  const [existingPosts, setExistingPosts] = useState<BlogPost[]>([])
  const [loadingPosts, setLoadingPosts] = useState(false)
  const [editorMode, setEditorMode] = useState<'rich' | 'html'>('rich') // 'rich' for WYSIWYG, 'html' for HTML preview
  const [htmlContent, setHtmlContent] = useState('')
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [lastAutoSaved, setLastAutoSaved] = useState<Date | null>(null)
  const [automatedDrafts, setAutomatedDrafts] = useState<any[]>([])
  const [loadingAutomatedDrafts, setLoadingAutomatedDrafts] = useState(false)
  const [runningAutomation, setRunningAutomation] = useState(false)
  const autoSavePromptedRef = React.useRef(false)

  // Sierra Leone Tech News Finder state
  const [slNewsTopics, setSlNewsTopics] = useState<any[]>([])
  const [loadingSlNews, setLoadingSlNews] = useState(false)
  const [slNewsCategory, setSlNewsCategory] = useState('All Categories')
  const [slNewsSearch, setSlNewsSearch] = useState('')
  const [slNewsMessage, setSlNewsMessage] = useState('')
  const [showSLNewsFinder, setShowSLNewsFinder] = useState(false)
  const [slNewsLoaded, setSlNewsLoaded] = useState(false)
  const [selectedTopicMeta, setSelectedTopicMeta] = useState<{
    sourceUrl?: string
    sourceName?: string
    topicTitle?: string
    initialImageUrl?: string
    initialImageCaption?: string
    initialImageUrls?: Array<{ url: string; caption?: string }>
  } | null>(null)
  const [lastGeneratedStyleId, setLastGeneratedStyleId] = useState<string>('')
  const [editorExpanded, setEditorExpanded] = useState(false)
  const quillRef = React.useRef<any>(null)
  const htmlTextareaRef = React.useRef<HTMLTextAreaElement | null>(null)
  const htmlHistoryRef = React.useRef<string[]>([''])
  const htmlHistoryIndexRef = React.useRef<number>(0)
  const htmlHistoryTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const resetHtmlHistory = (initialHtml: string) => {
    if (htmlHistoryTimerRef.current) {
      clearTimeout(htmlHistoryTimerRef.current)
      htmlHistoryTimerRef.current = null
    }
    htmlHistoryRef.current = [initialHtml]
    htmlHistoryIndexRef.current = 0
  }

  const recordHtmlSnapshot = (nextHtml: string, immediate = false) => {
    const commit = () => {
      const current = htmlHistoryRef.current[htmlHistoryIndexRef.current]
      if (current === nextHtml) return
      const truncated = htmlHistoryRef.current.slice(0, htmlHistoryIndexRef.current + 1)
      truncated.push(nextHtml)
      if (truncated.length > 100) truncated.shift()
      htmlHistoryRef.current = truncated
      htmlHistoryIndexRef.current = truncated.length - 1
    }
    if (htmlHistoryTimerRef.current) {
      clearTimeout(htmlHistoryTimerRef.current)
      htmlHistoryTimerRef.current = null
    }
    if (immediate) {
      commit()
    } else {
      htmlHistoryTimerRef.current = setTimeout(commit, 400)
    }
  }

  const handleHtmlSourceChange = (nextHtml: string) => {
    setHtmlContent(nextHtml)
    recordHtmlSnapshot(nextHtml, false)
  }

  const handleEditorUndo = () => {
    if (editorMode === 'rich') {
      const editor = quillRef.current?.getEditor?.()
      if (editor?.history) {
        editor.history.undo()
        return
      }
    }
    if (htmlHistoryIndexRef.current > 0) {
      htmlHistoryIndexRef.current -= 1
      const prev = htmlHistoryRef.current[htmlHistoryIndexRef.current] ?? ''
      setHtmlContent(prev)
      setContent(prev)
    }
  }

  const handleEditorRedo = () => {
    if (editorMode === 'rich') {
      const editor = quillRef.current?.getEditor?.()
      if (editor?.history) {
        editor.history.redo()
        return
      }
    }
    if (htmlHistoryIndexRef.current < htmlHistoryRef.current.length - 1) {
      htmlHistoryIndexRef.current += 1
      const next = htmlHistoryRef.current[htmlHistoryIndexRef.current] ?? ''
      setHtmlContent(next)
      setContent(next)
    }
  }

  const handleInsertSnippet = (snippetType: 'callout' | 'table' | 'divider' | 'quote') => {
    const snippets: Record<'callout' | 'table' | 'divider' | 'quote', string> = {
      callout: `\n<div class="blog-tldr-box p-5 rounded-2xl my-6 bg-slate-900/85 border border-slate-700 shadow-lg">\n  <p class="font-bold text-sky-400 text-base mb-2">📌 Key Takeaway</p>\n  <p class="text-slate-200 text-sm leading-relaxed">Write your highlighted takeaway or reader note here...</p>\n</div>\n`,
      table: `\n<table>\n  <thead>\n    <tr><th>Feature / Item</th><th>Details</th><th>Impact</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Example Item 1</td><td>Specification or metric</td><td>Benefit for users</td></tr>\n    <tr><td>Example Item 2</td><td>Specification or metric</td><td>Long-term outcome</td></tr>\n  </tbody>\n</table>\n`,
      divider: `\n<hr />\n`,
      quote: `\n<blockquote>\n  <p>"Add an impactful quote, statistic, or key statement here."</p>\n</blockquote>\n`,
    }
    const snippetHtml = snippets[snippetType]

    if (editorMode === 'rich') {
      const editor = quillRef.current?.getEditor?.()
      if (editor) {
        if (snippetType === 'quote') {
          const range = editor.getSelection(true) || { index: editor.getLength(), length: 0 }
          editor.insertText(range.index, '\nAdd an impactful quote or statistic here.\n', { blockquote: true })
          toast.success('Quote block inserted!')
          return
        }
        const nextRichHtml = `${content}${snippetHtml}`
        setContent(nextRichHtml)
        setHtmlContent(nextRichHtml)
        if (snippetType === 'callout' || snippetType === 'table') {
          setEditorMode('html')
          recordHtmlSnapshot(nextRichHtml, true)
          toast.success('Structured block inserted & switched to HTML Preview so layout stays intact!')
        } else {
          toast.success('Block inserted!')
        }
        return
      }
    }

    const textarea = htmlTextareaRef.current
    if (textarea) {
      const start = textarea.selectionStart ?? htmlContent.length
      const end = textarea.selectionEnd ?? htmlContent.length
      const updated = htmlContent.slice(0, start) + snippetHtml + htmlContent.slice(end)
      setHtmlContent(updated)
      setContent(updated)
      recordHtmlSnapshot(updated, true)
      requestAnimationFrame(() => {
        textarea.focus()
        const cursor = start + snippetHtml.length
        textarea.setSelectionRange(cursor, cursor)
      })
    } else {
      const updated = `${htmlContent}${snippetHtml}`
      setHtmlContent(updated)
      setContent(updated)
      recordHtmlSnapshot(updated, true)
    }
    toast.success('Editorial block inserted!')
  }

  const activeEditorHtml = editorMode === 'html' ? htmlContent : content
  const plainEditorText = stripHtml(activeEditorHtml || '')
  const editorWordCount = plainEditorText ? plainEditorText.split(/\s+/).filter(Boolean).length : 0
  const editorCharCount = plainEditorText.length
  const editorReadMins = Math.max(1, Math.round(editorWordCount / 220))

  useScrollAnimations()

  // Check if user is already authenticated via secure HTTP-only cookie session
  useEffect(() => {
    // SECURITY: Do NOT use localStorage to check auth — it can be trivially bypassed via DevTools.
    // Always verify against the server-side HTTP-only cookie session.
    const verifySession = async () => {
      try {
        const response = await fetch('/api/admin/auth')
        if (response.ok) {
          setIsAuthenticated(true)
        }
      } catch (error) {
        console.error('Session verification failed:', error)
      }
    }
    verifySession()

    // Load auto-save on mount
    const autoSaved = localStorage.getItem('blog_auto_save')
    if (autoSaved && !autoSavePromptedRef.current) {
      try {
        const draft = JSON.parse(autoSaved)
        const draftTime = new Date(draft.timestamp).getTime()
        const now = new Date().getTime()
        // If the auto-save is from the last 24 hours
        if (now - draftTime < 24 * 60 * 60 * 1000) {
          autoSavePromptedRef.current = true;
          if (confirm('You have an auto-saved draft from a previous session. Would you like to restore it?')) {
            setTitle(draft.title || '')
            setContent(draft.content || '')
            setHtmlContent(draft.htmlContent || '')
            setAuthor(draft.author || 'BridgeTech IT Services')
            setMedia(draft.media || [])
            if (draft.editingPostId) {
              setEditingPostId(draft.editingPostId)
            }
            toast.success('Draft restored!')
          } else {
             localStorage.removeItem('blog_auto_save')
          }
        }
      } catch (e) {
        console.error('Error parsing auto-save', e)
      }
    }
  }, [])

  // Auto-save effect
  useEffect(() => {
    if (!title && !content && !htmlContent && media.length === 0) return;

    const timer = setTimeout(() => {
      const draft = {
        title,
        content,
        htmlContent,
        author,
        media,
        timestamp: new Date().toISOString(),
        isAutoSave: true,
        editingPostId
      }
      localStorage.setItem('blog_auto_save', JSON.stringify(draft))
      setLastAutoSaved(new Date());
    }, 1500);

    return () => clearTimeout(timer);
  }, [title, content, htmlContent, author, media, editingPostId]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setShowPasswordError(false)
        if (data.requires2FA) {
          // 2FA required — do NOT grant access yet
          setPendingToken(data.pendingToken || '')
          setTwoFAMode(data.mode || 'email')
          setTwoFAMethod(data.mode === 'totp' ? 'totp' : 'email')
          setTwoFARecipient(data.recipientEmail || '')
          setTwoFAError('')
          setTwoFACode('')
          setAuthStep('2fa')
        } else {
          // 2FA disabled — grant access
          setIsAuthenticated(true)
          toast.success('Welcome, Admin!')
        }
        setPassword('')
      } else {
        setShowPasswordError(true)
        if (response.status === 429) {
          toast.error(data.error || 'Too many login attempts. Please try again later.')
        } else {
          toast.error('Incorrect password')
        }
      }
    } catch (error) {
      console.error('Login error:', error)
      toast.error('Login failed. Please try again.')
      setShowPasswordError(true)
    }
  }

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTwoFASubmitting(true)
    setTwoFAError('')
    try {
      const response = await fetch('/api/admin/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingToken, method: twoFAMethod, code: twoFACode.trim() }),
      })
      const data = await response.json()
      if (response.ok && data.success) {
        setIsAuthenticated(true)
        setAuthStep('password')
        toast.success('Welcome, Admin!')
      } else {
        setTwoFAError(data.error || 'Invalid code. Please try again.')
        setTwoFACode('')
      }
    } catch {
      setTwoFAError('Verification failed. Please try again.')
    } finally {
      setTwoFASubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      // SECURITY: Clear the server-side HTTP-only session cookie on logout.
      await fetch('/api/admin/auth', { method: 'DELETE' })
    } catch (error) {
      console.error('Logout error:', error)
    }
    setIsAuthenticated(false)
    router.push('/blog')
    toast.success('Logged out successfully')
  }

  const loadPosts = async () => {
    setLoadingPosts(true)
    try {
      const posts = await fetchBlogPosts()
      setExistingPosts(posts)
    } catch (error) {
      console.error('Error loading posts:', error)
      toast.error('Failed to load posts')
    } finally {
      setLoadingPosts(false)
    }
  }

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return
    }

    try {
      const result = await deleteBlogPost(parseInt(postId))
      
      if (result.success) {
        setExistingPosts(existingPosts.filter(post => post.id !== postId))
        toast.success('Post deleted successfully!')
      } else {
        toast.error(result.error || 'Failed to delete post')
      }
    } catch (error) {
      console.error('Error deleting post:', error)
      toast.error('Failed to delete post')
    }
  }

  const handleEditPost = (post: BlogPost) => {
    setEditingPostId(post.id)
    setTitle(post.title)
    setContent(post.content)
    setHtmlContent(post.content || '')
    setAuthor(post.author)
    setMedia(post.media || [])
    setLastSavedShareUrl('')
    setSelectedTopicMeta(null)
    setShowManagePosts(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    toast.success('Post loaded for editing')
  }

  const handleCancelEdit = () => {
    if (confirm('Discard changes and clear the form?')) {
      setEditingPostId(null)
      setTitle('')
      setContent('')
      setHtmlContent('')
      setAuthor('BridgeTech IT Services')
      setMedia([])
      setSelectedTopicMeta(null)
      toast('Edit cancelled')
    }
  }

  const loadAutomatedDrafts = async () => {
    setLoadingAutomatedDrafts(true)
    try {
      const res = await fetch('/api/admin/blog/drafts', { credentials: 'same-origin' })
      const rawText = await res.text()
      const data = rawText && !rawText.trim().startsWith('<') ? JSON.parse(rawText) : null
      if (res.ok && data) {
        setAutomatedDrafts(data.drafts || [])
      }
    } catch (err) {
      console.error('Failed fetching automated drafts', err)
    } finally {
      setLoadingAutomatedDrafts(false)
    }
  }

  const handleDeleteAutomatedDraft = async (id: string) => {
    if (!confirm('Are you sure you want to discard this auto-generated draft?')) return
    try {
      const res = await fetch(`/api/admin/blog/drafts?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        setAutomatedDrafts((prev) => prev.filter((d) => d.id !== id))
        toast.success('Draft removed')
      } else {
        toast.error('Failed to delete draft')
      }
    } catch (err) {
      toast.error('Network error deleting draft')
    }
  }

  const handleLoadAutomatedDraft = (draft: any) => {
    setTitle(draft.h1Title || draft.title || '')
    setContent(draft.content || '')
    setHtmlContent(draft.content || '')
    setAuthor('BridgeTech IT Services')
    setEditorMode('html')
    setShowManagePosts(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    toast.success('🤖 AI Draft loaded into HTML editor! Review and publish.')
    if (draft.editorNotes) {
      toast(`💡 Editor Tip: ${draft.editorNotes.slice(0, 120)}...`, { duration: 6000 })
    }
  }

  const handleTriggerAutomationNow = async () => {
    setRunningAutomation(true)
    const toastId = toast.loading('Running automated news background worker...')
    try {
      const res = await fetch('/api/cron/auto-draft-blog', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ maxArticles: 2, timeBudgetMs: 24000 }),
      })

      const rawText = await res.text()
      const trimmed = rawText.trim()
      let data: any = null
      if (trimmed && !trimmed.startsWith('<')) {
        try {
          data = JSON.parse(trimmed)
        } catch {
          data = null
        }
      }

      if (!data) {
        if (res.status === 401) {
          throw new Error('Admin session expired. Please refresh and sign in again.')
        }
        throw new Error(
          res.status === 504 || res.status === 502 || trimmed.startsWith('<')
            ? `News worker timed out or received an HTML error page (HTTP ${res.status}). Please click Run News Worker Now again.`
            : `Invalid server response (HTTP ${res.status})`
        )
      }

      if (!res.ok) {
        throw new Error(data.error || `Worker failed with HTTP ${res.status}`)
      }

      if (data.success && data.draftsCreated > 0) {
        toast.success(`Success! Created ${data.draftsCreated} new draft(s).`, { id: toastId })
        loadAutomatedDrafts()
      } else {
        const errorMsg =
          data.error ||
          (data.errors && data.errors.length > 0
            ? data.errors[0]
            : 'All feeds are up to date (no unread stories).');
        toast.error(`Automation notice: ${errorMsg}`, { id: toastId, duration: 6000 })
      }
    } catch (err: any) {
      toast.error(`Error: ${err?.message || 'News worker failed'}`, { id: toastId, duration: 6000 })
    } finally {
      setRunningAutomation(false)
    }
  }

  const toggleManagePosts = async () => {
    if (!showManagePosts) {
      await Promise.all([loadPosts(), loadAutomatedDrafts()])
    }
    setShowManagePosts(!showManagePosts)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const finalContent = (editorMode === 'html' && htmlContent.trim()) ? htmlContent.trim() : content.trim()

    if (!title.trim() || !finalContent) {
      toast.error('Please fill in all fields')
      return
    }

    setIsPublishing(true)
    setPublishProgress(0)

    try {
      // Simulate progress stages
      setPublishProgress(20)
      await new Promise(resolve => setTimeout(resolve, 300))

      setPublishProgress(40)
      
      let result
      if (editingPostId) {
        // Update existing post
        result = await updateBlogPost(
          parseInt(editingPostId),
          title.trim(),
          finalContent,
          author.trim(),
          media.length > 0 ? media : undefined
        )
      } else {
        // Create new post
        result = await createBlogPost(
          title.trim(),
          finalContent,
          author.trim(),
          media.length > 0 ? media : undefined
        )
      }

      setPublishProgress(80)
      await new Promise(resolve => setTimeout(resolve, 300))

      if (result.success) {
        const savedPostId = editingPostId || ('issueNumber' in result ? String(result.issueNumber) : '')

        // Wait for Next.js route/OG cache revalidation + Meta rescrape before finalizing
        await fetch('/api/admin/blog/notify-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            postId: savedPostId || null,
          }),
        }).catch(() => {});

        if (editingPostId && savedPostId) {
          const shareOrigin =
            typeof window !== 'undefined' && window.location.hostname.includes('itservicesfreetown.com')
              ? window.location.origin
              : 'https://www.itservicesfreetown.com'
          setLastSavedShareUrl(`${shareOrigin}/blog/${savedPostId}?v=${Math.floor(Date.now() / 1000)}`)
          loadPosts().catch(() => {})
        }

        // Remove newly published story from the live news suggestions immediately
        const publishedTitle = (selectedTopicMeta?.topicTitle || title).trim().toLowerCase()
        setSlNewsTopics((prev) =>
          prev.filter((t) => {
            const tTitle = String(t?.title || '').trim().toLowerCase()
            const tSuggested = String(t?.suggestedBlogTitle || '').trim().toLowerCase()
            return tTitle !== publishedTitle && tSuggested !== publishedTitle
          })
        )

        setPublishProgress(100)
        toast.success(
          editingPostId
            ? '✅ Post & OG preview updated! Copy the fresh share link below.'
            : '✅ Blog post published! Notifying Google News & RSS feeds...'
        )
        localStorage.removeItem('blog_auto_save');
        setLastAutoSaved(null);

        setTimeout(() => {
          setIsPublishing(false)
          setPublishProgress(0)
          
          if (!editingPostId) {
            // Only reset form and redirect for new posts
            setTitle('')
            setContent('')
            setHtmlContent('')
            setMedia([])
            setContentPrompt('')
            setSelectedTopicMeta(null)
            router.push('/blog')
          }
          // For updates, we remain on the admin page with the form intact
        }, 600)
      } else {
        // Fallback to localStorage if GitHub fails
        setPublishProgress(0)
        setIsPublishing(false)
        toast.error(result.error || 'GitHub operation failed, saving locally...')
        if (!editingPostId) {
          saveToLocalStorage()
        }
      }
    } catch (error) {
      console.error('Error publishing to GitHub:', error)
      setPublishProgress(0)
      setIsPublishing(false)
      toast.error('Failed to publish to GitHub, saving locally...')
      saveToLocalStorage()
    }
  }

  const saveToLocalStorage = () => {
    try {
      // Load existing posts
      const savedPosts = localStorage.getItem('blog_posts')
      const posts: BlogPost[] = savedPosts ? JSON.parse(savedPosts) : []

      const finalLocalContent = (editorMode === 'html' && htmlContent.trim()) ? htmlContent.trim() : content.trim()

      // Create new post WITHOUT media to avoid quota issues
      // Media is stored in GitHub, not localStorage
      const newPost: BlogPost = {
        id: Date.now().toString(),
        title: title.trim(),
        content: finalLocalContent,
        author: author.trim(),
        date: new Date().toISOString().split('T')[0],
        likes: 0,
        dislikes: 0,
        comments: []
        // Note: media excluded to prevent localStorage quota errors
      }

      // Add to beginning of posts array (newest first)
      posts.unshift(newPost)

      // Save to localStorage (without media)
      localStorage.setItem('blog_posts', JSON.stringify(posts))

      localStorage.removeItem('blog_auto_save');
      setLastAutoSaved(null);

      toast.success('Blog post saved locally!')
      
      // Reset form
      setTitle('')
      setContent('')
      setHtmlContent('')
      setMedia([])
      setContentPrompt('')
      setSelectedTopicMeta(null)
      
      // Redirect to blog page after a short delay
      setTimeout(() => {
        router.push('/blog')
      }, 1500)
    } catch (error) {
      console.error('localStorage error:', error)
      toast.error('Failed to save locally - localStorage is full. Please clear your browser data.')
    }
  }

  const loadSierraLeoneTechNews = async (
    customQuery?: string,
    cat?: string,
    forceRefresh = false,
    includeCuratedOverride?: boolean
  ) => {
    setLoadingSlNews(true)
    setSlNewsMessage('')
    try {
      const params = new URLSearchParams()
      const q = typeof customQuery === 'string' ? customQuery : slNewsSearch
      const c = cat !== undefined ? cat : slNewsCategory

      if (q && q.trim()) params.append('q', q.trim())
      if (c && c !== 'All Categories') params.append('category', c)
      if (forceRefresh) params.append('refresh', 'true')
      if (includeCuratedOverride !== undefined) {
        params.append('includeCurated', String(includeCuratedOverride))
      }

      const res = await fetch(`/api/admin/blog/sl-tech-news?${params.toString()}`, {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        if (data.success && Array.isArray(data.topics)) {
          setSlNewsTopics(data.topics)
          setSlNewsLoaded(true)
          const statusMsg =
            data.message ||
            (data.topics.length === 0
              ? 'No new story found.'
              : `Found ${data.topics.length} new story${data.topics.length === 1 ? '' : 's'}.`)
          setSlNewsMessage(statusMsg)

          if (forceRefresh || (q && q.trim())) {
            if (data.topics.length > 0) {
              toast.success(statusMsg)
            } else {
              toast(statusMsg, { icon: 'ℹ️', duration: 4500 })
            }
          }
        }
      } else {
        setSlNewsMessage('No new story found (unable to reach news feed).')
        toast.error('Failed to fetch tech news')
      }
    } catch (err: any) {
      console.warn('[SL Tech News] Fetch failed:', err)
      setSlNewsMessage('No new story found (connection error).')
      toast.error('Failed to connect to tech news finder')
    } finally {
      setLoadingSlNews(false)
    }
  }

  const handleWriteStoryFromTopic = async (topicItem: any) => {
    const newTitle = topicItem.suggestedBlogTitle || topicItem.title
    const meta = {
      sourceUrl: topicItem.sourceUrl,
      sourceName: topicItem.source,
      topicTitle: topicItem.title,
      initialImageUrl: topicItem.imageUrl,
      initialImageCaption: topicItem.imageCaption,
      initialImageUrls: Array.isArray(topicItem.sourceImages) ? topicItem.sourceImages : undefined,
    }

    // Reset previous post state so old images/text never leak into the new post
    setEditingPostId(null)
    setMedia([])
    setContent('')
    setHtmlContent('')
    setSelectedTopicMeta(meta)
    setShowAIHelper(true)
    setContentPrompt(topicItem.writingPrompt)
    setTitle(newTitle)
    setDeepInvestigate(true)

    // Smooth scroll to top of editor area
    window.scrollTo({ top: 320, behavior: 'smooth' })
    toast(`🇸🇱 Capturing source photos & investigating: "${topicItem.title.slice(0, 42)}..."`, { duration: 4000 })

    await generateAIContent(topicItem.writingPrompt, newTitle, meta)
  }

  const handleLoadTopicToPrompt = (topicItem: any) => {
    const meta = {
      sourceUrl: topicItem.sourceUrl,
      sourceName: topicItem.source,
      topicTitle: topicItem.title,
      initialImageUrl: topicItem.imageUrl,
      initialImageCaption: topicItem.imageCaption,
      initialImageUrls: Array.isArray(topicItem.sourceImages) ? topicItem.sourceImages : undefined,
    }
    setEditingPostId(null)
    setMedia([])
    setContent('')
    setHtmlContent('')
    setSelectedTopicMeta(meta)
    setShowAIHelper(true)
    setContentPrompt(topicItem.writingPrompt)
    setTitle(topicItem.suggestedBlogTitle || topicItem.title)
    setDeepInvestigate(true)
    window.scrollTo({ top: 350, behavior: 'smooth' })
    toast.success('Topic loaded into AI Writer! Customize prompt or click Generate Complete Story.')
  }

  const generateAIContent = async (
    overridePrompt?: string | any,
    overrideTitle?: string,
    topicMeta?: {
      sourceUrl?: string
      sourceName?: string
      topicTitle?: string
      initialImageUrl?: string
      initialImageCaption?: string
      initialImageUrls?: Array<{ url: string; caption?: string }>
    }
  ) => {
    const promptStr = typeof overridePrompt === 'string' ? overridePrompt : ''
    const rawPrompt = (promptStr || contentPrompt || title).trim()
    if (!rawPrompt) {
      toast.error('Please provide a topic or title first')
      return
    }

    setGeneratingContent(true)
    const topic = rawPrompt
    const activeMeta = topicMeta || selectedTopicMeta || undefined
    const cleanSubject = cleanPromptSubject(topic, activeMeta?.topicTitle || overrideTitle)
    const prevStyle =
      lastGeneratedStyleId ||
      (typeof window !== 'undefined' ? localStorage.getItem('blog_last_ai_style') || '' : '')

    // Clear previous AI media before generating fresh images for this specific post
    if (!editingPostId) {
      setMedia([])
    }

    if (overrideTitle && typeof overrideTitle === 'string') {
      setTitle(overrideTitle)
    }

    try {
      setAiProgressMessage('🔍 Gathering multi-photo source evidence & writing longform feature...')
      try {
        const response = await fetch('/api/admin/blog/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic,
            sourceUrl: activeMeta?.sourceUrl,
            sourceName: activeMeta?.sourceName,
            topicTitle: activeMeta?.topicTitle,
            initialImageUrl: activeMeta?.initialImageUrl,
            initialImageCaption: activeMeta?.initialImageCaption,
            initialImageUrls: activeMeta?.initialImageUrls,
            previousStyleId: prevStyle || undefined,
            includeImages: true,
            includeSources: true,
          }),
        })

        if (response.status === 401) {
          toast.error('Admin session expired — please log in again to generate AI stories.')
          return
        }

        if (response.ok) {
          const data = await response.json()
          if (data.success && data.content) {
            setContent(data.content)
            setHtmlContent(data.content)
            resetHtmlHistory(data.content)
            // Switch to HTML Preview so ReactQuill does not strip <figure>, <figcaption>, or .sources-card
            setEditorMode('html')

            if (data.styleId) {
              setLastGeneratedStyleId(data.styleId)
              try {
                localStorage.setItem('blog_last_ai_style', data.styleId)
              } catch {}
            }

            // Always use this generated post's title when generating from a new prompt
            if (data.title && (!editingPostId || !title.trim() || Boolean(promptStr || contentPrompt.trim()))) {
              setTitle(data.title)
            }

            // REPLACE media gallery with ONLY this post's captured source photos (never keep old post's photos)
            setMedia(Array.isArray(data.media) ? data.media : [])

            const styleBadge = data.styleName ? ` (${data.styleName})` : ''
            toast.success(
              `✨ Story generated${styleBadge}! ${data.media?.length || 0} source photo(s) & ${data.sources?.length || 0} reference link(s).`,
              { duration: 6000 }
            )
            setShowAIHelper(false)
            setContentPrompt('')
            setSelectedTopicMeta(null)
            return
          }
        }
      } catch (investigateErr) {
        console.warn('[AI Generator] Deep investigation endpoint error, using proxy fallback:', investigateErr)
      }

      // Fallback: Direct proxy generation preserving style variety, deep length, Storyline images & end-only BridgeTech commentary
      setAiProgressMessage('✍️ Writing longform journalistic story...')
      const GROQ_PROXY_URL = '/api/groq'

      const response = await fetch(GROQ_PROXY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: `You are a Senior Technology Investigative Journalist writing longform features for itservicesfreetown.com in Freetown, Sierra Leone.
Write deeply reported, substantive articles (1,400 to 2,000+ words) with varied structure and fresh narrative voice.
CRITICAL INSTRUCTIONS:
- Write the ENTIRE story from introduction to conclusion thoroughly; never summarize briefly or truncate.
- NEVER copy, quote, or include the editorial prompt instructions anywhere in the output.
- STRICT BRIDGETECH PLACEMENT: Do NOT mention BridgeTech IT Services, Jui Junction, or phone numbers in the intro or body sections. Add ONE closing <h2> commentary section for BridgeTech IT Services ONLY at the very last prose section immediately before the Sources card.
- Format with clean HTML: <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>, <u>, <blockquote>. No Markdown or duplicate body <h1>.`
            },
            {
              role: 'user',
              content: `SUBJECT: "${cleanSubject}"
EDITORIAL BRIEF (DO NOT INCLUDE THIS PROMPT TEXT IN THE ARTICLE): "${topic}"

Requirements:
- Comprehensive deep-dive: Write 1,400-2,000 words of rich, factual reporting across 5-6 detailed <h2> sections.
- Output ONLY valid HTML code (no markdown code fences).
- Mention BridgeTech IT Services (#1 Regent Highway, Jui Junction, Freetown | +232 33 399 391) ONLY in the final prose section immediately before sources.

Write the complete HTML article now:`
            }
          ],
          temperature: 0.78,
          max_tokens: 6000
        })
      })

      if (!response.ok) {
        throw new Error('Failed to generate content')
      }

      const data = await response.json()
      let generatedContent = data.choices[0]?.message?.content || ''

      if (generatedContent) {
        if (generatedContent.startsWith('```')) {
          generatedContent = generatedContent.replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/i, '')
        }

        // Deduce title from <h1> if empty, then remove duplicate body <h1>
        const hMatch = generatedContent.match(/<h1[^>]*>(.*?)<\/h1>/i)
        if (!title.trim() && hMatch) {
          setTitle(hMatch[1].replace(/<[^>]+>/g, '').trim())
        }
        generatedContent = generatedContent.replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '').trim()

        // Strip accidental literal prompt echo
        if (topic.length > 20) {
          const escapedPrompt = topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          generatedContent = generatedContent.replace(new RegExp(escapedPrompt, 'gi'), cleanSubject)
        }

        // Preserve Storyline Finder photo(s) & reference card in fallback too
        const fallbackPhotos = [
          ...(activeMeta?.initialImageUrl
            ? [{ url: activeMeta.initialImageUrl, caption: activeMeta.initialImageCaption || cleanSubject }]
            : []),
          ...(Array.isArray(activeMeta?.initialImageUrls) ? activeMeta.initialImageUrls : []),
        ].filter((item, index, arr) => item.url && arr.findIndex((x) => x.url === item.url) === index)

        if (fallbackPhotos.length > 0) {
          const safeAlt = cleanSubject.replace(/"/g, '&quot;')
          fallbackPhotos.slice(0, 3).reverse().forEach((img, rIdx) => {
            if (!generatedContent.includes(img.url)) {
              const cap = (img.caption || cleanSubject).replace(/"/g, '&quot;')
              const fig = `\n<figure class="my-8 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl">\n  <img src="${img.url}" alt="${safeAlt}" class="w-full h-auto object-cover max-h-[500px] rounded-t-2xl" loading="lazy" />\n  <figcaption class="p-4 text-xs text-slate-300 text-center italic bg-slate-950 border-t border-slate-800 leading-normal">📸 ${cap}</figcaption>\n</figure>\n`
              if (rIdx === fallbackPhotos.slice(0, 3).length - 1) {
                generatedContent = `${fig}${generatedContent}`
              } else {
                const firstH2 = generatedContent.search(/<h2[^>]*>/i)
                generatedContent = firstH2 !== -1
                  ? `${generatedContent.slice(0, firstH2)}${fig}${generatedContent.slice(firstH2)}`
                  : `${generatedContent}${fig}`
              }
            }
          })
          setMedia(
            fallbackPhotos.map((img, i) => ({
              id: `storyline-${i}-${Date.now()}`,
              type: 'image' as const,
              url: img.url,
              caption: img.caption || cleanSubject,
            }))
          )
        }

        if (activeMeta?.sourceUrl && !generatedContent.includes(activeMeta.sourceUrl)) {
          generatedContent += `\n\n<div class="sources-card my-8 p-6 rounded-2xl bg-slate-900/90 border border-slate-700 text-sm shadow-xl">\n  <h4 class="font-bold text-sky-400 text-base mb-3 flex items-center gap-2"><span>🔗</span> Sources &amp; Reference Links</h4>\n  <ul class="space-y-2.5 text-slate-300">\n    <li>• <strong>${activeMeta.sourceName || 'Verified Source'}:</strong> <a href="${activeMeta.sourceUrl}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:underline break-all ml-1">${cleanSubject}</a></li>\n  </ul>\n</div>`
        }

        setContent(generatedContent)
        setHtmlContent(generatedContent)
        resetHtmlHistory(generatedContent)
        setEditorMode('html')

        toast.success('AI content generated successfully!')
        setShowAIHelper(false)
        setContentPrompt('')
        setSelectedTopicMeta(null)
      } else {
        throw new Error('No content generated')
      }
    } catch (error: any) {
      console.error('Error generating content:', error)
      toast.error(error.message || 'Failed to generate content. Please try again.')
    } finally {
      setGeneratingContent(false)
      setAiProgressMessage('')
    }
  }

  const applyOgSelection = (items: MediaItem[], targetId: string): MediaItem[] => {
    const selected = items.find((item) => item.id === targetId && item.type === 'image')
    if (!selected) return items
    const updatedSelected: MediaItem = { ...selected, isOg: true }
    const rest = items
      .filter((item) => item.id !== targetId)
      .map((item) => ({ ...item, isOg: false }))
    return [updatedSelected, ...rest]
  }

  const addImageWithOgOption = (newMediaItem: MediaItem, makeOg: boolean) => {
    setMedia((prev) => {
      const next = [...prev, newMediaItem]
      const shouldPromote = makeOg || !prev.some((m) => m.type === 'image')
      return shouldPromote ? applyOgSelection(next, newMediaItem.id) : next
    })
  }

  const setAsOgImage = (mediaId: string) => {
    setMedia((prev) => applyOgSelection(prev, mediaId))
    toast.success('Set as OG share preview image!')
  }

  const compressImageToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const readRaw = () => {
        const reader = new FileReader()
        reader.onload = (ev) => resolve(ev.target?.result as string)
        reader.onerror = reject
        reader.readAsDataURL(file)
      }

      if (file.type === 'image/svg+xml' || typeof document === 'undefined') {
        readRaw()
        return
      }

      const objectUrl = URL.createObjectURL(file)
      const img = new window.Image()
      img.onload = () => {
        try {
          URL.revokeObjectURL(objectUrl)
          const attempts: Array<{ maxW: number; quality: number }> = [
            { maxW: 1200, quality: 0.84 },
            { maxW: 1000, quality: 0.74 },
            { maxW: 820, quality: 0.62 },
            { maxW: 680, quality: 0.5 },
          ]

          let bestDataUrl = ''
          for (const { maxW, quality } of attempts) {
            const scale = img.width > maxW ? maxW / img.width : 1
            const targetW = Math.max(1, Math.round(img.width * scale))
            const targetH = Math.max(1, Math.round(img.height * scale))
            const canvas = document.createElement('canvas')
            canvas.width = targetW
            canvas.height = targetH
            const ctx = canvas.getContext('2d')
            if (!ctx) {
              readRaw()
              return
            }
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, targetW, targetH)
            ctx.drawImage(img, 0, 0, targetW, targetH)
            bestDataUrl = canvas.toDataURL('image/jpeg', quality)
            if (bestDataUrl.length <= 36000) break
          }
          resolve(bestDataUrl)
        } catch {
          readRaw()
        }
      }
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        readRaw()
      }
      img.src = objectUrl
    })
  }

  const handleAddImageLink = () => {
    const trimmedUrl = imageUrlInput.trim()
    if (!trimmedUrl) {
      toast.error('Paste an image URL first')
      return
    }

    if (!trimmedUrl.startsWith('/')) {
      try {
        const parsed = new URL(trimmedUrl)
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          toast.error('Image URL must start with https://, http://, or /')
          return
        }
      } catch {
        toast.error('Invalid image URL')
        return
      }
    }

    const newMediaItem: MediaItem = {
      id: Date.now().toString() + Math.random(),
      type: 'image',
      url: trimmedUrl,
      caption: '',
      isOg: setNewImageAsOg,
    }

    addImageWithOgOption(newMediaItem, setNewImageAsOg)
    setImageUrlInput('')
    toast.success(
      setNewImageAsOg
        ? 'Image link added and set as OG share preview!'
        : 'Image link added!'
    )
  }

  const handleMediaUpload = (type: 'image' | 'video') => {
    const url = prompt(`Enter ${type} URL:`)
    if (!url) return

    // Validate URL
    if (!url.startsWith('/')) {
      try {
        new URL(url)
      } catch {
        toast.error('Invalid URL')
        return
      }
    }

    const newMediaItem: MediaItem = {
      id: Date.now().toString() + Math.random(),
      type,
      url: url.trim(),
      caption: '',
      ...(type === 'image' ? { isOg: setNewImageAsOg } : {}),
    }

    if (type === 'image') {
      addImageWithOgOption(newMediaItem, setNewImageAsOg)
      toast.success(
        setNewImageAsOg
          ? 'Image added and set as OG share preview!'
          : 'Image added successfully!'
      )
    } else {
      setMedia((prev) => [...prev, newMediaItem])
      toast.success('Video added successfully!')
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingMedia(true)
    const toastId = toast.loading(`Processing ${type} file...`)

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const dataUrl =
          type === 'image'
            ? await compressImageToDataUrl(file)
            : await new Promise<string>((resolve, reject) => {
                const reader = new FileReader()
                reader.onload = (ev) => resolve(ev.target?.result as string)
                reader.onerror = reject
                reader.readAsDataURL(file)
              })

        const promoteToOg = type === 'image' && setNewImageAsOg && i === 0
        const newMediaItem: MediaItem = {
          id: Date.now().toString() + Math.random(),
          type,
          url: dataUrl,
          caption: file.name,
          ...(type === 'image' ? { isOg: promoteToOg } : {}),
        }

        if (type === 'image') {
          addImageWithOgOption(newMediaItem, promoteToOg)
        } else {
          setMedia((prev) => [...prev, newMediaItem])
        }
      }
      toast.success(
        type === 'image' && setNewImageAsOg
          ? 'Image uploaded and set as OG share preview!'
          : `${type === 'image' ? 'Image' : 'Video'} added successfully!`,
        { id: toastId }
      )
    } catch (err) {
      console.error('File upload failed:', err)
      toast.error(`Failed to process ${type} file`, { id: toastId })
    } finally {
      setUploadingMedia(false)
      e.target.value = ''
    }
  }

  const removeMedia = (mediaId: string) => {
    setMedia(prev => prev.filter(item => item.id !== mediaId))
    toast.success('Media removed')
  }

  const updateMediaCaption = (mediaId: string, caption: string) => {
    setMedia(prev => prev.map(item => 
      item.id === mediaId ? { ...item, caption } : item
    ))
  }

  // Save HTML draft to localStorage and GitHub (accessible across devices)
  const saveDraft = async () => {
    if (!title && !content && !htmlContent) {
      toast.error('Nothing to save! Add some content first.')
      return
    }

    const draft = {
      title,
      content,
      htmlContent,
      author,
      media,
      timestamp: new Date().toISOString()
    }
    
    // Save to localStorage as backup
    localStorage.setItem('blog_draft', JSON.stringify(draft))
    
    // Save to GitHub Issues for cross-device access
    try {
      const draftTitle = `[DRAFT] ${title || 'Untitled Draft ' + new Date().toLocaleTimeString()}`
      const draftContent = `<!-- DRAFT DATA START
${JSON.stringify(draft, null, 2)}
DRAFT DATA END -->

${htmlContent || content || 'Empty draft'}`
      
      const result = await createBlogPost(draftTitle, draftContent, author, media.length > 0 ? media : undefined)
      
      if (result.success) {
        // Store the draft issue ID
        localStorage.setItem('blog_draft_issue_id', result.issueNumber?.toString() || '')
        toast.success('✅ Draft saved and synced to cloud! Access from any device.')
      } else {
        toast.error('Draft saved locally only. Check your internet connection.')
      }
    } catch (error) {
      console.error('Error syncing draft:', error)
      toast.error('Draft saved to this device only (no internet connection)')
    }
  }

  // Load draft from GitHub or localStorage
  const loadDraft = async () => {
    setLoadingPosts(true)
    
    try {
      // First, try to load from GitHub
      const posts = await fetchBlogPosts()
      const draftPosts = posts.filter(p => p.title.startsWith('[DRAFT]'))
      
      if (draftPosts.length > 0) {
        // Get the most recent draft
        const latestDraft = draftPosts[0]
        
        // Try to extract the JSON data from the content
        const jsonMatch = latestDraft.content.match(/<!-- DRAFT DATA START\n([\s\S]*?)\nDRAFT DATA END -->/)
        
        if (jsonMatch) {
          const draftData = JSON.parse(jsonMatch[1])
          setTitle(draftData.title?.replace('[DRAFT] ', '') || '')
          setContent(draftData.content || '')
          setHtmlContent(draftData.htmlContent || '')
          setAuthor(draftData.author || 'BridgeTech IT Services')
          setMedia(draftData.media || [])
          toast.success(`📂 Draft loaded from cloud (${new Date(draftData.timestamp).toLocaleString()})`)
          setLoadingPosts(false)
          return
        } else {
          // Fallback: use the post content directly
          setTitle(latestDraft.title.replace('[DRAFT] ', ''))
          setContent(latestDraft.content.replace(/<!-- DRAFT DATA START[\s\S]*?DRAFT DATA END -->/, '').trim())
          setHtmlContent(latestDraft.content.replace(/<!-- DRAFT DATA START[\s\S]*?DRAFT DATA END -->/, '').trim())
          setAuthor(latestDraft.author)
          setMedia(latestDraft.media || [])
          toast.success(`📂 Draft loaded from cloud`)
          setLoadingPosts(false)
          return
        }
      }
    } catch (error) {
      console.error('Error loading from GitHub:', error)
    }
    
    // Fallback to localStorage
    const savedDraft = localStorage.getItem('blog_draft')
    if (savedDraft) {
      const draft = JSON.parse(savedDraft)
      setTitle(draft.title?.replace('[DRAFT] ', '') || '')
      setContent(draft.content || '')
      setHtmlContent(draft.htmlContent || '')
      setAuthor(draft.author || 'BridgeTech IT Services')
      setMedia(draft.media || [])
      toast.success(`📂 Draft loaded from this device (${new Date(draft.timestamp).toLocaleString()})`)
    } else {
      toast.error('No saved draft found on this device or cloud')
    }
    
    setLoadingPosts(false)
  }

  // Download content as Word document
  const downloadAsWord = () => {
    const htmlToDownload = htmlContent || content
    
    // Create a complete HTML document for Word
    const wordDoc = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title || 'Blog Post'}</title>
  <style>
    body { font-family: 'Calibri', 'Arial', sans-serif; line-height: 1.6; margin: 2cm; }
    h1 { color: #040e40; font-size: 24pt; margin-bottom: 10pt; }
    h2 { color: #040e40; font-size: 18pt; margin-top: 15pt; margin-bottom: 8pt; }
    p { margin-bottom: 10pt; text-align: justify; }
    strong { font-weight: bold; }
    em { font-style: italic; }
  </style>
</head>
<body>
  <h1>${title || 'Untitled Blog Post'}</h1>
  <p><em>By ${author} • ${new Date().toLocaleDateString()}</em></p>
  <hr>
  ${htmlToDownload}
</body>
</html>
    `
    
    const blob = new Blob([wordDoc], { type: 'application/msword' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${(title || 'blog-post').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.doc`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success('Downloaded as Word document!')
  }

  // Download content as PDF (using print-to-PDF approach)
  const downloadAsPDF = () => {
    const htmlToDownload = htmlContent || content
    
    // Create a new window with the content
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast.error('Please allow pop-ups to download PDF')
      return
    }
    
    printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title || 'Blog Post'}</title>
  <style>
    @media print {
      @page { margin: 2cm; }
    }
    body { 
      font-family: 'Georgia', 'Times New Roman', serif; 
      line-height: 1.8; 
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }
    h1 { 
      color: #040e40; 
      font-size: 32px; 
      margin-bottom: 10px;
      border-bottom: 3px solid #ef4444;
      padding-bottom: 10px;
    }
    h2 { color: #040e40; font-size: 24px; margin-top: 25px; margin-bottom: 10px; }
    p { margin-bottom: 15px; text-align: justify; }
    img { max-width: 100%; height: auto; margin: 15px 0; }
    .metadata { color: #666; font-style: italic; margin-bottom: 20px; }
  </style>
</head>
<body>
  <h1>${title || 'Untitled Blog Post'}</h1>
  <div class="metadata">By ${author} • ${new Date().toLocaleDateString()}</div>
  ${htmlToDownload}
  <script>
    window.onload = function() {
      window.print();
      setTimeout(() => window.close(), 500);
    }
  </script>
</body>
</html>
    `)
    printWindow.document.close()
    toast.success('Opening print dialog for PDF download...')
  }

  const handleCancel = () => {
    if (title || content || media.length > 0) {
      if (confirm('Are you sure you want to discard this post?')) {
        router.push('/blog')
      }
    } else {
      router.push('/blog')
    }
  };

  if (!isAuthenticated) {
    return <AdminLoginForm
      isLoading={isLoading}
      handleLogin={handleLogin}
      password={password}
      setPassword={setPassword}
      showPasswordError={showPasswordError}
      setShowPasswordError={setShowPasswordError}
      router={router}
      authStep={authStep}
      setAuthStep={setAuthStep}
      handle2FASubmit={handle2FASubmit}
      twoFACode={twoFACode}
      setTwoFACode={setTwoFACode}
      twoFAMode={twoFAMode}
      twoFAMethod={twoFAMethod}
      setTwoFAMethod={setTwoFAMethod}
      twoFARecipient={twoFARecipient}
      twoFAError={twoFAError}
      twoFASubmitting={twoFASubmitting}
    />
  }

  return (
    <>
      <LoadingOverlay show={isLoading} />
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Idle Warning Banner */}
        {showIdleWarning && (
          <div className="bg-yellow-500 text-black px-6 py-3 rounded-lg mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <i className="fas fa-exclamation-triangle text-xl"></i>
              <span className="font-semibold">
                Your session will expire in {getRemainingTime()} seconds due to inactivity. Move your mouse to stay logged in.
              </span>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8 scroll-animate">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={handleCancel}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to Blog
            </button>
            <div className="flex gap-3 items-center">
              {lastAutoSaved && (
                <span className="text-xs text-gray-400 mr-2 hidden sm:inline">
                  Auto-saved {lastAutoSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              <button
                type="button"
                onClick={toggleManagePosts}
                className="flex items-center px-4 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              >
                <List className="w-4 h-4 mr-2" />
                {showManagePosts ? 'Hide' : 'Manage'} Posts
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center px-4 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Lock className="w-4 h-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold" style={{ color: '#040e40' }}>
            {editingPostId ? 'Edit Blog Post' : 'Create New Blog Post'}
          </h1>
          <p className="text-gray-600 mt-2">
            {editingPostId ? 'Update your published post' : 'Share tech tips and updates with your audience'}
          </p>
          {editingPostId && (
            <button
              onClick={handleCancelEdit}
              className="mt-4 flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Cancel & Create New Post
            </button>
          )}
        </div>

        {/* Manage Posts Section */}
        {showManagePosts && (
          <div className="mb-8 bg-white rounded-2xl shadow-lg p-6 scroll-animate">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
              <h2 className="text-2xl font-bold" style={{ color: '#040e40' }}>Manage Posts & Automated Drafts</h2>
              <button
                type="button"
                onClick={handleTriggerAutomationNow}
                disabled={runningAutomation}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-xl font-semibold shadow-sm transition-all disabled:opacity-50 text-xs sm:text-sm"
              >
                <Sparkles className="w-4 h-4" />
                {runningAutomation ? 'Scanning Feeds & Writing...' : '⚡ Run News Worker Now'}
              </button>
            </div>

            {/* AI Automated Tech News Drafts Section */}
            <div className="mb-8 p-5 bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-2xl shadow-md border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🤖</span>
                  <h3 className="text-lg font-bold text-sky-400">
                    Automated Tech News Drafts ({automatedDrafts.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={loadAutomatedDrafts}
                  disabled={loadingAutomatedDrafts}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAutomatedDrafts ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              <p className="text-xs text-slate-300 mb-4">
                Articles automatically harvested from tech news RSS feeds, scraped, and written by AI with strict anti-cliché journalism rules. All items stay in <strong>Draft</strong> until you review and publish them.
              </p>

              {loadingAutomatedDrafts ? (
                <div className="text-center py-6 text-slate-400 text-sm">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-400" />
                  Loading automated drafts...
                </div>
              ) : automatedDrafts.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-slate-800 rounded-xl bg-slate-900/50">
                  <p className="text-slate-400 text-sm">No pending automated drafts.</p>
                  <p className="text-slate-500 text-xs mt-1">
                    The background worker runs every 24h via Vercel Cron. You can also click <strong>&quot;Run News Worker Now&quot;</strong> above to scan feeds immediately.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {automatedDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-sky-500/50 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                              {draft.sourceFeed || 'Tech Feed'}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              🔒 Draft (Unpublished)
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(draft.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="font-bold text-white text-base">
                            {draft.h1Title || draft.title}
                          </h4>
                          {draft.metaDescription && (
                            <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                              {draft.metaDescription}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleLoadAutomatedDraft(draft)}
                            className="px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                          >
                            📂 Load & Review
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAutomatedDraft(draft.id)}
                            className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 rounded-lg transition-colors"
                            title="Discard draft"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {draft.editorNotes && (
                        <div className="mt-3 p-2.5 rounded-lg bg-slate-900/80 border border-slate-700/80 text-xs">
                          <span className="font-semibold text-amber-400">💡 Notes for Human Editor:</span>{' '}
                          <span className="text-slate-300">{draft.editorNotes}</span>
                        </div>
                      )}

                      {draft.sourceUrl && (
                        <div className="mt-2 text-[11px]">
                          <a
                            href={draft.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sky-400 hover:underline"
                          >
                            🔗 View original source article &rarr;
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {loadingPosts ? (
              <div className="text-center py-8">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-red-600 mb-2" />
                <p className="text-gray-600">Loading posts...</p>
              </div>
            ) : existingPosts.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No posts found</p>
            ) : (
              <div className="space-y-6">
                {/* Draft Posts Section */}
                {existingPosts.filter(p => p.title.startsWith('[DRAFT]')).length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-orange-600 mb-3 flex items-center gap-2">
                      📝 Drafts ({existingPosts.filter(p => p.title.startsWith('[DRAFT]')).length})
                    </h3>
                    <div className="space-y-4">
                      {existingPosts.filter(p => p.title.startsWith('[DRAFT]')).map((post) => (
                        <div key={post.id} className="flex items-center justify-between p-4 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors border-l-4 border-orange-500">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{post.title.replace('[DRAFT] ', '')}</h3>
                            <p className="text-sm text-gray-600 mt-1">
                              By {post.author} • {post.date}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <button
                              onClick={async () => {
                                // Load this specific draft
                                const jsonMatch = post.content.match(/<!-- DRAFT DATA START\n([\s\S]*?)\nDRAFT DATA END -->/)
                                if (jsonMatch) {
                                  const draftData = JSON.parse(jsonMatch[1])
                                  setTitle(draftData.title?.replace('[DRAFT] ', '') || '')
                                  setContent(draftData.content || '')
                                  setHtmlContent(draftData.htmlContent || '')
                                  setAuthor(draftData.author || 'BridgeTech IT Services')
                                  setMedia(draftData.media || [])
                                  toast.success('Draft loaded!')
                                  window.scrollTo({ top: 0, behavior: 'smooth' })
                                } else {
                                  handleEditPost(post)
                                }
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg transition-colors"
                            >
                              📂 Load
                            </button>
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Published Posts Section */}
                {existingPosts.filter(p => !p.title.startsWith('[DRAFT]')).length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-green-600 mb-3 flex items-center gap-2">
                      ✅ Published ({existingPosts.filter(p => !p.title.startsWith('[DRAFT]')).length})
                    </h3>
                    <div className="space-y-4">
                      {existingPosts.filter(p => !p.title.startsWith('[DRAFT]')).map((post) => (
                        <div key={post.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{post.title}</h3>
                            <p className="text-sm text-gray-600 mt-1">
                              By {post.author} • {post.date} • {post.likes} likes
                            </p>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <button
                              onClick={() => handleEditPost(post)}
                              className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                            >
                              <Edit className="w-4 h-4" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Form */}
        {!preview ? (
          <form onSubmit={handleSubmit} className="space-y-6 scroll-animate" data-no-analytics="true">
            {/* Author */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Author Name
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                placeholder="Your name or company name"
                required
              />
            </div>

            {/* Title */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Post Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all text-2xl font-bold"
                placeholder="Enter an engaging title..."
                required
              />
            </div>

            {/* Content */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-semibold text-gray-700">
                  Post Content
                </label>
                <div className="flex items-center gap-3">
                  {/* Editor Mode Toggle */}
                  <div className="flex items-center bg-gray-100 rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (editorMode === 'html') {
                          setContent(htmlContent)
                        }
                        setEditorMode('rich')
                      }}
                      className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                        editorMode === 'rich' 
                          ? 'bg-white text-red-600 shadow-sm' 
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      📝 Rich Text
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHtmlContent(content)
                        recordHtmlSnapshot(content, true)
                        setEditorMode('html')
                      }}
                      className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                        editorMode === 'html' 
                          ? 'bg-white text-[#040e40] shadow-sm' 
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      👁️ HTML Preview
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !showSLNewsFinder
                        setShowSLNewsFinder(next)
                        if (next && !slNewsLoaded) {
                          loadSierraLeoneTechNews()
                        }
                      }}
                      className="flex items-center px-3 py-1.5 text-sm font-semibold rounded-lg transition-all duration-300 hover:scale-105 border border-emerald-400/60 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
                    >
                      <span className="mr-1.5 text-base leading-none">🇸🇱</span>
                      {showSLNewsFinder ? 'Hide SL News' : 'Find SL Tech News'}
                      {slNewsTopics.length > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.2 bg-emerald-800 text-white font-bold rounded-full text-[10px]">
                          {slNewsTopics.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowAIHelper(!showAIHelper)}
                      className="flex items-center px-3 py-1.5 text-sm font-medium rounded-lg transition-all duration-300 hover:scale-105"
                      style={{ 
                        background: showAIHelper ? 'linear-gradient(135deg, #9333ea 0%, #7c3aed 100%)' : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                        color: 'white'
                      }}
                    >
                      <Sparkles className="w-4 h-4 mr-1" />
                      {showAIHelper ? 'Hide AI Helper' : 'AI Writer'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Sierra Leone Tech News & Storyline Finder Section */}
              {showSLNewsFinder && (
                <div className="mb-6 p-4 sm:p-6 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950 text-white rounded-2xl border-2 border-emerald-500/50 shadow-2xl transition-all">
                  {/* Finder Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-emerald-800/40">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">🇸🇱</span>
                        <h3 className="font-extrabold text-base sm:text-lg text-emerald-400 flex items-center gap-2">
                          Sierra Leone Tech News & Storyline Finder
                          <span className="text-[11px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-semibold">
                            Live & Curated
                          </span>
                        </h3>
                      </div>
                      <p className="text-xs text-slate-300 max-w-2xl">
                        Discover breaking tech news, MoCTI government policies, 4G/5G fiber expansion, fintech (Orange Money & Afrimoney), and hardware assembly deals in Sierra Leone. Click <strong>&quot;Write Story with AI&quot;</strong> to instantly investigate and write a complete blog post!
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => loadSierraLeoneTechNews(slNewsSearch, slNewsCategory, true)}
                        disabled={loadingSlNews}
                        className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingSlNews ? 'animate-spin' : ''}`} />
                        {loadingSlNews ? 'Scanning...' : 'Refresh Live News'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSLNewsFinder(false)}
                        className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
                        title="Close Finder"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Search & Category Filter Bar */}
                  <div className="space-y-3 mb-5">
                    {/* Search Input */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-emerald-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={slNewsSearch}
                        onChange={(e) => setSlNewsSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            loadSierraLeoneTechNews(e.currentTarget.value, slNewsCategory, true)
                          }
                        }}
                        placeholder="Add a topic to search for a new story (e.g., 'Starlink', 'Android FRP', 'Cybersecurity', 'MoCTI')..."
                        className="w-full pl-10 pr-24 py-2 bg-slate-800/90 border border-emerald-500/30 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 transition-all"
                      />
                      <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
                        {slNewsSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setSlNewsSearch('')
                              loadSierraLeoneTechNews('', slNewsCategory, false, true)
                            }}
                            className="text-xs text-slate-400 hover:text-white px-1.5 py-1"
                          >
                            Clear
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => loadSierraLeoneTechNews(slNewsSearch, slNewsCategory, true)}
                          className="text-xs bg-emerald-600/80 hover:bg-emerald-500 text-white font-medium px-2.5 py-1 rounded-lg transition-colors"
                        >
                          Search
                        </button>
                      </div>
                    </div>

                    {/* Category Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin text-xs">
                      {[
                        'All Categories',
                        'Digital Governance & MoCTI',
                        'Hardware & Assembly',
                        'Telecom & 4G/5G',
                        'FinTech & Payments',
                        'Cybersecurity & Enterprise',
                        'Green Tech & Power',
                        'Startups & Youth STEM',
                      ].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSlNewsCategory(cat)
                            loadSierraLeoneTechNews(slNewsSearch, cat)
                          }}
                          className={`whitespace-nowrap px-3 py-1 rounded-lg font-medium transition-all ${
                            slNewsCategory === cat
                              ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                              : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Content / Cards Grid */}
                  {loadingSlNews ? (
                    <div className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-400 mb-2" />
                      <p className="text-sm font-medium text-slate-300">Scanning Sierra Leone tech news & MoCTI dossiers...</p>
                      <p className="text-xs text-slate-500 mt-1">Checking live Google News RSS and verified national tech reports</p>
                    </div>
                  ) : slNewsTopics.length === 0 ? (
                    <div className="py-8 px-4 text-center border border-dashed border-emerald-900/50 rounded-xl bg-slate-900/40 space-y-2">
                      <p className="text-white font-bold text-sm">
                        {slNewsMessage || (slNewsSearch ? `No new story found for "${slNewsSearch}".` : 'No new story found.')}
                      </p>
                      <p className="text-slate-400 text-xs">
                        Already-published stories are automatically excluded from results.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSlNewsSearch('')
                            setSlNewsCategory('All Categories')
                            loadSierraLeoneTechNews('', 'All Categories', false, true)
                          }}
                          className="text-xs text-emerald-400 hover:underline font-semibold"
                        >
                          Browse unpublished curated topics
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[580px] overflow-y-auto pr-1">
                      {slNewsTopics.map((topic) => (
                        <div
                          key={topic.id}
                          className="flex flex-col justify-between p-4 bg-slate-800/80 border border-slate-700 hover:border-emerald-500/60 rounded-xl transition-all shadow-sm group hover:bg-slate-800"
                        >
                          <div>
                            {/* Category & Source Header */}
                            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                {topic.category}
                              </span>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                <span className="truncate max-w-[140px] font-medium text-slate-300">{topic.source}</span>
                                <span>•</span>
                                <span>{topic.pubDate}</span>
                              </div>
                            </div>

                            {/* Title */}
                            <h4 className="font-bold text-white text-sm sm:text-base leading-snug mb-2 group-hover:text-emerald-300 transition-colors">
                              {topic.title}
                            </h4>

                            {/* Source Photo Preview */}
                            {topic.imageUrl && (
                              <div className="relative mb-2.5 rounded-lg overflow-hidden border border-slate-700/70 bg-slate-900">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={topic.imageUrl}
                                  alt={topic.title}
                                  className="w-full h-32 object-cover"
                                  loading="lazy"
                                  onError={(e) => {
                                    ;(e.currentTarget.parentElement as HTMLElement).style.display = 'none'
                                  }}
                                />
                                {Array.isArray(topic.sourceImages) && topic.sourceImages.length > 0 && (
                                  <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-slate-950/85 border border-emerald-500/40 text-[10px] font-semibold text-emerald-300">
                                    📸 {topic.sourceImages.length} source photo{topic.sourceImages.length > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Summary */}
                            <p className="text-xs text-slate-300 leading-relaxed mb-3 line-clamp-3">
                              {topic.summary}
                            </p>

                            {/* Suggested Angle */}
                            {topic.suggestedAngle && (
                              <div className="mb-3 p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-[11px] text-emerald-200">
                                <strong className="text-emerald-400">💡 Suggested Angle:</strong> {topic.suggestedAngle}
                              </div>
                            )}
                          </div>

                          {/* Actions Footer */}
                          <div className="pt-3 border-t border-slate-700/60 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleWriteStoryFromTopic(topic)}
                                disabled={generatingContent}
                                className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-sm flex items-center gap-1 hover:scale-[1.02] disabled:opacity-50"
                                title="Investigate this topic and write a full story with AI"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                                Write Story with AI
                              </button>
                              <button
                                type="button"
                                onClick={() => handleLoadTopicToPrompt(topic)}
                                className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs rounded-lg transition-colors flex items-center gap-1"
                                title="Copy topic and prompt into AI Writer box"
                              >
                                Use as Prompt
                              </button>
                            </div>

                            {topic.sourceUrl && (
                              <a
                                href={topic.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-1 flex-shrink-0"
                                title="Open original news article"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Source
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AI Content Generator */}
              {showAIHelper && (
                <div className="mb-4 p-4 sm:p-5 bg-gradient-to-r from-red-50 via-white to-purple-50 rounded-xl border-2 border-purple-200 shadow-md">
                  <div className="flex items-start space-x-3 mb-3">
                    <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                          AI Investigative Blog & Story Writer
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">4000+ Tokens Full Stories</span>
                        </h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        Enter any topic, news development, or repair guide. The AI will thoroughly investigate the story, gather real press photos from the web, cite official sources, and write a complete, beautifully structured article.
                      </p>

                      <textarea
                        value={contentPrompt}
                        onChange={(e) => setContentPrompt(e.target.value)}
                        placeholder="E.g., 'Investigate and write a story about the 21.9 million dollar project signed in Freetown' or 'How to protect laptops from tropical humidity in Sierra Leone'..."
                        rows={3}
                        className="w-full px-4 py-2.5 border-2 border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent mb-2.5 text-sm transition-all"
                        disabled={generatingContent}
                      />

                      {selectedTopicMeta?.initialImageUrl && (
                        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-2.5 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={selectedTopicMeta.initialImageUrl}
                              alt={selectedTopicMeta.topicTitle || 'Linked Storyline Photo'}
                              className="h-10 w-16 rounded-lg object-cover border border-emerald-300 flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-emerald-900 truncate">
                                Linked Storyline Photo: {selectedTopicMeta.topicTitle || 'Selected Storyline'}
                              </p>
                              <p className="text-[11px] text-emerald-700 truncate">
                                This exact photo will be attached as the primary post image.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedTopicMeta(null)}
                            className="text-emerald-700 hover:text-emerald-950 p-1 rounded flex-shrink-0"
                            title="Unlink Storyline photo & source"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Deep Investigation Checkbox */}
                      <label className="flex items-center space-x-2.5 text-xs sm:text-sm text-gray-700 font-medium mb-3 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={deepInvestigate}
                          onChange={(e) => setDeepInvestigate(e.target.checked)}
                          className="w-4 h-4 text-purple-600 rounded border-gray-300 focus:ring-purple-500 cursor-pointer"
                          disabled={generatingContent}
                        />
                        <span>
                          🔍 <strong>Deep Investigation & Real Media:</strong> Search web for verified facts, embed real press photographs, and include official citations & links.
                        </span>
                      </label>

                      {/* Quick Prompt Suggestion Chips */}
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
                            💡 Quick Investigation Topics:
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowSLNewsFinder(true)
                              if (!slNewsLoaded) loadSierraLeoneTechNews()
                            }}
                            className="text-xs text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md font-medium inline-flex items-center gap-1 transition-colors"
                          >
                            <span>🇸🇱</span>
                            <span>Browse Sierra Leone Tech News Topics &raquo;</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            {
                              label: "🇸🇱 $21.9M Mobile Assembly Project (MoCTI & Unique Group)",
                              prompt: "Investigate and write a comprehensive feature story about the 21.9 million dollar mobile phone and electronics assembly MoU signed in Freetown between Sierra Leone's ICT Ministry and Unique Group Company Ltd."
                            },
                            {
                              label: "⚡ Why Device Repair Skills Drive Digital Economy",
                              prompt: "How local electronics assembly and professional motherboard repair facilities in Freetown create high-paying technical jobs for Sierra Leonean youth."
                            },
                            {
                              label: "📱 5 Signs Your Smartphone Screen Needs Replacement",
                              prompt: "5 critical warning signs that your smartphone screen or digitizer needs professional replacement before causing permanent display failure."
                            },
                            {
                              label: "🛡️ Protecting Laptops & Electronics in Freetown's Climate",
                              prompt: "The ultimate guide to protecting laptops, desktop computers, and smartphones from salt air, humidity, and power fluctuations in Freetown."
                            }
                          ].map((chip, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setSelectedTopicMeta(null)
                                setContentPrompt(chip.prompt)
                              }}
                              className="text-xs bg-white hover:bg-purple-50 text-gray-700 hover:text-purple-700 px-2.5 py-1 rounded-lg border border-gray-200 hover:border-purple-300 transition-all text-left"
                            >
                              {chip.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Progress Notification */}
                      {generatingContent && (
                        <div className="mb-3 p-3 bg-purple-50 border border-purple-200 rounded-lg flex items-center gap-2 text-xs text-purple-800 animate-pulse">
                          <RefreshCw className="w-4 h-4 animate-spin text-purple-600 flex-shrink-0" />
                          <span>{aiProgressMessage || 'Investigating live facts, gathering real images, and generating complete story...'}</span>
                        </div>
                      )}

                      <div className="flex space-x-2">
                        <button
                          type="button"
                          onClick={() => generateAIContent()}
                          disabled={generatingContent}
                          className="flex-1 flex items-center justify-center px-4 py-2.5 rounded-xl font-semibold text-white transition-all duration-300 hover:scale-[1.02] shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)' }}
                        >
                          {generatingContent ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              Investigating & Generating Story...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 mr-2" />
                              Generate Complete Story
                            </>
                          )}
                        </button>
                        {content && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Clear the current editor content?')) {
                                setContent('');
                                setHtmlContent('');
                              }
                            }}
                            className="px-4 py-2.5 rounded-xl font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-all duration-300"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Editor Toolbar Utility Bar (Undo/Redo, Snippets, Word Count, Expand) */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleEditorUndo}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                    title="Undo (Ctrl/Cmd + Z)"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleEditorRedo}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                    title="Redo (Ctrl/Cmd + Y or Cmd + Shift + Z)"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    Redo
                  </button>
                  <span className="mx-1 h-4 w-px bg-slate-300" />
                  <button
                    type="button"
                    onClick={() => handleInsertSnippet('callout')}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 font-medium text-sky-800 hover:bg-sky-100 transition-colors"
                    title="Insert highlighted key-takeaway box"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Callout Box
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertSnippet('table')}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-800 hover:bg-indigo-100 transition-colors"
                    title="Insert comparison table"
                  >
                    <Table className="w-3.5 h-3.5" />
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertSnippet('quote')}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800 hover:bg-amber-100 transition-colors"
                    title="Insert blockquote"
                  >
                    <Quote className="w-3.5 h-3.5" />
                    Quote
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertSnippet('divider')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                    title="Insert horizontal divider"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    Divider
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-slate-600">
                  <span className="rounded-md bg-white border border-slate-200 px-2 py-1 font-medium">
                    {editorWordCount.toLocaleString()} words • {editorCharCount.toLocaleString()} chars • ~{editorReadMins} min read
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditorExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                    title={editorExpanded ? 'Compact editor height' : 'Expand writing area'}
                  >
                    {editorExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    {editorExpanded ? 'Compact' : 'Expand'}
                  </button>
                </div>
              </div>

              {/* Rich Text Editor (Default Mode) */}
              {editorMode === 'rich' && (
                <>
                  <div className="quill-wrapper">
                    <ReactQuill
                      forwardedRef={quillRef}
                      theme="snow"
                      value={content}
                      onChange={setContent}
                      modules={quillModules}
                      formats={quillFormats}
                      placeholder="Write your blog post content here...

Tips:
- Pick professional fonts & text sizes (12px–36px) from the toolbar
- Use Undo / Redo anytime or press Ctrl/Cmd + Z
- Insert Callout Boxes, Tables, Quotes, or switch to HTML Preview"
                      style={{ height: editorExpanded ? '660px' : '460px', marginBottom: '54px' }}
                    />
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    💡 Tip: Select text to change font family or size (12px–36px), or use AI Writer to draft deep multi-photo features.
                  </p>
                </>
              )}

              {/* HTML Preview Mode (Split Screen) */}
              {editorMode === 'html' && (
                <div className="border-2 border-gray-200 rounded-xl overflow-hidden">
                  {/* Preview Header */}
                  <div className="bg-gray-50 px-4 py-3 border-b-2 border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                      </div>
                      <span className="text-sm font-medium text-gray-600 ml-2">HTML Preview</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={saveDraft}
                        className="px-3 py-1 text-xs font-medium text-green-600 hover:bg-green-50 rounded transition-colors flex items-center gap-1"
                      >
                        💾 Save Draft
                      </button>
                      <button
                        type="button"
                        onClick={loadDraft}
                        className="px-3 py-1 text-xs font-medium text-[#040e40] hover:bg-gray-100 rounded transition-colors flex items-center gap-1"
                      >
                        📂 Load Draft
                      </button>
                      <button
                        type="button"
                        onClick={downloadAsWord}
                        className="px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded transition-colors flex items-center gap-1"
                      >
                        📄 Word
                      </button>
                      <button
                        type="button"
                        onClick={downloadAsPDF}
                        className="px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded transition-colors flex items-center gap-1"
                      >
                        📑 PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(htmlContent)
                          toast.success('HTML copied to clipboard!')
                        }}
                        className="px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        📋 Copy HTML
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const preview = document.getElementById('html-preview-content')
                          if (preview) {
                            navigator.clipboard.writeText(preview.innerText)
                            toast.success('Plain text copied to clipboard!')
                          }
                        }}
                        className="px-3 py-1 text-xs font-medium text-[#040e40] hover:bg-gray-100 rounded transition-colors"
                      >
                        📋 Copy Text
                      </button>
                    </div>
                  </div>

                  {/* Split View Container */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-gray-200">
                    {/* HTML Source Pane */}
                    <div className="p-4 bg-gray-50">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                          <span>📄</span> HTML Source
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setContent(htmlContent)
                            toast.success('Applied HTML changes!')
                          }}
                          className="px-3 py-1 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                        >
                          ✓ Apply Changes
                        </button>
                      </div>
                      <textarea
                        ref={htmlTextareaRef}
                        value={htmlContent}
                        onChange={(e) => handleHtmlSourceChange(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
                            e.preventDefault()
                            if (e.shiftKey) {
                              handleEditorRedo()
                            } else {
                              handleEditorUndo()
                            }
                          } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
                            e.preventDefault()
                            handleEditorRedo()
                          }
                        }}
                        className={`w-full ${editorExpanded ? 'h-[660px]' : 'h-[500px]'} p-4 font-mono text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-y bg-white`}
                        style={{ whiteSpace: 'pre-wrap' }}
                        placeholder="Paste your HTML content here..."
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        💡 Edit HTML directly (supports Undo/Redo via Ctrl/Cmd+Z &amp; Ctrl/Cmd+Y) and click &quot;Apply Changes&quot; to sync
                      </p>
                    </div>

                    {/* Live Preview Pane */}
                    <div className="p-4 bg-white">
                      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <span>👁️</span> Live Preview
                      </h3>
                      <div 
                        id="html-preview-content"
                        className="prose prose-sm max-w-none h-[500px] overflow-y-auto p-4 border border-gray-200 rounded-lg"
                        dangerouslySetInnerHTML={{ __html: htmlContent || '<p class="text-gray-400 italic">Preview will appear here...</p>' }}
                        style={{
                          fontSize: '16px',
                          lineHeight: '1.8',
                          whiteSpace: 'normal'
                        }}
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        👁️ This is how your content will look when published
                      </p>
                    </div>
                  </div>

                  {/* Quick Tips */}
                  <div className="bg-red-50 px-4 py-3 border-t-2 border-red-200">
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <span className="text-red-600 mt-0.5">💡</span>
                        <div className="text-sm text-[#040e40]">
                          <strong>HTML Tips:</strong> Use <code className="bg-red-100 px-1 rounded">&lt;h2&gt;</code> for headers, 
                          <code className="bg-red-100 px-1 rounded mx-1">&lt;p&gt;</code> for paragraphs, 
                          <code className="bg-red-100 px-1 rounded mx-1">&lt;strong&gt;</code> for bold, 
                          <code className="bg-red-100 px-1 rounded mx-1">&lt;ul&gt;</code> for lists
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-green-600 mt-0.5">💾</span>
                        <div className="text-sm text-green-900">
                          <strong>Save Draft:</strong> Saves your work to browser storage and syncs to cloud. Access from any device!
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-[#040e40] mt-0.5">📥</span>
                        <div className="text-sm text-[#040e40]">
                          <strong>Download:</strong> Export as Word (.doc) for editing in Microsoft Word, or save as PDF for sharing
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Media Upload */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-4">
                Photos & Videos (Optional)
              </label>
              
              {/* Add Media Buttons */}
              {/* Free Stock Photo Resources */}
              <div className="bg-gradient-to-r from-red-50 to-gray-50 rounded-xl p-4 mb-6 border-2 border-red-100">
                <h4 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                  📸 Free Quality Images
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  <a 
                    href="https://unsplash.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-white hover:bg-red-50 text-red-600 font-semibold rounded-lg transition-all hover:shadow-md text-center"
                  >
                    🎨 Unsplash
                  </a>
                  <a 
                    href="https://www.pexels.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-white hover:bg-green-50 text-green-600 font-semibold rounded-lg transition-all hover:shadow-md text-center"
                  >
                    📷 Pexels
                  </a>
                  <a 
                    href="https://pixabay.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-white hover:bg-gray-100 text-[#040e40] font-semibold rounded-lg transition-all hover:shadow-md text-center"
                  >
                    🖼️ Pixabay
                  </a>
                  <a 
                    href="https://www.freepik.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-white hover:bg-red-50 text-red-600 font-semibold rounded-lg transition-all hover:shadow-md text-center"
                  >
                    ✨ Freepik
                  </a>
                  <a 
                    href="https://stocksnap.io" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-white hover:bg-gray-100 text-[#040e40] font-semibold rounded-lg transition-all hover:shadow-md text-center"
                  >
                    📸 StockSnap
                  </a>
                  <a 
                    href="https://burst.shopify.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-white hover:bg-orange-50 text-orange-600 font-semibold rounded-lg transition-all hover:shadow-md text-center"
                  >
                    🛍️ Burst
                  </a>
                </div>
                <p className="text-xs text-gray-600 mt-3">
                  💡 All sources offer free, high-quality images. Copy the image URL and paste below.
                </p>
              </div>

              <div className="mb-4 rounded-xl border-2 border-emerald-200 bg-emerald-50/70 p-4">
                <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold text-emerald-950">
                  <input
                    type="checkbox"
                    checked={setNewImageAsOg}
                    onChange={(e) => setSetNewImageAsOg(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    Use newly added image (Upload or Image Link) as the{' '}
                    <span className="font-extrabold text-emerald-700">OG Share Image</span> when
                    sharing this post link
                  </span>
                </label>

                <div className="mt-3 flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddImageLink()
                      }
                    }}
                    placeholder="Paste image link (https://...) to add & set as OG share preview"
                    className="flex-1 rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-gray-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    disabled={uploadingMedia}
                  />
                  <button
                    type="button"
                    onClick={handleAddImageLink}
                    disabled={uploadingMedia}
                    className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <ImageIcon className="w-4 h-4 mr-1.5" />
                    Add Image Link
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                <label className="flex items-center justify-center px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold cursor-pointer transition-all duration-300 shadow-sm text-xs">
                  <Video className="w-4 h-4 mr-2" />
                  Upload Video File
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => handleFileUpload(e, 'video')}
                    className="hidden"
                    disabled={uploadingMedia}
                  />
                </label>

                <label className="flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold cursor-pointer transition-all duration-300 shadow-sm text-xs">
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Upload Image File
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'image')}
                    className="hidden"
                    disabled={uploadingMedia}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleMediaUpload('video')}
                  className="flex items-center justify-center px-4 py-3 bg-purple-50 text-purple-600 rounded-xl font-semibold hover:bg-purple-100 transition-all duration-300 text-xs border border-purple-200"
                  disabled={uploadingMedia}
                >
                  <Video className="w-4 h-4 mr-2" />
                  Video URL
                </button>

                <button
                  type="button"
                  onClick={() => handleMediaUpload('image')}
                  className="flex items-center justify-center px-4 py-3 bg-blue-50 text-blue-600 rounded-xl font-semibold hover:bg-blue-100 transition-all duration-300 text-xs border border-blue-200"
                  disabled={uploadingMedia}
                >
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Quick URL Prompt
                </button>
              </div>
              
              <p className="text-xs text-gray-500 mb-4">🎥 Upload images/videos or paste image links. Click <strong>Set as OG Image</strong> on any photo card to choose the exact preview image shown on WhatsApp, Facebook &amp; X.</p>

              {/* Media Preview */}
              {(() => {
                const activeOgId =
                  media.find((m) => m.type === 'image' && m.isOg)?.id ||
                  media.find((m) => m.type === 'image')?.id
                const activeOgItem = media.find((m) => m.id === activeOgId)
                const bodySrcMatches = Array.from(
                  (editorMode === 'html' ? htmlContent : content).matchAll(/<img[^>]+src=["']([^"']+)["']/gi)
                )
                  .map((m) => decodeHtmlEntities(m[1]).trim())
                  .filter((src, idx, arr) => Boolean(src) && arr.indexOf(src) === idx)
                const unlinkedBodyImages = bodySrcMatches.filter(
                  (src) => !media.some((m) => decodeHtmlEntities(m.url || '').trim() === src)
                )

                return (
                  <>
                    {media.length > 0 && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm text-gray-700 font-semibold">Added Media ({media.length})</p>
                          {activeOgItem && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                              <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                              OG Share Image Active
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {media.map((item) => {
                            const isActiveOg = item.type === 'image' && item.id === activeOgId
                            return (
                              <div
                                key={item.id}
                                className={`relative rounded-xl overflow-hidden border-2 transition-all ${
                                  isActiveOg
                                    ? 'border-emerald-500 bg-emerald-50/40 shadow-md'
                                    : 'border-gray-200 bg-gray-50'
                                }`}
                              >
                                {item.type === 'image' ? (
                                  <img
                                    src={item.url}
                                    alt="Preview"
                                    className="w-full h-48 object-cover"
                                  />
                                ) : (() => {
                                  const embed = getVideoEmbed(item.url)
                                  return embed.type === 'iframe' ? (
                                    <iframe
                                      src={embed.src}
                                      className="w-full h-48 rounded"
                                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                      allowFullScreen
                                    />
                                  ) : (
                                    <video
                                      src={item.url}
                                      controls
                                      className="w-full h-48 object-cover"
                                    />
                                  )
                                })()}

                                {item.type === 'image' && (
                                  <div className="absolute top-2 left-2">
                                    {isActiveOg ? (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white shadow">
                                        <Star className="w-3 h-3 fill-white" />
                                        OG Share Image
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setAsOgImage(item.id)}
                                        className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow hover:bg-emerald-600 hover:text-white transition-colors"
                                      >
                                        <Star className="w-3 h-3" />
                                        Set as OG Image
                                      </button>
                                    )}
                                  </div>
                                )}

                                {/* Remove Button */}
                                <button
                                  type="button"
                                  onClick={() => removeMedia(item.id)}
                                  className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all duration-300"
                                >
                                  <X className="w-4 h-4" />
                                </button>

                                {/* Caption Input */}
                                <div className="p-3">
                                  <input
                                    type="text"
                                    placeholder="Add a caption (optional)"
                                    value={item.caption || ''}
                                    onChange={(e) => updateMediaCaption(item.id, e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                                  />
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {unlinkedBodyImages.length > 0 && (
                      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <p className="text-xs font-bold text-slate-700 mb-2">
                          Images detected inside Post Content — click one to use as OG Share Image:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {unlinkedBodyImages.slice(0, 6).map((src, idx) => (
                            <button
                              key={`${src.slice(0, 48)}-${idx}`}
                              type="button"
                              onClick={() =>
                                addImageWithOgOption(
                                  {
                                    id: `body-${Date.now()}-${idx}`,
                                    type: 'image',
                                    url: src,
                                    caption: title || '',
                                    isOg: true,
                                  },
                                  true
                                )
                              }
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-500 hover:text-emerald-700 transition-colors"
                            >
                              <img src={src} alt="" className="h-7 w-7 rounded object-cover" />
                              <span>Use as OG Image</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )
              })()}

              {uploadingMedia && (
                <div className="text-center py-4">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <p className="text-sm text-gray-600 mt-2">Uploading...</p>
                </div>
              )}
            </div>

            {/* Publishing Progress Bar */}
            {isPublishing && (
              <div className="mb-6 scroll-animate">
                <div className="bg-gray-100 rounded-full h-3 overflow-hidden shadow-inner">
                  <div 
                    className="h-full transition-all duration-500 ease-out rounded-full"
                    style={{ 
                      width: `${publishProgress}%`,
                      background: 'linear-gradient(90deg, #ef4444 0%, #040e40 100%)'
                    }}
                  />
                </div>
                <p className="text-center text-sm text-gray-600 mt-2">
                  {publishProgress < 40 ? 'Preparing post...' : 
                   publishProgress < 80 ? 'Publishing to GitHub...' : 
                   publishProgress < 100 ? 'Finalizing...' : 
                   'Published successfully!'}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  if (editorMode === 'html' && htmlContent.trim()) {
                    setContent(htmlContent)
                  }
                  setPreview(true)
                }}
                disabled={isPublishing}
                className="flex-1 px-6 py-4 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Eye className="w-5 h-5 mr-2" />
                Preview
              </button>
              <button
                type="submit"
                disabled={isPublishing}
                className="flex-1 px-6 py-4 rounded-xl font-semibold text-white transition-all duration-300 hover:scale-105 shadow-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                style={{ background: 'linear-gradient(135deg, #ef4444 0%, #040e40 100%)' }}
              >
                <Save className="w-5 h-5 mr-2" />
                {isPublishing 
                  ? (editingPostId ? 'Updating...' : 'Publishing...') 
                  : (editingPostId ? 'Update Post' : 'Publish Post')
                }
              </button>
            </div>

            {editingPostId && (() => {
              const displayShareUrl =
                lastSavedShareUrl ||
                `https://www.itservicesfreetown.com/blog/${editingPostId}`
              const fullSharePreview = buildBlogShareMessage(displayShareUrl, title)
              const getFreshUrl = () =>
                lastSavedShareUrl ||
                `https://www.itservicesfreetown.com/blog/${editingPostId}?v=${Math.floor(Date.now() / 1000)}`

              const markCopied = (mode: 'full' | 'url') => {
                if (copiedShareTimerRef.current) {
                  clearTimeout(copiedShareTimerRef.current)
                }
                setCopiedShareMode(mode)
                copiedShareTimerRef.current = setTimeout(() => {
                  setCopiedShareMode(null)
                }, 3500)
              }

              const copyTextSafely = async (text: string): Promise<boolean> => {
                try {
                  if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(text)
                    return true
                  }
                } catch {
                  // Fallback below
                }
                try {
                  const ta = document.createElement('textarea')
                  ta.value = text
                  ta.style.position = 'fixed'
                  ta.style.opacity = '0'
                  document.body.appendChild(ta)
                  ta.select()
                  const ok = document.execCommand('copy')
                  document.body.removeChild(ta)
                  return ok
                } catch {
                  return false
                }
              }

              return (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs sm:text-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-emerald-950">
                      Updated OG Share Link (bypasses old WhatsApp / Facebook link preview cache):
                    </p>
                    {copiedShareMode && (
                      <span
                        role="status"
                        aria-live="polite"
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {copiedShareMode === 'full'
                          ? 'Copied share link & social links!'
                          : 'Copied fresh OG URL!'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      readOnly
                      value={displayShareUrl}
                      className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs text-slate-800 font-mono"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const messageToCopy = buildBlogShareMessage(getFreshUrl(), title)
                        const ok = await copyTextSafely(messageToCopy)
                        if (ok) {
                          markCopied('full')
                          toast.success('Fresh share link & BridgeTech links copied!')
                        } else {
                          toast.error('Failed to copy share message')
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-white transition-colors ${
                        copiedShareMode === 'full'
                          ? 'bg-emerald-800 ring-2 ring-emerald-400'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {copiedShareMode === 'full' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {copiedShareMode === 'full'
                        ? 'Copied Link & Socials!'
                        : 'Copy Fresh Share Link & Socials'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyTextSafely(getFreshUrl())
                        if (ok) {
                          markCopied('url')
                          toast.success('Fresh OG URL copied!')
                        } else {
                          toast.error('Failed to copy link')
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                        copiedShareMode === 'url'
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {copiedShareMode === 'url' ? '✓ Copied URL!' : 'URL Only'}
                    </button>
                    <a
                      href={`https://developers.facebook.com/tools/debug/?q=${encodeURIComponent(displayShareUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                      Refresh Meta Cache
                    </a>
                  </div>
                  {copiedShareMode && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-950 flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>
                        {copiedShareMode === 'full'
                          ? 'Copied to clipboard! Ready to paste into WhatsApp, Facebook, or TikTok (includes your Facebook, TikTok, Digital Tools, and Marketplace links).'
                          : 'Fresh OG URL copied to clipboard!'}
                      </span>
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-900 mb-1">
                      Included in copied share link (Facebook, TikTok, Digital Tools &amp; Marketplace):
                    </p>
                    <textarea
                      readOnly
                      rows={6}
                      value={fullSharePreview}
                      className="w-full rounded-lg border border-emerald-200 bg-white p-2.5 text-xs text-slate-700 font-mono leading-relaxed"
                    />
                  </div>
                </div>
              )
            })()}
          </form>
        ) : (
          /* Preview */
          <div className="w-full">
            <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
              <div className="flex items-center text-sm text-gray-500 mb-4">
                <span>{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                <span className="mx-2">•</span>
                <span>{author}</span>
              </div>

              <h2 className="text-3xl font-bold mb-6" style={{ color: '#040e40' }}>
                {title || 'Your Post Title'}
              </h2>

              <div 
                className="prose max-w-none text-gray-700 mb-6"
                dangerouslySetInnerHTML={{ __html: (editorMode === 'html' && htmlContent.trim() ? htmlContent : content) || content || '<p class="text-gray-400">Your post content will appear here...</p>' }}
              />

              {/* Media Preview in Post */}
              {media.length > 0 && (
                <div className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {media.map((item) => (
                      <div key={item.id} className="rounded-lg overflow-hidden">
                        {item.type === 'image' ? (
                          <img 
                            src={item.url} 
                            alt={item.caption || 'Post image'} 
                            className="w-full h-auto object-cover rounded-lg"
                          />
                        ) : (() => {
                          const embed = getVideoEmbed(item.url)
                          return embed.type === 'iframe' ? (
                            <iframe
                              src={embed.src}
                              className="w-full aspect-video rounded-lg"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          ) : (
                            <video 
                              src={item.url} 
                              controls 
                              className="w-full h-auto rounded-lg"
                            />
                          )
                        })()}
                        {item.caption && (
                          <p className="text-sm text-gray-600 mt-2 italic">{item.caption}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setPreview(false)}
                className="flex-1 px-6 py-4 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-300"
              >
                Edit Post
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 px-6 py-4 rounded-xl font-semibold text-white transition-all duration-300 hover:scale-105 shadow-lg flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #ef4444 0%, #040e40 100%)' }}
              >
                <Save className="w-5 h-5 mr-2" />
                Publish Post
              </button>
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        .quill-wrapper .ql-container {
          border-bottom-left-radius: 0.75rem;
          border-bottom-right-radius: 0.75rem;
          border: 2px solid #e5e7eb;
          font-size: 16px;
        }
        
        .quill-wrapper .ql-toolbar {
          border-top-left-radius: 0.75rem;
          border-top-right-radius: 0.75rem;
          border: 2px solid #e5e7eb;
          background: #f9fafb;
        }
        
        .quill-wrapper .ql-editor {
          min-height: 460px;
          font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
          line-height: 1.75;
        }

        /* Text sizing picker labels */
        .quill-wrapper .ql-snow .ql-picker.ql-size {
          width: 92px;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item::before {
          content: '16px (Normal)';
        }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="12px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="12px"]::before { content: '12px'; }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="14px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="14px"]::before { content: '14px'; }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="18px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="18px"]::before { content: '18px'; }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="20px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="20px"]::before { content: '20px'; }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="24px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="24px"]::before { content: '24px'; }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="28px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="28px"]::before { content: '28px'; }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="32px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="32px"]::before { content: '32px'; }
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-label[data-value="36px"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-size .ql-picker-item[data-value="36px"]::before { content: '36px'; }

        /* Professional font family picker labels & typeface previews */
        .quill-wrapper .ql-snow .ql-picker.ql-font {
          width: 165px;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item::before {
          content: 'Default Sans';
          font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Inter, sans-serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Inter, sans-serif"]::before {
          content: 'Inter';
          font-family: Inter, sans-serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Plus Jakarta Sans, sans-serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Plus Jakarta Sans, sans-serif"]::before {
          content: 'Plus Jakarta Sans';
          font-family: 'Plus Jakarta Sans', sans-serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Roboto, Arial, sans-serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Roboto, Arial, sans-serif"]::before {
          content: 'Roboto';
          font-family: Roboto, Arial, sans-serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Merriweather, Georgia, serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Merriweather, Georgia, serif"]::before {
          content: 'Merriweather';
          font-family: Merriweather, Georgia, serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Source Serif 4, Georgia, serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Source Serif 4, Georgia, serif"]::before {
          content: 'Source Serif 4';
          font-family: 'Source Serif 4', Georgia, serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Lora, Georgia, serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Lora, Georgia, serif"]::before {
          content: 'Lora';
          font-family: Lora, Georgia, serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Playfair Display, Georgia, serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Playfair Display, Georgia, serif"]::before {
          content: 'Playfair Display';
          font-family: 'Playfair Display', Georgia, serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="Georgia, serif"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="Georgia, serif"]::before {
          content: 'Georgia Classic';
          font-family: Georgia, serif;
        }
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="JetBrains Mono, monospace"]::before,
        .quill-wrapper .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="JetBrains Mono, monospace"]::before {
          content: 'JetBrains Mono';
          font-family: 'JetBrains Mono', monospace;
        }
        
        .quill-wrapper .ql-editor.ql-blank::before {
          color: #9ca3af;
          font-style: normal;
        }
        
        .quill-wrapper .ql-toolbar .ql-stroke {
          stroke: #374151;
        }
        
        .quill-wrapper .ql-toolbar .ql-fill {
          fill: #374151;
        }
        
        .quill-wrapper .ql-toolbar button:hover,
        .quill-wrapper .ql-toolbar button:focus,
        .quill-wrapper .ql-toolbar button.ql-active {
          color: #3b82f6;
        }
        
        .quill-wrapper .ql-toolbar button:hover .ql-stroke,
        .quill-wrapper .ql-toolbar button:focus .ql-stroke,
        .quill-wrapper .ql-toolbar button.ql-active .ql-stroke {
          stroke: #3b82f6;
        }
        
        .quill-wrapper .ql-toolbar button:hover .ql-fill,
        .quill-wrapper .ql-toolbar button:focus .ql-fill,
        .quill-wrapper .ql-toolbar button.ql-active .ql-fill {
          fill: #3b82f6;
        }

        /* HTML Preview Styling */
        #html-preview-content h1 {
          color: #1a202c;
          font-size: 2rem;
          font-weight: bold;
          margin-bottom: 1.5rem;
          line-height: 1.2;
        }

        #html-preview-content h2 {
          color: #2d3748;
          font-size: 1.5rem;
          font-weight: 600;
          margin-top: 2rem;
          margin-bottom: 1rem;
          padding-bottom: 0.5rem;
          border-bottom: 2px solid #667eea;
        }

        #html-preview-content h3 {
          color: #2d3748;
          font-size: 1.25rem;
          font-weight: 600;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
        }

        #html-preview-content p {
          margin-bottom: 1rem;
          line-height: 1.8;
          color: #4a5568;
        }

        #html-preview-content strong {
          color: #1a202c;
          font-weight: 600;
        }

        #html-preview-content ul,
        #html-preview-content ol {
          margin: 1rem 0 1rem 1.5rem;
          line-height: 1.8;
        }

        #html-preview-content li {
          margin-bottom: 0.5rem;
          color: #4a5568;
        }

        #html-preview-content a {
          color: #667eea;
          text-decoration: underline;
        }

        #html-preview-content a:hover {
          color: #764ba2;
        }

        #html-preview-content code {
          background: #f7fafc;
          padding: 0.2rem 0.4rem;
          border-radius: 0.25rem;
          font-family: monospace;
          font-size: 0.875rem;
          color: #d73a49;
        }

        #html-preview-content blockquote {
          border-left: 4px solid #667eea;
          padding-left: 1rem;
          margin: 1rem 0;
          color: #718096;
          font-style: italic;
        }

        /* Table support in preview and prose */
        .prose table,
        #html-preview-content table {
          display: table !important;
          border-collapse: collapse !important;
          width: 100% !important;
          margin: 1.5rem 0 !important;
          font-size: 14px !important;
        }

        .prose thead, #html-preview-content thead { display: table-header-group !important; }
        .prose tbody, #html-preview-content tbody { display: table-row-group !important; }
        .prose tr, #html-preview-content tr { display: table-row !important; }

        .prose th,
        .prose td,
        #html-preview-content th,
        #html-preview-content td {
          display: table-cell !important;
          padding: 10px 14px !important;
          border: 1px solid #d1d5db !important;
          text-align: left !important;
        }

        .prose th,
        #html-preview-content th {
          background-color: #1e293b !important;
          color: #ffffff !important;
          font-weight: 700 !important;
        }

        /* Div-based flex grid table support */
        .prose div[style*="display: flex"],
        .prose div[style*="display:flex"],
        #html-preview-content div[style*="display: flex"],
        #html-preview-content div[style*="display:flex"] {
          display: flex !important;
        }
      `}</style>
      </div>
    </>
  )
}
