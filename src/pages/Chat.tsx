"use client"

import type React from "react"
import { useState, useEffect, useRef, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { io, type Socket } from "socket.io-client"
import { SOCKET_URL } from "../config/api"

import { useTheme } from "../contexts/ThemeContext"

import {
  Send,
  Users,
  Plus,
  Search,
  Code,
  Smile,
  Reply,
  Hash,
  Lock,
  MessageCircle,
  UserPlus,
  Minimize2,
  Maximize2,
  Wifi,
  WifiOff,
  AlertCircle,

  CornerUpLeft,
  X,
  Shield,
  Zap,
  Menu,
  Settings,
  MessageSquare,
  Heart,
} from "lucide-react"
import { API_URL } from "../config/api"

// Common emojis for the picker
const COMMON_EMOJIS = [
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '️', '', '',
  '', '', '', '', '', '', '️', '', '', '️',
  '', '', '', '', '', '', '', '', '', '',
  '', '', '', '', '', '', '', '', '️', '',
  '', '', '', '', '', '', '', '', '', '',
  '️', '', '', '', '', '', '', '', '', '',
  '️', '', '', '', '', '', '', '', '', '️',
  '️', '️', '️', '️', '️', '', '', '️', '️', ''
]

interface User {
  _id: string
  id?: string
  username: string
  profile: {
    avatar?: string
    firstName?: string
    lastName?: string
  }
  stats?: {
    problemsSolved: {
      total: number
    }
  }
  ratings?: {
    globalRank: number
  }
}

interface ChatRoom {
  _id: string
  name: string
  description?: string
  type: "general" | "help" | "contest" | "interview" | "private"
  participants: User[]
  isPrivate: boolean
  messageCount: number
  lastActivity: string
}

interface Message {
  _id: string
  content: string
  sender: User
  room: string
  type: "text" | "code" | "image" | "system"
  language?: string
  isEdited: boolean
  editedAt?: string
  replyTo?: {
    _id: string
    content: string
    sender: User
  }
  reactions: Array<{
    user: string
    emoji: string
  }>
  createdAt: string
}

const Chat: React.FC = () => {
  const { user, token } = useAuth()
  const { isDark } = useTheme()

  const [socket, setSocket] = useState<Socket | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "disconnected" | "error">(
    "disconnected",
  )
  const [rooms, setRooms] = useState<ChatRoom[]>([])
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [onlineUsers, setOnlineUsers] = useState<User[]>([])
  const [isTyping, setIsTyping] = useState<{ [key: string]: User[] }>({})
  const [showUserSearch, setShowUserSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [showCreateRoom, setShowCreateRoom] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [reconnectAttempts, setReconnectAttempts] = useState(0)
  const [lastError, setLastError] = useState<string | null>(null)
  const [isSendingMessage, setIsSendingMessage] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messageInputRef = useRef<HTMLTextAreaElement>(null)
  const emojiPickerRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>()
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>()

  const [roomName, setRoomName] = useState("")
  const [roomDescription, setRoomDescription] = useState("")
  const [roomType, setRoomType] = useState<ChatRoom["type"]>("general")
  const [roomIsPrivate, setRoomIsPrivate] = useState(false)
  const [roomCreating, setRoomCreating] = useState(false)
  const [roomError, setRoomError] = useState<string | null>(null)
  const [joiningRoom, setJoiningRoom] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [emojiSearchQuery, setEmojiSearchQuery] = useState("")

  // Mobile sidebar shrink/expand state
  const [isSidebarShrunk, setIsSidebarShrunk] = useState(false)

  // Enhanced socket connection with reconnection logic
  const connectSocket = useCallback(() => {
    if (!token || !user) {
      // console.log(" Cannot connect socket: missing token or user")
      return
    }

    console.log(" Attempting to connect to Socket.IO server...")
    setConnectionStatus("connecting")
    setLastError(null)

    const newSocket = io(SOCKET_URL, {
      auth: { token, userId: user.id || user._id },
      transports: ["websocket", "polling"],
      timeout: 20000,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 10000,
      reconnectionDelayMax: 50000,
    })

    // Connection events
    newSocket.on("connect", () => {
      // console.log(" Socket connected successfully!")
      setSocket(newSocket)
      setConnectionStatus("connected")
      setReconnectAttempts(0)
      setLastError(null)
    })

    newSocket.on("disconnect", (reason) => {
      // console.log(" Socket disconnected:", reason)
      setConnectionStatus("disconnected")
      setSocket(null)

      if (reason === "io server disconnect") {
        attemptReconnection()
      }
    })

    newSocket.on("connect_error", (error) => {
      // console.error(" Socket connection error:", error)
      setConnectionStatus("error")
      setLastError(error.message)
      attemptReconnection()
    })

    newSocket.on("reconnect", (_attemptNumber) => {
      // console.log(` Socket reconnected after ${attemptNumber} attempts`)
      setConnectionStatus("connected")
      setReconnectAttempts(0)
      setLastError(null)
    })

    newSocket.on("reconnect_attempt", (attemptNumber) => {
      // console.log(` Reconnection attempt ${attemptNumber}`)
      setReconnectAttempts(attemptNumber)
    })

    newSocket.on("reconnect_error", (error) => {
      // console.error(" Reconnection error:", error)
      setLastError(error.message)
    })

    newSocket.on("reconnect_failed", () => {
      // console.error(" Reconnection failed after maximum attempts")
      setConnectionStatus("error")
      setLastError("Failed to reconnect after maximum attempts")
    })

    // Chat event listeners
    newSocket.on("newMessage", (message: Message) => {
      // console.log(" New message received:", message)
      if (activeRoom && message.room === activeRoom._id) {
        setMessages((prev) => [...prev, message])
      }
    })

    newSocket.on("userTyping", ({ user: typingUser, roomId, isTyping: typing }) => {
      setIsTyping((prev) => {
        const roomTyping = prev[roomId] || []
        if (typing) {
          if (!roomTyping.find((u) => u._id === typingUser._id)) {
            return { ...prev, [roomId]: [...roomTyping, typingUser] }
          }
        } else {
          return { ...prev, [roomId]: roomTyping.filter((u) => u._id !== typingUser._id) }
        }
        return prev
      })
    })

    newSocket.on("messageReaction", ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((msg) => (msg._id === messageId ? { ...msg, reactions } : msg)))
    })

    newSocket.on("messageEdited", ({ messageId, content, isEdited, editedAt }) => {
      setMessages((prev) => prev.map((msg) => (msg._id === messageId ? { ...msg, content, isEdited, editedAt } : msg)))
    })

    newSocket.on("privateRoomCreated", (room: ChatRoom) => {
      setRooms((prev) => [room, ...prev])
      setActiveRoom(room)
    })

    newSocket.on("joinedRoom", ({ roomId, roomName }) => {
      console.log(` Successfully joined room: ${roomName} (${roomId})`)
    })

    newSocket.on("error", (error) => {
      // console.error(" Socket error:", error)
      setLastError(error.message)
    })

    return newSocket
  }, [token, user, activeRoom, reconnectAttempts])

  // Reconnection logic
  const attemptReconnection = useCallback(() => {
    if (reconnectAttempts >= 5) {
      // console.log(" Maximum reconnection attempts reached")
      return
    }

    const delay = Math.min(10000 * Math.pow(2, reconnectAttempts), 10000)
    // console.log(` Attempting reconnection in ${delay}ms (attempt ${reconnectAttempts + 1})`)

    reconnectTimeoutRef.current = setTimeout(() => {
      setReconnectAttempts((prev) => prev + 1)
      connectSocket()
    }, delay)
  }, [reconnectAttempts, connectSocket])

  // Initialize socket connection
  useEffect(() => {
    if (!token || !user) return

    const socketInstance = connectSocket()

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (socketInstance) {
        socketInstance.disconnect()
      }
    }
  }, [token, user, connectSocket])

  // Fetch chat rooms
  useEffect(() => {
    if (!token) return

    const fetchRooms = async () => {
      try {
        const response = await fetch(`${API_URL}/chats/rooms`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const data = await response.json()
        setRooms(data)

        // Auto-select first room by default if no room is currently active
        if (data.length > 0 && !activeRoom) {
          setActiveRoom(data[0])
        }
      } catch (error) {
        // console.error(" Error fetching rooms:", error)
      }
    }

    fetchRooms()
  }, [token, activeRoom])

  // Fetch messages when active room changes
  useEffect(() => {
    if (!activeRoom || !token) return

    const fetchMessages = async () => {
      try {
        const response = await fetch(`${API_URL}/chats/rooms/${activeRoom._id}/messages`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const data = await response.json()
        setMessages(data)
      } catch (error) {
        // console.error(" Error fetching messages:", error)
      }
    }

    fetchMessages()

    if (socket && connectionStatus === "connected") {
      socket.emit("joinRoom", activeRoom._id)
    }
  }, [activeRoom, token, socket, connectionStatus])

  // Fetch online users
  useEffect(() => {
    if (!socket) return

    const handleOnline = (ids: User[]) => {
      setOnlineUsers(ids)
    }

    socket.on("onlineUsers", handleOnline)
    socket.emit("requestOnlineUsers")

    const intervalId = setInterval(() => {
      if (connectionStatus === "connected") {
        socket.emit("requestOnlineUsers")
      }
    }, 5000)

    return () => {
      socket.off("onlineUsers", handleOnline)
      clearInterval(intervalId)
    }
  }, [socket, connectionStatus])

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false)
        setEmojiSearchQuery("") // Clear search when closing
      }
    }

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [showEmojiPicker])

  // Join rooms on socket connection
  useEffect(() => {
    if (socket && rooms.length > 0 && connectionStatus === "connected") {
      socket.emit(
        "joinRooms",
        rooms.map((room) => room._id),
      )
    }
  }, [socket, rooms, connectionStatus])

  // Initialize mobile responsiveness
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768

      // On mobile screens, ensure proper initial state
      if (isMobile && activeRoom && !isSidebarShrunk) {
        setIsSidebarShrunk(true)
        setIsSidebarOpen(false)
      } else if (!isMobile && isSidebarShrunk) {
        setIsSidebarShrunk(false)
        setIsSidebarOpen(true)
      }
    }

    // Check on mount
    handleResize()

    // Listen for resize events
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [activeRoom, isSidebarShrunk])

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roomName.trim() || !token) return
    setRoomCreating(true)
    setRoomError(null)

    try {
      const response = await fetch(`${API_URL}/chats/rooms`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: roomName,
          description: roomDescription,
          type: roomType,
          isPrivate: roomIsPrivate,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`)
      }

      const newRoom = await response.json()
      setRooms((prev) => [newRoom, ...prev])
      setActiveRoom(newRoom)
      setShowCreateRoom(false)
      setRoomName("")
      setRoomDescription("")
      setRoomType("general")
      setRoomIsPrivate(false)
    } catch (error: any) {
      setRoomError(error.message || "Failed to create room")
    } finally {
      setRoomCreating(false)
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeRoom || !token || isSendingMessage) return

    setIsSendingMessage(true)
    try {
      const response = await fetch(`${API_URL}/chats/rooms/${activeRoom._id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: newMessage,
          type: "text",
          replyTo: replyTo?._id,
        }),
      })

      if (response.ok) {
        setNewMessage("")
        setReplyTo(null)
      }
    } catch (error) {
      // console.error(" Error sending message:", error)
    } finally {
      setIsSendingMessage(false)
    }
  }

  const handleTyping = () => {
    if (!socket || !activeRoom || connectionStatus !== "connected") return

    socket.emit("typing", { roomId: activeRoom._id, isTyping: true })

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing", { roomId: activeRoom._id, isTyping: false })
    }, 1000)
  }

  const searchUsers = async (query: string) => {
    if (!query.trim() || !token) {
      setSearchResults([])
      return
    }

    try {
      const response = await fetch(`${API_URL}/chats/users/search?q=${encodeURIComponent(query)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (response.ok) {
        const data = await response.json()
        setSearchResults(data)
      }
    } catch (error) {
      // console.error(" Error searching users:", error)
    }
  }

  const createPrivateChat = (targetUser: User) => {
    if (socket && connectionStatus === "connected") {
      socket.emit("createPrivateChat", { targetUserId: targetUser._id })
      setShowUserSearch(false)
      setSearchQuery("")
      setSearchResults([])
    }
  }

  const addReaction = (messageId: string, emoji: string) => {
    if (socket && connectionStatus === "connected") {
      socket.emit("reactToMessage", { messageId, emoji })
    }
  }

  const insertEmoji = (emoji: string) => {
    setNewMessage((prev) => prev + emoji)
    // Don't close the picker, keep it open for multiple emoji selections
    messageInputRef.current?.focus()
  }

  const getFilteredEmojis = () => {
    if (!emojiSearchQuery.trim()) {
      return COMMON_EMOJIS
    }

    // Use an array of tuples instead of object literal to avoid duplicate key warnings
    // when emoji characters are not properly distinguished by the bundler
    const emojiNameEntries: Array<[string, string[]]> = [
      ['\u{1F600}', ['grinning', 'smile', 'happy']],
      ['\u{1F603}', ['grinning', 'smile', 'happy', 'smiley']],
      ['\u{1F604}', ['grinning', 'smile', 'happy', 'joy']],
      ['\u{1F601}', ['grinning', 'smile', 'happy', 'beaming']],
      ['\u{1F605}', ['grinning', 'smile', 'sweat', 'nervous']],
      ['\u{1F602}', ['joy', 'laugh', 'tears', 'funny']],
      ['\u{1F923}', ['rofl', 'laugh', 'rolling', 'funny']],
      ['\u{1F60A}', ['blush', 'smile', 'happy']],
      ['\u{1F607}', ['innocent', 'angel', 'halo']],
      ['\u{1F642}', ['slight', 'smile', 'happy']],
      ['\u{1F609}', ['wink', 'flirt']],
      ['\u{1F60C}', ['relieved', 'peaceful']],
      ['\u{1F60D}', ['heart', 'eyes', 'love']],
      ['\u{1F970}', ['smiling', 'hearts', 'love']],
      ['\u{1F618}', ['kiss', 'blow', 'love']],
      ['\u{1F617}', ['kiss', 'whistling']],
      ['\u{1F619}', ['kiss', 'smile']],
      ['\u{1F61A}', ['kiss', 'closed', 'eyes']],
      ['\u{1F60B}', ['yum', 'delicious', 'savoring']],
      ['\u{1F61B}', ['tongue', 'playful']],
      ['\u{1F61C}', ['tongue', 'wink', 'playful']],
      ['\u{1F61D}', ['tongue', 'wink', 'crazy']],
      ['\u{1F92A}', ['zany', 'crazy', 'goofy']],
      ['\u{1F928}', ['raised', 'eyebrow', 'suspicious']],
      ['\u{1F9D0}', ['monocle', 'thinking']],
      ['\u{1F913}', ['nerd', 'glasses']],
      ['\u{1F60E}', ['cool', 'sunglasses']],
      ['\u{1F929}', ['star', 'struck', 'excited']],
      ['\u{1F973}', ['party', 'celebration']],
      ['\u{1F60F}', ['smirk', 'mischievous']],
      ['\u{1F612}', ['unamused', 'annoyed']],
      ['\u{1F61E}', ['disappointed', 'sad']],
      ['\u{1F614}', ['pensive', 'sad']],
      ['\u{1F61F}', ['worried', 'concerned']],
      ['\u{1F615}', ['confused', 'slight', 'frown']],
      ['\u{1F641}', ['slight', 'frown', 'sad']],
      ['\u{1F623}', ['persevering', 'struggling']],
      ['\u{1F616}', ['confounded', 'frustrated']],
      ['\u{1F62B}', ['tired', 'exhausted']],
      ['\u{1F629}', ['weary', 'tired']],
      ['\u{1F97A}', ['pleading', 'puppy', 'eyes']],
      ['\u{1F622}', ['cry', 'tear', 'sad']],
      ['\u{1F62D}', ['sob', 'cry', 'tears']],
      ['\u{1F624}', ['huff', 'triumph', 'steam']],
      ['\u{1F620}', ['angry', 'mad']],
      ['\u{1F621}', ['rage', 'angry', 'red']],
      ['\u{1F92C}', ['swearing', 'cursing', 'symbols']],
      ['\u{1F92F}', ['exploding', 'head', 'mind', 'blown']],
      ['\u{1F633}', ['flushed', 'embarrassed']],
      ['\u{1F975}', ['hot', 'sweat']],
      ['\u{1F976}', ['cold', 'freezing']],
      ['\u{1F631}', ['scream', 'fear']],
      ['\u{1F628}', ['fearful', 'scared']],
      ['\u{1F630}', ['anxious', 'sweat']],
      ['\u{1F625}', ['sad', 'relieved']],
      ['\u{1F613}', ['downcast', 'sweat']],
      ['\u{1F917}', ['hug', 'embrace']],
      ['\u{1F914}', ['thinking', 'hmm']],
      ['\u{1F92D}', ['hand', 'over', 'mouth']],
      ['\u{1F92B}', ['shush', 'quiet']],
      ['\u{1F925}', ['lying', 'pinocchio']],
      ['\u{1F636}', ['no', 'mouth', 'silent']],
      ['\u{1F610}', ['neutral', 'expressionless']],
      ['\u{1F611}', ['expressionless', 'blank']],
      ['\u{1F62C}', ['grimace', 'awkward']],
      ['\u{1F644}', ['eye', 'roll', 'annoyed']],
      ['\u{1F62F}', ['hushed', 'surprised']],
      ['\u{1F626}', ['frowning', 'open', 'mouth']],
      ['\u{1F627}', ['anguished', 'shocked']],
      ['\u{1F62E}', ['open', 'mouth', 'surprised']],
      ['\u{1F632}', ['astonished', 'shocked']],
      ['\u{1F971}', ['yawn', 'tired']],
      ['\u{1F634}', ['sleep', 'zzz']],
      ['\u{1F924}', ['drool', 'sleep']],
      ['\u{1F62A}', ['sleepy', 'tired']],
      ['\u{1F635}', ['dizzy', 'knocked', 'out']],
      ['\u{1F910}', ['zipper', 'mouth', 'secret']],
      ['\u{1F974}', ['woozy', 'drunk']],
      ['\u{1F922}', ['nauseous', 'sick']],
      ['\u{1F92E}', ['vomit', 'sick']],
      ['\u{1F927}', ['sneeze', 'sick']],
      ['\u{1F637}', ['mask', 'sick']],
      ['\u{1F912}', ['thermometer', 'sick']],
      ['\u{1F915}', ['bandage', 'hurt']],
      ['\u{1F44D}', ['thumbs', 'up', 'good', 'yes']],
      ['\u{1F44E}', ['thumbs', 'down', 'bad', 'no']],
      ['\u{1F44C}', ['ok', 'okay', 'perfect']],
      ['\u270C\uFE0F', ['peace', 'victory']],
      ['\u{1F91E}', ['fingers', 'crossed', 'luck']],
      ['\u{1F91F}', ['love', 'you', 'sign']],
      ['\u{1F918}', ['rock', 'on', 'metal']],
      ['\u{1F919}', ['call', 'me', 'hang', 'loose']],
      ['\u{1F448}', ['point', 'left']],
      ['\u{1F449}', ['point', 'right']],
      ['\u{1F446}', ['point', 'up']],
      ['\u{1F447}', ['point', 'down']],
      ['\u261D\uFE0F', ['index', 'point', 'up']],
      ['\u270B', ['hand', 'stop']],
      ['\u{1F91A}', ['raised', 'back', 'hand']],
      ['\u{1F590}\uFE0F', ['hand', 'splayed']],
      ['\u{1F596}', ['vulcan', 'spock']],
      ['\u{1F44B}', ['wave', 'hello', 'goodbye']],
      ['\u{1F91D}', ['handshake', 'deal']],
      ['\u{1F44F}', ['clap', 'applause']],
      ['\u{1F64C}', ['praise', 'celebration']],
      ['\u{1F450}', ['open', 'hands']],
      ['\u{1F932}', ['palms', 'up']],
      ['\u{1F91C}', ['right', 'fist', 'bump']],
      ['\u{1F91B}', ['left', 'fist', 'bump']],
      ['\u270A', ['raised', 'fist']],
      ['\u{1F44A}', ['fist', 'bump']],
      ['\u{1F64F}', ['pray', 'thanks', 'please']],
      ['\u270D\uFE0F', ['write', 'writing']],
      ['\u{1F4AA}', ['muscle', 'strong', 'flex']],
      ['\u2764\uFE0F', ['heart', 'love', 'red']],
      ['\u{1F9E1}', ['orange', 'heart', 'love']],
      ['\u{1F49B}', ['yellow', 'heart', 'love']],
      ['\u{1F49A}', ['green', 'heart', 'love']],
      ['\u{1F499}', ['blue', 'heart', 'love']],
      ['\u{1F49C}', ['purple', 'heart', 'love']],
      ['\u{1F5A4}', ['black', 'heart']],
      ['\u{1F90D}', ['white', 'heart']],
      ['\u{1F90E}', ['brown', 'heart']],
      ['\u{1F494}', ['broken', 'heart', 'sad']],
      ['\u2763\uFE0F', ['heart', 'exclamation']],
      ['\u{1F495}', ['two', 'hearts', 'love']],
      ['\u{1F49E}', ['revolving', 'hearts']],
      ['\u{1F493}', ['beating', 'heart']],
      ['\u{1F497}', ['growing', 'heart']],
      ['\u{1F496}', ['sparkling', 'heart']],
      ['\u{1F498}', ['heart', 'arrow', 'cupid']],
      ['\u{1F49D}', ['heart', 'ribbon', 'gift']],
      ['\u{1F49F}', ['heart', 'decoration']]
    ]
    const emojiNames = new Map<string, string[]>(emojiNameEntries)

    const query = emojiSearchQuery.toLowerCase()
    return COMMON_EMOJIS.filter(emoji => {
      const names = emojiNames.get(emoji) || []
      return names.some(name => name.includes(query))
    })
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    const day = date.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" })
    return `${day} ${time}`
  }

  const getRoomIcon = (room: ChatRoom) => {
    switch (room.type) {
      case "private":
        return <MessageCircle className="h-4 w-4 text-purple-500" />
      case "help":
        return <Users className="h-4 w-4 text-blue-500" />
      case "contest":
        return <Zap className="h-4 w-4 text-green-500" />
      case "interview":
        return <Shield className="h-4 w-4 text-red-500" />
      default:
        return <Hash className="h-4 w-4 text-gray-500" />
    }
  }

  const getConnectionStatusIcon = () => {
    switch (connectionStatus) {
      case "connected":
        return <Wifi className="h-4 w-4 text-emerald-500" />
      case "connecting":
        return <Wifi className="h-4 w-4 text-amber-500 animate-pulse" />
      case "disconnected":
        return <WifiOff className="h-4 w-4 text-gray-500" />
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <WifiOff className="h-4 w-4 text-gray-500" />
    }
  }

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case "connected":
        return "Connected"
      case "connecting":
        return "Connecting..."
      case "disconnected":
        return "Disconnected"
      case "error":
        return `Error${reconnectAttempts > 0 ? ` (Retry ${reconnectAttempts}/5)` : ""}`
      default:
        return "Unknown"
    }
  }

  if (!token || !user) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark
        ? 'bg-black border border-white/10'
        : 'bg-black border border-white/10'
        }`}>
        <div className={`text-center p-8 rounded-2xl shadow-2xl border backdrop-blur-sm ${isDark
          ? 'bg-black/80 border-slate-700'
          : 'bg-white/90 border-white/50'
          }`}>
          <div className="relative mb-6">
            <div className={`absolute inset-0 rounded-full blur-xl ${isDark ? 'bg-purple-500/20' : 'bg-blue-500/20'
              }`}></div>
            <MessageCircle className={`relative h-16 w-16 mx-auto ${isDark ? 'text-purple-400' : 'text-blue-500'
              }`} />
          </div>
          <h2 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'
            }`}>Authentication Required</h2>
          <p className={`text-lg mb-4 ${isDark ? 'text-slate-300' : 'text-gray-600'
            }`}>Please log in to access the chat feature. If already logged in , please refresh once..</p>
          <p className={`text-sm font-mono px-4 py-2 rounded-lg ${isDark ? 'text-red-400 bg-red-900/20' : 'text-red-600 bg-red-50'
            }`}>
            Authentication token is missing
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`h-screen flex transition-all duration-300 relative overflow-hidden ${isDark
        ? 'bg-[#0a0a0c] border border-white/5'
        : 'bg-slate-50 border border-gray-200'
        }`}
      style={{ height: "calc(100vh - 64px)" }}
    >
      {/* Background Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full blur-[120px] transition-colors duration-1000 ${isDark ? 'bg-purple-900/20' : 'bg-blue-100/50'
          } animate-blob-move`}></div>
        <div className={`absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full blur-[120px] transition-colors duration-1000 ${isDark ? 'bg-blue-900/20' : 'bg-purple-100/50'
          } animate-blob-move2`}></div>
      </div>
      {/* Sticky Back to Chats Button - Mobile Only */}
      {activeRoom && (
        <button
          onClick={() => {
            setIsSidebarShrunk(false);
            setIsSidebarOpen(true);
            setActiveRoom(null); // Optional: clear active room to go back to room list
          }}
          className={`md:hidden fixed top-20 left-4 z-50 flex items-center space-x-2 px-3 py-2 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 ${isDark
            ? 'bg-black/95 text-white border border-slate-600 hover:bg-purple-600 hover:border-purple-500'
            : 'bg-white/95 text-gray-800 border border-gray-300 hover:bg-blue-600 hover:text-white hover:border-blue-500'
            } backdrop-blur-sm`}
          title="Back to Chats"
        >
          <svg className="h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="text-sm font-medium">Back</span>
        </button>
      )}

      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } fixed lg:relative lg:translate-x-0 ${isSidebarShrunk ? 'w-16' : 'w-full sm:w-80 lg:w-80'
          } h-full flex flex-col transition-all duration-300 z-40 ${isDark
            ? 'bg-[#0f1115]/80 border-white/5'
            : 'bg-white/80 border-gray-200'
          } backdrop-blur-2xl border-r shadow-2xl relative overflow-hidden`}
      >
        {/* Sidebar Header Glow */}
        {isDark && !isSidebarShrunk && (
          <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-purple-500/5 to-transparent pointer-events-none"></div>
        )}
        {/* Header */}
        <div className={`p-4 sm:p-6 border-b ${isDark ? 'border-slate-700' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            {/* Shrink/Expand Button (mobile only) */}
            <div className="md:hidden flex items-center space-x-2">
              <button
                onClick={() => setIsSidebarShrunk(!isSidebarShrunk)}
                className={`p-2 rounded-lg transition-all duration-200 ${isDark
                  ? 'text-slate-400 hover:text-purple-400 hover:bg-slate-700'
                  : 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
                  }`}
                title={isSidebarShrunk ? 'Expand sidebar' : 'Shrink sidebar'}
              >
                {isSidebarShrunk ? <Maximize2 className="h-5 w-5" /> : <Minimize2 className="h-5 w-5" />}
              </button>
            </div>

            {!isSidebarShrunk && (
              <>
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <div className={`p-1.5 sm:p-2 rounded-xl ${isDark ? 'bg-black border border-white/10' : 'bg-black border border-white/10'
                    }`}>
                    <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <h1 className={`text-lg sm:text-2xl font-bold bg-black border border-white/10 ${isDark
                    ? 'from-purple-400 to-blue-400'
                    : 'from-blue-600 to-purple-600'
                    } bg-clip-text text-transparent`}>
                    Discord Coding
                  </h1>
                </div>
                <div className="flex items-center space-x-1 sm:space-x-2">
                  <button
                    onClick={() => setShowUserSearch(!showUserSearch)}
                    className={`p-1.5 sm:p-2 rounded-lg transition-all duration-200 ${isDark
                      ? 'text-slate-400 hover:text-purple-400 hover:bg-slate-700'
                      : 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
                      }`}
                    title="Start Private Chat"
                  >
                    <UserPlus className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                  <button
                    onClick={() => setShowCreateRoom(!showCreateRoom)}
                    className={`p-1.5 sm:p-2 rounded-lg transition-all duration-200 ${isDark
                      ? 'text-slate-400 hover:text-purple-400 hover:bg-slate-700'
                      : 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
                      }`}
                    title="Create Room"
                  >
                    <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Connection Status */}
          <div className={`mb-4 sm:mb-6 p-3 sm:p-4 rounded-xl border backdrop-blur-sm ${isDark
            ? 'bg-slate-700/50 border-slate-600'
            : connectionStatus === "connected"
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-gray-50 border-gray-200'
            }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 sm:space-x-3">
                {getConnectionStatusIcon()}
                <span className={`text-xs sm:text-sm font-medium ${isDark
                  ? 'text-slate-200'
                  : connectionStatus === "connected"
                    ? 'text-emerald-800'
                    : 'text-gray-800'
                  }`}>
                  {getConnectionStatusText()}
                </span>
              </div>
              {connectionStatus === "error" && (
                <button
                  onClick={connectSocket}
                  className={`text-xs px-3 py-1 rounded-md transition-colors ${isDark
                    ? 'bg-purple-600 text-white hover:bg-purple-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                >
                  Retry
                </button>
              )}
            </div>
            {lastError && (
              <div className={`mt-2 text-xs ${isDark ? 'text-red-400' : 'text-red-600'
                }`}>
                {lastError}
              </div>
            )}
          </div>

          {/* User Search */}
          {showUserSearch && (
            <div className={`mb-4 sm:mb-6 p-3 sm:p-4 rounded-xl border ${isDark
              ? 'bg-slate-700/50 border-slate-600'
              : 'bg-orange-50 border-orange-200'
              }`}>
              <div className="relative mb-3">
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${isDark ? 'text-slate-400' : 'text-gray-500'
                  }`} />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    searchUsers(e.target.value)
                  }}
                  className={`w-full pl-10 pr-4 py-2 sm:py-3 rounded-lg border transition-all duration-200 text-sm sm:text-base ${isDark
                    ? 'bg-black text-slate-100 border-slate-600 focus:border-purple-500 placeholder-slate-400'
                    : 'bg-white text-gray-900 border-gray-300 focus:border-blue-500 placeholder-gray-500'
                    } focus:ring-2 focus:ring-opacity-50`}
                />
              </div>
              {searchResults.length > 0 && (
                <div className={`max-h-48 overflow-y-auto rounded-lg border ${isDark
                  ? 'bg-black border-slate-600'
                  : 'bg-white border-gray-200'
                  }`}>
                  {searchResults.map((searchUser) => (
                    <button
                      key={searchUser._id}
                      onClick={() => createPrivateChat(searchUser)}
                      className={`w-full p-3 text-left flex items-center space-x-3 border-b last:border-b-0 transition-colors ${isDark
                        ? 'hover:bg-slate-700 border-slate-600'
                        : 'hover:bg-gray-50 border-gray-200'
                        }`}
                    >
                      <div className="w-9 h-9 bg-black border border-white/10 rounded-full flex items-center justify-center text-white text-sm font-medium">
                        {searchUser.username[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className={`font-medium ${isDark ? 'text-slate-100' : 'text-gray-900'
                          }`}>
                          {searchUser.username}
                        </div>
                        <div className={`text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'
                          }`}>
                          {searchUser.stats?.problemsSolved.total || 0} problems solved
                        </div>
                      </div>
                      {searchUser.ratings?.globalRank && (
                        <div className={`text-xs px-2 py-1 rounded-full ${isDark ? 'bg-slate-600 text-slate-300' : 'bg-gray-100 text-gray-600'
                          }`}>
                          #{searchUser.ratings.globalRank}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Create Room */}
          {showCreateRoom && (
            <div className={`mb-6 p-4 rounded-xl border ${isDark
              ? 'bg-slate-700/50 border-slate-600'
              : 'bg-blue-50 border-blue-200'
              }`}>
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-200' : 'text-gray-700'
                    }`}>
                    Room Name
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border transition-all duration-200 ${isDark
                      ? 'bg-black text-slate-100 border-slate-600 focus:border-purple-500'
                      : 'bg-white text-gray-900 border-gray-300 focus:border-blue-500'
                      } focus:ring-2 focus:ring-opacity-50`}
                    placeholder="e.g., LeetCode Warriors"
                    required
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-200' : 'text-gray-700'
                    }`}>
                    Description
                  </label>
                  <input
                    type="text"
                    value={roomDescription}
                    onChange={(e) => setRoomDescription(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border transition-all duration-200 ${isDark
                      ? 'bg-black text-slate-100 border-slate-600 focus:border-purple-500'
                      : 'bg-white text-gray-900 border-gray-300 focus:border-blue-500'
                      } focus:ring-2 focus:ring-opacity-50`}
                    placeholder="Brief description of the room"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-200' : 'text-gray-700'
                    }`}>
                    Type
                  </label>
                  <select
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value as ChatRoom["type"])}
                    className={`w-full px-3 py-2 rounded-lg border transition-all duration-200 ${isDark
                      ? 'bg-black text-slate-100 border-slate-600 focus:border-purple-500'
                      : 'bg-white text-gray-900 border-gray-300 focus:border-blue-500'
                      } focus:ring-2 focus:ring-opacity-50`}
                  >
                    <option value="general">General</option>
                    <option value="help">Help</option>
                    <option value="contest">Contest</option>
                    <option value="interview">Interview</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                {roomError && (
                  <div className={`text-sm p-2 rounded ${isDark ? 'text-red-400 bg-red-900/20' : 'text-red-600 bg-red-50'
                    }`}>
                    {roomError}
                  </div>
                )}
                <div className="flex space-x-3 pt-2">
                  <button
                    type="submit"
                    disabled={roomCreating}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${isDark
                      ? 'bg-purple-600 text-white hover:bg-purple-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                  >
                    {roomCreating ? "Creating..." : "Create Room"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateRoom(false)}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${isDark
                      ? 'bg-slate-600 text-slate-200 hover:bg-slate-500'
                      : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                      }`}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Rooms List */}
        <div className="flex-1 overflow-y-auto">
          {rooms.map((room) => (
            <button
              key={room._id}
              onClick={() => {
                setActiveRoom(room)
                // On mobile (screen width < md), shrink sidebar to show mobile overlay
                if (window.innerWidth < 768) {
                  setIsSidebarShrunk(true)
                  setIsSidebarOpen(false)
                } else {
                  setIsSidebarOpen(false) // Close sidebar on mobile after selection
                }
              }}
              className={`w-full ${isSidebarShrunk ? 'p-2' : 'p-3 mx-2 my-1 w-[calc(100%-16px)]'} text-left flex items-center ${isSidebarShrunk ? 'justify-center rounded-none' : 'space-x-3 rounded-xl'} transition-all duration-300 group ${isDark
                ? activeRoom?._id === room._id
                  ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.1)]"
                  : "hover:bg-white/5 border border-transparent"
                : activeRoom?._id === room._id
                  ? "bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 shadow-sm"
                  : "hover:bg-gray-100/50 border border-transparent"
                }`}
              title={isSidebarShrunk ? room.name : undefined}
            >
              <div className="flex-shrink-0">{getRoomIcon(room)}</div>
              {!isSidebarShrunk && (
                <>
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium truncate ${isDark ? "text-slate-100" : "text-gray-900"
                      }`}>
                      {room.name}
                    </div>
                    <div className={`text-sm flex items-center space-x-2 mt-1 ${isDark ? "text-slate-400" : "text-gray-600"
                      }`}>
                      <span>{room.participants.length} members</span>
                      {room.messageCount > 0 && <span>• {room.messageCount} messages</span>}
                    </div>
                  </div>
                  {room.isPrivate && <Lock className="h-3 w-3 text-gray-500" />}
                </>
              )}
            </button>
          ))}
        </div>

        {/* Online Users */}
        <div className={`p-4 border-t ${isDark
          ? "border-slate-700 bg-black/50"
          : "border-gray-200 bg-gray-50/50"
          }`}>
          <h3 className={`text-sm font-semibold mb-3 flex items-center space-x-2 ${isDark ? "text-slate-200" : "text-gray-700"
            }`}>
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span>Online Users ({onlineUsers.length})</span>
          </h3>
          <div className="space-y-2 max-h-36 overflow-y-auto">
            {onlineUsers.length > 0 ? (
              onlineUsers.map((onlineUser) => (
                <div key={onlineUser._id} className="flex items-center space-x-3">
                  <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
                  <span className={`text-sm truncate ${isDark ? "text-slate-300" : "text-gray-700"
                    }`}>
                    {onlineUser.username}
                  </span>
                </div>
              ))
            ) : (
              <p className={`text-sm ${isDark ? "text-slate-500" : "text-gray-500"
                }`}>
                No users online
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col h-full min-w-0 relative z-10 transition-all duration-500 overflow-hidden ${isSidebarShrunk ? 'lg:ml-2' : ''
        }`}>
        {!activeRoom ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-fade-in relative z-10">
            <div className={`relative mb-8 group cursor-default transition-transform duration-500 hover:scale-110`}>
              <div className={`absolute inset-0 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity ${isDark ? 'bg-purple-500' : 'bg-blue-500'
                }`}></div>
              <div className={`relative p-8 rounded-[40px] border backdrop-blur-3xl shadow-2xl ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100 shadow-xl'
                }`}>
                <MessageSquare className={`h-24 w-24 ${isDark ? 'text-purple-400' : 'text-blue-500'}`} />
              </div>
            </div>
            <h2 className={`text-4xl font-extrabold tracking-tight mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Your Space, Your Voice
            </h2>
            <p className={`text-lg max-w-md mx-auto leading-relaxed opacity-60 ${isDark ? 'text-slate-300' : 'text-gray-600'}`}>
              Select a room from the sidebar or start a private conversation to begin.
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className={`sticky top-0 z-30 p-4 border-b transition-colors duration-300 backdrop-blur-2xl ${isDark ? "border-white/5 bg-[#0a0a0c]/60 shadow-lg shadow-black/20" : "border-gray-200 bg-white/60 shadow-sm"
              }`}>
              <div className="flex items-center justify-between mx-auto max-w-[1200px]">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => setIsSidebarOpen(true)}
                    className="lg:hidden p-2.5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                  <div className="flex items-center space-x-3.5 group">
                    <div className={`p-3 rounded-2xl shadow-inner transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 ${isDark ? 'bg-white/5 ring-1 ring-white/10' : 'bg-gray-100 ring-1 ring-gray-200'
                      }`}>
                      {getRoomIcon(activeRoom)}
                    </div>
                    <div>
                      <h2 className={`text-lg font-bold tracking-tight ${isDark ? "text-white" : "text-gray-900"}`}>
                        {activeRoom.name}
                      </h2>
                      <div className="flex items-center space-x-3 mt-0.5">
                        <p className={`text-xs flex items-center space-x-1.5 font-medium ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                          <Users className="h-3 w-3" />
                          <span>{activeRoom.participants.length} <span className="hidden sm:inline">members</span></span>
                        </p>
                        <div className={`h-1 w-1 rounded-full ${isDark ? 'bg-white/20' : 'bg-gray-300'}`}></div>
                        <div className={`flex items-center space-x-1.5 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-bold ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                          }`}>
                          <div className={`h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse`}></div>
                          <span>{connectionStatus}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex items-center space-x-2">
                  <button className={`p-2.5 rounded-xl transition-all ${isDark ? 'hover:bg-white/5 text-slate-400' : 'hover:bg-gray-100 text-gray-500'}`}>
                    <Settings className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Messages Container */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8 relative custom-scrollbar flex flex-col">
              <div className="absolute inset-0 z-0 opacity-20 pointer-events-none overflow-hidden">
                <div className={`absolute top-1/4 -left-20 w-[400px] h-[400px] rounded-full blur-[120px] ${isDark ? 'bg-purple-500/10' : 'bg-blue-500/5'}`}></div>
                <div className={`absolute bottom-1/4 -right-20 w-[400px] h-[400px] rounded-full blur-[120px] ${isDark ? 'bg-blue-500/10' : 'bg-purple-500/5'}`}></div>
              </div>

              {messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center opacity-40 animate-fade-in relative z-10">
                  <div className={`p-6 rounded-full border-2 border-dashed mb-4 ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
                    <MessageSquare size={48} />
                  </div>
                  <p className="text-sm font-medium">No messages yet. Lead the way!</p>
                </div>
              ) : (
                <div className="max-w-[1200px] w-full mx-auto relative z-10 flex flex-col space-y-8">
                  {messages.map((message) => {
                    const isMe = message.sender._id === (user?.id || user?._id) || message.sender.id === (user?.id || user?._id)
                    return (
                      <div key={message._id} className={`group flex items-start space-x-4 animate-fade-in ${isMe ? "flex-row-reverse space-x-reverse" : ""}`}>
                        {/* Avatar */}
                        <div className="flex-shrink-0 relative group/avatar">
                          <div className={`absolute -inset-1 rounded-full blur-md opacity-0 group-hover/avatar:opacity-40 transition-opacity ${isDark ? 'bg-purple-500' : 'bg-blue-500'}`}></div>
                          <img
                            src={message.sender.profile?.avatar && !message.sender.profile.avatar.startsWith('default:')
                              ? message.sender.profile.avatar
                              : "https://thumbs.dreamstime.com/b/default-avatar-profile-icon-vector-social-media-user-photo-183042379.jpg"}
                            alt={message.sender.username}
                            className="relative w-11 h-11 rounded-2xl object-cover border-2 border-transparent ring-2 ring-white/10 shadow-lg transition-transform duration-300 group-hover:scale-105"
                            onError={e => { e.currentTarget.src = "https://thumbs.dreamstime.com/b/default-avatar-profile-icon-vector-social-media-user-photo-183042379.jpg"; }}
                          />
                        </div>

                        <div className="flex-1 min-w-0 max-w-[85%] sm:max-w-xl">
                          {/* Message Header */}
                          <div className={`flex items-center space-x-2 mb-1.5 ${isMe ? "justify-end" : ""}`}>
                            <span className={`text-xs font-bold tracking-wide ${isDark ? "text-slate-200" : "text-gray-900"}`}>
                              {message.sender.username}
                            </span>
                            <span className={`text-[10px] font-medium opacity-40 ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                              {formatTime(message.createdAt)}
                            </span>
                          </div>

                          {/* Message Body */}
                          <div className={`relative p-4 rounded-3xl transition-all duration-300 shadow-sm ${isMe
                            ? `bg-gradient-to-br from-indigo-600 to-purple-700 text-white ml-auto rounded-tr-none shadow-[0_4px_20px_rgba(99,102,241,0.25)]`
                            : isDark
                              ? "bg-white/5 border border-white/10 text-slate-100 rounded-tl-none backdrop-blur-md hover:bg-white/[0.08]"
                              : "bg-white border border-gray-100 text-gray-900 rounded-tl-none shadow-md"
                            }`}>
                            {message.replyTo && (
                              <div className={`mb-3 p-2.5 rounded-2xl border-l-[3px] text-xs transition-colors ${isDark ? "bg-black/20 border-purple-500 text-slate-300" : "bg-blue-50 border-blue-500 text-blue-900"
                                }`}>
                                <div className="flex items-center font-bold mb-1 opacity-80 uppercase tracking-tighter text-[9px]">
                                  <CornerUpLeft className="h-3 w-3 mr-1" />
                                  Reply to {message.replyTo.sender.username}
                                </div>
                                <div className="truncate opacity-75">{message.replyTo.content}</div>
                              </div>
                            )}

                            {message.type === "code" && message.language && (
                              <div className="flex items-center space-x-2 mb-3 text-[10px] font-black uppercase tracking-widest opacity-60">
                                <Code size={12} />
                                <span>{message.language}</span>
                              </div>
                            )}
                            <p className={`whitespace-pre-wrap break-words leading-relaxed text-[15px] font-medium ${message.type === 'code' ? 'font-mono' : ''}`}>
                              {message.content}
                            </p>
                          </div>

                          {/* Footer Actions / Reactions */}
                          <div className={`flex items-center mt-2 ${isMe ? "justify-end space-x-reverse" : ""} space-x-3`}>
                            {message.reactions.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {Object.entries(message.reactions.reduce((acc, r) => {
                                  acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                                  return acc;
                                }, {} as Record<string, number>)).map(([emoji, count]) => (
                                  <button
                                    key={emoji}
                                    onClick={() => addReaction(message._id, emoji)}
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-all ${isDark ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10' : 'bg-gray-100 border-gray-200 text-gray-700'
                                      }`}
                                  >
                                    {emoji} <span className="ml-1 opacity-60">{count}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className={`flex items-center opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0`}>
                              <button onClick={() => setReplyTo(message)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-white/5 text-slate-400' : 'hover:bg-gray-100 text-gray-500'}`} title="Reply">
                                <Reply className="h-3.5 w-3.5" />
                              </button>
                              <button onClick={() => addReaction(message._id, "\u2764\uFE0F")} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-red-500/10 text-slate-400 hover:text-red-400' : 'hover:bg-red-50 text-gray-500 hover:text-red-500'}`} title="Love">
                                <Heart className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}

                  {isTyping[activeRoom._id]?.length > 0 && (
                    <div className="flex items-center space-x-2 animate-pulse pl-12 py-2">
                      <div className="flex space-x-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        {isTyping[activeRoom._id].map(u => u.username).join(', ')} typing...
                      </span>
                    </div>
                  )}
                  <div ref={messagesEndRef} className="h-4" />
                </div>
              )}
            </div>

            {/* Input Overlay Wrapper */}
            <div className="relative z-20">
              {activeRoom.participants.some(p => (p._id || p) === user?._id || (p.id || p) === user?._id) ? (
                <div className={`p-4 sm:p-8 pt-0 transition-all duration-300 ${isDark ? "bg-gradient-to-t from-[#0a0a0c] to-transparent" : "bg-gradient-to-t from-slate-50 to-transparent"}`}>
                  <div className="max-w-[900px] mx-auto">
                    {replyTo && (
                      <div className={`mb-3 p-3.5 rounded-3xl flex items-center justify-between animate-slide-in-up backdrop-blur-3xl border ${isDark ? "bg-white/5 border-white/10 shadow-2xl" : "bg-blue-50 border-blue-200 shadow-lg"
                        }`}>
                        <div className="flex-1 min-w-0 pl-2">
                          <span className={`text-[10px] font-black uppercase tracking-widest flex items-center mb-1 ${isDark ? "text-purple-400" : "text-blue-600"}`}>
                            <Reply className="h-3 w-3 mr-2" />
                            Replying to {replyTo.sender.username}
                          </span>
                          <p className="text-xs truncate opacity-60 ml-5 leading-tight">{replyTo.content}</p>
                        </div>
                        <button onClick={() => setReplyTo(null)} className={`p-2 rounded-2xl transition-all ${isDark ? 'hover:bg-white/10' : 'hover:bg-white shadow-sm'}`}>
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    <div className={`relative flex items-end space-x-2 p-3 rounded-[32px] shadow-2xl transition-all duration-500 group/input ring-1 ${isDark
                      ? "bg-[#12141a]/95 ring-white/10 focus-within:ring-purple-500/50 shadow-purple-900/10"
                      : "bg-white ring-gray-200 focus-within:ring-blue-500/50 shadow-blue-900/5"
                      } backdrop-blur-3xl`}>
                      <button
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className={`p-3 rounded-2xl transition-all duration-300 hover:scale-110 active:scale-90 ${isDark ? "hover:bg-white/10 text-slate-400" : "hover:bg-gray-100 text-gray-500"
                          }`}
                      >
                        <Smile className="h-6 w-6" />
                      </button>

                      <div className="flex-1 relative">
                        <textarea
                          ref={messageInputRef}
                          value={newMessage}
                          onChange={(e) => { setNewMessage(e.target.value); handleTyping(); }}
                          onKeyPress={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                          rows={1}
                          placeholder={`Message ${activeRoom.name}...`}
                          disabled={!activeRoom || connectionStatus !== "connected" || isSendingMessage}
                          className="w-full px-1 py-3 bg-transparent border-none focus:ring-0 resize-none text-[16px] max-h-[30vh] custom-scrollbar font-medium"
                          style={{ minHeight: '44px' }}
                        />

                        {showEmojiPicker && (
                          <div ref={emojiPickerRef} className={`absolute bottom-[calc(100%+30px)] left-0 w-72 sm:w-80 rounded-[32px] border shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] backdrop-blur-3xl z-50 overflow-hidden animate-slide-in-up transition-all ${isDark ? "bg-[#181a21]/98 border-white/10" : "bg-white/98 border-gray-100"
                            }`}>
                            <div className="p-5 border-b border-white/5 flex items-center space-x-3">
                              <Search className="h-4 w-4 opacity-40" />
                              <input
                                type="text"
                                placeholder="Find an emoji..."
                                value={emojiSearchQuery}
                                onChange={(e) => setEmojiSearchQuery(e.target.value)}
                                className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-bold"
                              />
                            </div>
                            <div className="p-3 max-h-[280px] overflow-y-auto grid grid-cols-7 gap-1.5 custom-scrollbar">
                              {getFilteredEmojis().map((emoji, i) => (
                                <button key={i} onClick={() => insertEmoji(emoji)} className="aspect-square flex items-center justify-center hover:bg-white/10 rounded-2xl text-xl transition-all duration-300 hover:scale-125 hover:-rotate-6 active:scale-95">{emoji}</button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={sendMessage}
                        disabled={!newMessage.trim() || connectionStatus !== "connected" || isSendingMessage}
                        className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 disabled:opacity-30 disabled:scale-90 hover:scale-110 active:scale-95 ${isDark
                          ? "bg-gradient-to-tr from-purple-500 via-indigo-600 to-blue-600 text-white shadow-[0_8px_20px_rgba(147,51,234,0.4)]"
                          : "bg-gradient-to-tr from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-500/30"
                          }`}
                      >
                        {isSendingMessage ? (
                          <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Send className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 sm:p-12 animate-fade-in">
                  <div className={`max-w-xl mx-auto p-8 rounded-[40px] border shadow-2xl backdrop-blur-2xl flex flex-col items-center text-center ${isDark ? "bg-white/5 border-white/10 shadow-black/40" : "bg-white border-gray-100 shadow-xl"
                    }`}>
                    <div className={`p-5 rounded-3xl mb-6 shadow-inner ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'}`}>
                      <Lock size={40} className="text-purple-500 animate-pulse" />
                    </div>
                    <h3 className="text-2xl font-black tracking-tight mb-3">Entrance Restricted</h3>
                    <p className="text-sm opacity-60 mb-8 max-w-xs leading-relaxed font-medium">Join this community to unlock the conversation and share your insights.</p>
                    <button
                      onClick={async () => {
                        setJoiningRoom(true);
                        try {
                          const response = await fetch(`${API_URL}/chats/rooms/${activeRoom._id}/join`, {
                            method: "POST", headers: { Authorization: `Bearer ${token}` },
                          });
                          if (response.ok) window.location.reload();
                        } finally { setJoiningRoom(false); }
                      }}
                      disabled={joiningRoom}
                      className="w-full py-4 rounded-3xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white font-black uppercase tracking-widest text-xs shadow-2xl shadow-purple-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                      {joiningRoom ? "Processing..." : "Join Now"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Chat
