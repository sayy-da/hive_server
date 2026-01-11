import { Room, Client } from 'colyseus'
import { chatService } from '../../dependencyInjector'
import { verifyToken } from '../../utils/JWT'

export class ChatRoom extends Room {
  // Store user info for each client
  private clientUserMap = new Map<string, { userId: string; companyId: string }>()

  onCreate(options: any) {
    console.log('[ChatRoom] 🏠 Chat room created')
    this.setPatchRate(100) // Update every 100ms for chat
    this.maxClients = 1000 // Allow many users in chat

    // Handle chat messages
    this.onMessage('send_message', (client, message: { conversationId: string; content: string; messageType?: string }) => {
      const userInfo = this.clientUserMap.get(client.sessionId)
      if (!userInfo) return
      this.handleSendMessage(client, message, userInfo)
    })

    // Handle typing indicators
    this.onMessage('typing', (client, message: { conversationId: string; isTyping: boolean }) => {
      const userInfo = this.clientUserMap.get(client.sessionId)
      if (!userInfo) return
      this.handleTyping(client, message, userInfo)
    })

    // Handle WebRTC signaling (offer/answer/ICE/end/invite)
    this.onMessage('webrtc_signal', (client, message: {
      conversationId: string
      type: 'offer' | 'answer' | 'candidate' | 'end' | 'invite' | 'participant_joined' | 'participant_list'
      sdp?: any
      candidate?: any
      callType?: 'audio' | 'video'
      targetUserId?: string
      participantId?: string
      participantIds?: string[]
    }) => {
      const userInfo = this.clientUserMap.get(client.sessionId)
      if (!userInfo) {
        console.error(`[ChatRoom] ❌ Received webrtc_signal from client ${client.sessionId} but no user info found!`)
        return
      }
      console.log(`[ChatRoom] 📥 Received webrtc_signal message from client ${client.sessionId} (userId: ${userInfo.userId}):`, {
        type: message.type,
        conversationId: message.conversationId,
        callType: message.callType,
        targetUserId: message.targetUserId,
        hasSdp: !!message.sdp,
        hasCandidate: !!message.candidate
      });
      // Call handleWebRTCSignal and catch any errors
      this.handleWebRTCSignal(client, message, userInfo).catch((error) => {
        console.error(`[ChatRoom] ❌ Unhandled error in handleWebRTCSignal:`, error);
        console.error(`[ChatRoom] Error stack:`, error.stack);
      });
    })
  }

  async onAuth(client: Client, options: any, request: any) {
    // Verify JWT token from options
    try {
      const token = options.token || request.headers?.authorization?.replace('Bearer ', '')
      if (!token) {
        throw new Error('No token provided')
      }

      const payload = await verifyToken(token)
      const { sub, role, companyId } = payload as {
        sub: string
        role: string
        companyId?: string
      }

      if (role !== 'employee' || !companyId) {
        throw new Error('Invalid token for employee')
      }

      // Store user info
      this.clientUserMap.set(client.sessionId, { userId: sub, companyId })

      return { userId: sub, companyId }
    } catch (error) {
      console.error('[ChatRoom] Auth failed:', error)
      throw error
    }
  }

  async onJoin(client: Client, options: any, auth: any) {
    const userInfo = this.clientUserMap.get(client.sessionId)
    if (!userInfo) {
      client.leave(1000, 'Authentication failed')
      return
    }

    console.log(`[ChatRoom] User ${userInfo.userId} joined chat room`)
  }

  private async handleSendMessage(
    client: Client,
    data: { conversationId: string; content: string; messageType?: string },
    userInfo: { userId: string; companyId: string }
  ) {
    try {
      const message = await chatService.sendMessage(
        data.conversationId,
        userInfo.userId,
        data.content,
        (data.messageType as 'text' | 'image' | 'file') || 'text'
      )

      // Get conversation to find the other participant
      const conversations = await chatService.getConversations(userInfo.userId, userInfo.companyId)
      const foundConversation = conversations.find(
        (conv: any) => conv._id?.toString() === data.conversationId || conv.toString() === data.conversationId
      )

      if (!foundConversation) {
        client.send('error', { message: 'Conversation not found' })
        return
      }

      // Find the other participant
      const participants = foundConversation.participants || []
      const otherParticipant = participants.find(
        (p: any) => {
          const pId = (p._id?.toString() || p.toString() || p)
          return pId !== userInfo.userId
        }
      )
      const otherParticipantId = otherParticipant?._id?.toString() || (typeof otherParticipant === 'string' ? otherParticipant : null)

      console.log('[ChatRoom] Message sent:', {
        conversationId: data.conversationId,
        senderId: userInfo.userId,
        otherParticipantId,
        messageId: (message as any)._id
      })

      // Send message to sender so they see it immediately
      client.send('new_message', message)

      // Send to other participant if they're in the room
      if (otherParticipantId) {
        this.clients.forEach((c) => {
          const cUserInfo = this.clientUserMap.get(c.sessionId)
          if (cUserInfo && cUserInfo.userId === otherParticipantId) {
            console.log('[ChatRoom] Sending message to other participant:', otherParticipantId)
            c.send('new_message', message)
          }
        })
      }

      // Update conversation list for both participants
      this.clients.forEach((c) => {
        const cUserInfo = this.clientUserMap.get(c.sessionId)
        if (cUserInfo && (cUserInfo.userId === userInfo.userId || cUserInfo.userId === otherParticipantId)) {
          c.send('conversation_updated', foundConversation)
        }
      })
    } catch (error) {
      console.error('[ChatRoom] Error sending message:', error)
      client.send('error', { message: 'Failed to send message' })
    }
  }

  private handleTyping(
    client: Client,
    data: { conversationId: string; isTyping: boolean },
    userInfo: { userId: string; companyId: string }
  ) {
    // Broadcast typing indicator to other participants in the conversation
    this.clients.forEach((c) => {
      if (c.sessionId !== client.sessionId) {
        c.send('user_typing', {
          userId: userInfo.userId,
          conversationId: data.conversationId,
          isTyping: data.isTyping,
        })
      }
    })
  }

  private async handleWebRTCSignal(
    client: Client,
    data: {
      conversationId: string
      type: 'offer' | 'answer' | 'candidate' | 'end' | 'invite' | 'participant_joined' | 'participant_list'
      sdp?: any
      candidate?: any
      callType?: 'audio' | 'video'
      targetUserId?: string
      participantId?: string
      participantIds?: string[]
    },
    userInfo: { userId: string; companyId: string }
  ) {
    try {
      console.log(`[ChatRoom] 🔍 Starting handleWebRTCSignal for ${data.type} from ${userInfo.userId}`);
      
      // For group calls with targetUserId, we can forward signals even if the sender isn't in the conversation
      // This allows invited members to send answer/candidate signals to the inviter
      let foundConversation = null;
      let otherParticipantId = null;
      let recipientId = data.targetUserId || null;
      
      if (data.targetUserId) {
        // For group calls: If we have targetUserId, try to find the conversation from the target user's perspective
        // or just use targetUserId as the recipient
        console.log(`[ChatRoom] 📍 Group call signal with targetUserId: ${data.targetUserId}`);
        
        // Try to find the conversation from the sender's perspective first
        const conversations = await chatService.getConversations(userInfo.userId, userInfo.companyId)
        foundConversation = conversations.find(
          (conv: any) => conv._id?.toString() === data.conversationId || conv.toString() === data.conversationId
        )
        
        if (!foundConversation) {
          // If not found, try to find from target user's perspective (for group calls)
          console.log(`[ChatRoom] ⚠️ Conversation not found for sender ${userInfo.userId}, checking if it's a group call...`);
          // For group calls, we can still forward the signal using targetUserId
          // The conversation might be between the inviter and another participant
          recipientId = data.targetUserId;
          console.log(`[ChatRoom] ✅ Using targetUserId ${recipientId} as recipient for group call signal`);
        } else {
          const participants = foundConversation.participants || []
          const otherParticipant = participants.find((p: any) => {
            const pId = (p._id?.toString() || p.toString() || p)
            return pId !== userInfo.userId
          })
          otherParticipantId =
            otherParticipant?._id?.toString() || (typeof otherParticipant === 'string' ? otherParticipant : null)
          recipientId = data.targetUserId || otherParticipantId;
        }
      } else {
        // For regular 1-on-1 calls: Find the conversation and other participant
        const conversations = await chatService.getConversations(userInfo.userId, userInfo.companyId)
        console.log(`[ChatRoom] Found ${conversations.length} conversations for user ${userInfo.userId}`);
        
        foundConversation = conversations.find(
          (conv: any) => conv._id?.toString() === data.conversationId || conv.toString() === data.conversationId
        )

        if (!foundConversation) {
          console.error(`[ChatRoom] ❌ Conversation ${data.conversationId} not found for user ${userInfo.userId}`);
          client.send('error', { message: 'Conversation not found for WebRTC signal' })
          return
        }

        console.log(`[ChatRoom] ✅ Found conversation ${data.conversationId} with ${foundConversation.participants?.length || 0} participants`);

        const participants = foundConversation.participants || []
        const otherParticipant = participants.find((p: any) => {
          const pId = (p._id?.toString() || p.toString() || p)
          return pId !== userInfo.userId
        })
        otherParticipantId =
          otherParticipant?._id?.toString() || (typeof otherParticipant === 'string' ? otherParticipant : null)

        if (!otherParticipantId) {
          console.error(`[ChatRoom] ❌ Other participant not found for WebRTC signal from ${userInfo.userId}`);
          client.send('error', { message: 'Other participant not found for WebRTC signal' })
          return
        }
        
        recipientId = otherParticipantId;
      }
      
      console.log(`[ChatRoom] 📍 Recipient ID: ${recipientId} (targetUserId: ${data.targetUserId}, otherParticipantId: ${otherParticipantId})`);

      console.log('[ChatRoom] 📥 WebRTC signal received:', {
        type: data.type,
        from: userInfo.userId,
        to: recipientId,
        conversationId: data.conversationId,
        targetUserId: data.targetUserId,
        hasSdp: !!data.sdp,
        hasCandidate: !!data.candidate
      })

      // Forward the signal to the other participant(s) if they're connected
      console.log(`[ChatRoom] 🔄 Processing ${data.type} signal from ${userInfo.userId}`)
      console.log(`[ChatRoom] Signal details:`, {
        targetUserId: data.targetUserId,
        recipientId: recipientId,
        otherParticipantId: otherParticipantId,
        totalClients: this.clients.length
      })
      
      // Log all connected clients for debugging
      console.log(`[ChatRoom] Connected clients:`, Array.from(this.clients).map(c => {
        const info = this.clientUserMap.get(c.sessionId)
        return `${c.sessionId} -> ${info?.userId || 'unknown'}`
      }))
      
      let signalSent = false
      
      // For participant_joined signals, broadcast to all participants in the conversation
      if (data.type === 'participant_joined') {
        if (foundConversation) {
          const participants = foundConversation.participants || []
          for (const c of this.clients) {
            const cUserInfo = this.clientUserMap.get(c.sessionId)
            if (cUserInfo && cUserInfo.userId !== userInfo.userId) {
              const isParticipant = participants.some((p: any) => {
                const pId = (p._id?.toString() || p.toString() || p)
                return pId === cUserInfo.userId
              })
              if (isParticipant) {
                console.log(`[ChatRoom] ✅ Broadcasting participant_joined from ${userInfo.userId} to ${cUserInfo.userId}`)
                c.send('webrtc_signal', {
                  ...data,
                  fromUserId: userInfo.userId,
                })
                signalSent = true
              }
            }
          }
        }
        if (signalSent) {
          console.log(`[ChatRoom] ✅ Signal participant_joined forwarded successfully`)
        }
        return
      }
      
      for (const c of this.clients) {
        const cUserInfo = this.clientUserMap.get(c.sessionId)
        if (cUserInfo) {
          console.log(`[ChatRoom] Checking client ${c.sessionId} (userId: ${cUserInfo.userId})`)
          
          // For invite signals, send to specific target user (group call invite)
          if (data.type === 'invite' && data.targetUserId) {
            if (cUserInfo.userId === data.targetUserId) {
              console.log(`[ChatRoom] ✅ Forwarding invite from ${userInfo.userId} to target ${data.targetUserId}`)
              c.send('webrtc_signal', {
                ...data,
                fromUserId: userInfo.userId,
              })
              signalSent = true
              continue
            }
          }
          // For answer and candidate signals with targetUserId (group call), send to specific target
          if ((data.type === 'answer' || data.type === 'candidate') && data.targetUserId) {
            if (cUserInfo.userId === data.targetUserId) {
              console.log(`[ChatRoom] ✅ Forwarding ${data.type} signal from ${userInfo.userId} to target ${data.targetUserId}`)
              console.log(`[ChatRoom] Signal payload:`, {
                type: data.type,
                conversationId: data.conversationId,
                callType: data.callType,
                fromUserId: userInfo.userId,
                targetUserId: data.targetUserId,
                hasSdp: !!data.sdp,
                hasCandidate: !!data.candidate
              })
              c.send('webrtc_signal', {
                ...data,
                fromUserId: userInfo.userId,
              })
              signalSent = true
              console.log(`[ChatRoom] ✅ Signal sent successfully to ${data.targetUserId}`)
              continue
            } else {
              console.log(`[ChatRoom] Client ${cUserInfo.userId} does not match target ${data.targetUserId}`)
            }
          }
          // For other signals, send to conversation participant (only if no targetUserId or targetUserId matches)
          if (!data.targetUserId && cUserInfo.userId === otherParticipantId) {
            console.log(`[ChatRoom] ✅ Forwarding ${data.type} signal from ${userInfo.userId} to conversation participant ${otherParticipantId}`)
            c.send('webrtc_signal', {
              ...data,
              fromUserId: userInfo.userId,
            })
            signalSent = true
          } else if (data.targetUserId && cUserInfo.userId === recipientId) {
            // Also forward to recipientId if it matches (for group calls)
            console.log(`[ChatRoom] ✅ Forwarding ${data.type} signal from ${userInfo.userId} to recipient ${recipientId}`)
            c.send('webrtc_signal', {
              ...data,
              fromUserId: userInfo.userId,
            })
            signalSent = true
          }
        } else {
          console.warn(`[ChatRoom] ⚠️ Client ${c.sessionId} has no user info`)
        }
      }
      if (!signalSent) {
        console.error(`[ChatRoom] ❌ Signal ${data.type} from ${userInfo.userId} was NOT sent to any client!`)
        console.error(`[ChatRoom] Failed signal details:`, {
          type: data.type,
          targetUserId: data.targetUserId,
          otherParticipantId: otherParticipantId,
          totalClients: this.clients.length
        })
      } else {
        console.log(`[ChatRoom] ✅ Signal ${data.type} forwarded successfully`)
      }
    } catch (error) {
      console.error('[ChatRoom] Error handling WebRTC signal:', error)
      client.send('error', { message: 'Failed to handle WebRTC signal' })
    }
  }

  onLeave(client: Client, consented: boolean) {
    const userInfo = this.clientUserMap.get(client.sessionId)
    if (userInfo) {
      console.log(`[ChatRoom] User ${userInfo.userId} left chat room`)
      this.clientUserMap.delete(client.sessionId)
    }
  }

  onDispose() {
    console.log('[ChatRoom] Chat room disposed')
    this.clientUserMap.clear()
  }
}

