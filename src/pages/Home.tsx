import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  Menu,
  X,
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent ID from workflow.json
const AGENT_ID = '697c7a425e4abfa0b0e15d1c'
const MAX_CHARS = 500

// TypeScript interfaces from actual_test_response
interface AgentResult {
  advice: string
  reasoning: string
  relevant_examples: string[]
  action_items: string[]
  musk_quote: string
}

interface AgentResponse {
  status: 'success' | 'error'
  result: AgentResult
  metadata?: {
    agent_name: string
    timestamp: string
  }
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  agentResponse?: AgentResponse
}

interface ChatSession {
  id: string
  title: string
  messages: Message[]
  created_at: string
  updated_at: string
}

// Suggested prompts for welcome state
const SUGGESTED_PROMPTS = [
  'How do I scale my startup?',
  'First-principles thinking for my problem',
  'How to make tough decisions',
  'Should I pivot or persist?',
]

// Message bubble component
function MessageBubble({ message, onCopy }: { message: Message; onCopy: (text: string) => void }) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const handleCopy = () => {
    const textToCopy = isUser ? message.content : message.agentResponse?.result.advice || message.content
    onCopy(textToCopy)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (isUser) {
    return (
      <div className="flex justify-end gap-3 mb-6 group">
        <div className="max-w-[70%]">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-2xl px-4 py-3">
            <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
          </div>
          <p className="text-xs text-gray-600 mt-1 px-2">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    )
  }

  // Assistant message with structured response
  const response = message.agentResponse

  return (
    <div className="flex gap-3 mb-6 group">
      <Avatar className="w-10 h-10 border-2 border-[#1DA1F2] flex-shrink-0">
        <AvatarFallback className="bg-gradient-to-br from-[#1DA1F2] to-blue-600 text-white font-bold text-sm">
          EM
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 max-w-[85%]">
        <div className="bg-[#151515] border border-gray-800 rounded-2xl px-4 py-4">
          {response?.status === 'success' && response.result ? (
            <div className="space-y-4">
              {/* Main Advice */}
              <div>
                <p className="text-gray-100 text-sm leading-relaxed">{response.result.advice}</p>
              </div>

              {/* Reasoning Section */}
              {response.result.reasoning && (
                <div className="pt-3 border-t border-gray-800">
                  <h4 className="text-[#1DA1F2] text-xs font-semibold uppercase tracking-wide mb-2">
                    First-Principles Reasoning
                  </h4>
                  <p className="text-gray-300 text-sm leading-relaxed">{response.result.reasoning}</p>
                </div>
              )}

              {/* Relevant Examples */}
              {response.result.relevant_examples && response.result.relevant_examples.length > 0 && (
                <div className="pt-3 border-t border-gray-800">
                  <h4 className="text-[#1DA1F2] text-xs font-semibold uppercase tracking-wide mb-2">
                    Real-World Examples
                  </h4>
                  <ul className="space-y-2">
                    {response.result.relevant_examples.map((example, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#1DA1F2] mt-1 flex-shrink-0">•</span>
                        <p className="text-gray-300 text-sm leading-relaxed">{example}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Items */}
              {response.result.action_items && response.result.action_items.length > 0 && (
                <div className="pt-3 border-t border-gray-800">
                  <h4 className="text-[#1DA1F2] text-xs font-semibold uppercase tracking-wide mb-2">
                    Action Items
                  </h4>
                  <ul className="space-y-2">
                    {response.result.action_items.map((item, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#1DA1F2] mt-1 flex-shrink-0">{i + 1}.</span>
                        <p className="text-gray-300 text-sm leading-relaxed">{item}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Musk Quote */}
              {response.result.musk_quote && (
                <div className="pt-3 border-t border-gray-800">
                  <div className="bg-gradient-to-r from-[#1DA1F2]/10 to-transparent border-l-2 border-[#1DA1F2] px-4 py-3 rounded-r-lg">
                    <p className="text-gray-100 text-sm italic leading-relaxed">
                      {response.result.musk_quote}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-gray-300 text-sm">{message.content}</p>
          )}
        </div>

        <div className="flex items-center gap-2 mt-1 px-2">
          <p className="text-xs text-gray-600">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleCopy}
          >
            {copied ? (
              <Check className="h-3 w-3 text-green-500" />
            ) : (
              <Copy className="h-3 w-3 text-gray-500" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-6">
      <Avatar className="w-10 h-10 border-2 border-[#1DA1F2] flex-shrink-0">
        <AvatarFallback className="bg-gradient-to-br from-[#1DA1F2] to-blue-600 text-white font-bold text-sm">
          EM
        </AvatarFallback>
      </Avatar>
      <div className="bg-[#151515] border border-gray-800 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 text-[#1DA1F2] animate-spin" />
          <p className="text-gray-400 text-sm">Elon is thinking...</p>
        </div>
      </div>
    </div>
  )
}

// Welcome screen component
function WelcomeScreen({ onPromptClick }: { onPromptClick: (prompt: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-8">
      <div className="max-w-2xl w-full text-center space-y-8">
        <div className="space-y-3">
          <div className="flex justify-center">
            <div className="bg-gradient-to-br from-[#1DA1F2] to-blue-600 p-4 rounded-2xl">
              <Sparkles className="h-12 w-12 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white">What's keeping you up at night?</h1>
          <p className="text-gray-400 text-lg">
            Get advice from Elon Musk's first-principles thinking and real-world experience
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SUGGESTED_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => onPromptClick(prompt)}
              className="group bg-[#151515] border border-gray-800 hover:border-[#1DA1F2] rounded-xl px-4 py-4 text-left transition-all hover:shadow-lg hover:shadow-[#1DA1F2]/10"
            >
              <p className="text-gray-300 text-sm group-hover:text-white transition-colors">{prompt}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// Sidebar component
function Sidebar({
  sessions,
  currentSessionId,
  onSessionClick,
  onNewChat,
  onDeleteSession,
  isOpen,
  onClose,
}: {
  sessions: ChatSession[]
  currentSessionId: string | null
  onSessionClick: (sessionId: string) => void
  onNewChat: () => void
  onDeleteSession: (sessionId: string) => void
  isOpen: boolean
  onClose: () => void
}) {
  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 w-[280px] bg-[#0A0A0A] border-r border-gray-800 flex flex-col transition-transform lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-bold text-lg">Ask Elon</h2>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-8 w-8"
              onClick={onClose}
            >
              <X className="h-4 w-4 text-gray-400" />
            </Button>
          </div>
          <Button
            onClick={onNewChat}
            className="w-full bg-[#1DA1F2] hover:bg-[#1a8cd8] text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Chat
          </Button>
        </div>

        {/* Chat History */}
        <ScrollArea className="flex-1 px-2 py-2">
          <div className="space-y-1">
            {sessions.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">No chat history yet</p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={cn(
                    'group relative rounded-lg px-3 py-2 cursor-pointer transition-colors',
                    currentSessionId === session.id
                      ? 'bg-[#1DA1F2]/10 border border-[#1DA1F2]/30'
                      : 'hover:bg-[#151515] border border-transparent'
                  )}
                  onClick={() => onSessionClick(session.id)}
                >
                  <p className="text-gray-300 text-sm truncate pr-6">{session.title}</p>
                  <p className="text-gray-600 text-xs mt-1">
                    {new Date(session.updated_at).toLocaleDateString()}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteSession(session.id)
                    }}
                  >
                    <Trash2 className="h-3 w-3 text-gray-500 hover:text-red-500" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    </>
  )
}

// Main Home component
export default function Home() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Get current session
  const currentSession = sessions.find((s) => s.id === currentSessionId)

  // Load sessions from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('elon_advisor_sessions')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setSessions(parsed)
        if (parsed.length > 0) {
          setCurrentSessionId(parsed[0].id)
        }
      } catch (e) {
        console.error('Failed to load sessions:', e)
      }
    }
  }, [])

  // Save sessions to localStorage whenever they change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('elon_advisor_sessions', JSON.stringify(sessions))
    }
  }, [sessions])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [currentSession?.messages, isLoading])

  // Create new chat session
  const createNewSession = () => {
    const newSession: ChatSession = {
      id: `session-${Date.now()}`,
      title: 'New Chat',
      messages: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    setSessions([newSession, ...sessions])
    setCurrentSessionId(newSession.id)
    setSidebarOpen(false)
  }

  // Delete a session
  const deleteSession = (sessionId: string) => {
    const filtered = sessions.filter((s) => s.id !== sessionId)
    setSessions(filtered)
    if (currentSessionId === sessionId) {
      setCurrentSessionId(filtered.length > 0 ? filtered[0].id : null)
    }
  }

  // Switch to a different session
  const switchSession = (sessionId: string) => {
    setCurrentSessionId(sessionId)
    setSidebarOpen(false)
  }

  // Handle sending a message
  const handleSend = async () => {
    const trimmedInput = input.trim()
    if (!trimmedInput || isLoading) return

    // Create session if none exists
    let sessionId = currentSessionId
    if (!sessionId) {
      const newSession: ChatSession = {
        id: `session-${Date.now()}`,
        title: trimmedInput.slice(0, 50) + (trimmedInput.length > 50 ? '...' : ''),
        messages: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      setSessions([newSession, ...sessions])
      setCurrentSessionId(newSession.id)
      sessionId = newSession.id
    }

    // Add user message
    const userMessage: Message = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content: trimmedInput,
      timestamp: new Date().toISOString(),
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              messages: [...s.messages, userMessage],
              title: s.messages.length === 0 ? trimmedInput.slice(0, 50) + (trimmedInput.length > 50 ? '...' : '') : s.title,
              updated_at: new Date().toISOString(),
            }
          : s
      )
    )

    setInput('')
    setIsLoading(true)

    try {
      // Call AI agent with session_id for memory
      const result = await callAIAgent(trimmedInput, AGENT_ID, {
        session_id: sessionId,
      })

      // Create assistant message
      const assistantMessage: Message = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: result.success
          ? result.response.result?.advice || result.response.message || 'No response'
          : result.error || 'Failed to get response',
        timestamp: new Date().toISOString(),
        agentResponse: result.success ? (result.response as AgentResponse) : undefined,
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                messages: [...s.messages, assistantMessage],
                updated_at: new Date().toISOString(),
              }
            : s
        )
      )
    } catch (error) {
      console.error('Error calling agent:', error)

      const errorMessage: Message = {
        id: `msg-${Date.now()}-error`,
        role: 'assistant',
        content: "Couldn't process that. Try rephrasing.",
        timestamp: new Date().toISOString(),
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                messages: [...s.messages, errorMessage],
                updated_at: new Date().toISOString(),
              }
            : s
        )
      )
    } finally {
      setIsLoading(false)
    }
  }

  // Handle Enter key to send (Shift+Enter for new line)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Handle copy to clipboard
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  // Handle suggested prompt click
  const handlePromptClick = (prompt: string) => {
    setInput(prompt)
    textareaRef.current?.focus()
  }

  const charCount = input.length
  const isOverLimit = charCount > MAX_CHARS

  return (
    <div className="h-screen bg-[#0A0A0A] flex overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSessionClick={switchSession}
        onNewChat={createNewSession}
        onDeleteSession={deleteSession}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-[#0A0A0A] border-b border-gray-800 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-9 w-9"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5 text-gray-400" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-[#1DA1F2] to-blue-600 p-2 rounded-lg">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-white font-bold text-lg">Ask Elon</h1>
            </div>
          </div>
          <Badge variant="outline" className="border-[#1DA1F2] text-[#1DA1F2]">
            AI Advisor
          </Badge>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-hidden">
          {!currentSession || currentSession.messages.length === 0 ? (
            <WelcomeScreen onPromptClick={handlePromptClick} />
          ) : (
            <ScrollArea ref={scrollAreaRef} className="h-full px-4 py-6">
              <div className="max-w-4xl mx-auto">
                {currentSession.messages.map((message) => (
                  <MessageBubble key={message.id} message={message} onCopy={handleCopy} />
                ))}
                {isLoading && <TypingIndicator />}
              </div>
            </ScrollArea>
          )}
        </div>

        {/* Input Area */}
        <div className="bg-[#0A0A0A] border-t border-gray-800 px-4 py-4">
          <div className="max-w-4xl mx-auto">
            <div className="bg-[#151515] border border-gray-800 rounded-2xl p-3 focus-within:border-[#1DA1F2] transition-colors">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your challenge..."
                className="min-h-[80px] max-h-[200px] bg-transparent border-0 text-gray-200 placeholder:text-gray-600 resize-none focus-visible:ring-0 focus-visible:ring-offset-0"
                disabled={isLoading}
              />
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'text-xs',
                      isOverLimit ? 'text-red-500' : charCount > MAX_CHARS * 0.8 ? 'text-yellow-500' : 'text-gray-600'
                    )}
                  >
                    {charCount}/{MAX_CHARS}
                  </span>
                </div>
                <Button
                  onClick={handleSend}
                  disabled={isLoading || !input.trim() || isOverLimit}
                  className="bg-[#1DA1F2] hover:bg-[#1a8cd8] text-white"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Ask Elon
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
