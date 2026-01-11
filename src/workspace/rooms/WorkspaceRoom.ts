import { Room, Client } from 'colyseus'
import { Dispatcher } from '@colyseus/command'
import { WorkspaceState, Player } from './schema/WorkspaceState'
import PlayerUpdateCommand from './commands/PlayerUpdateCommand'
import employeeModel from '../../models/employee.model'

export class WorkspaceRoom extends Room<WorkspaceState> {
  private dispatcher = new Dispatcher(this)

  onCreate(options: any) {
    console.log('[WorkspaceRoom] 🏠 Room created with options:', options)
    this.setState(new WorkspaceState())
    // Set patch rate to 50ms for smoother real-time avatar movement (20 updates per second)
    this.setPatchRate(50)
    console.log('[WorkspaceRoom] ⚙️ Patch rate set to 50ms (20 updates/second)') 

    // Set room metadata for filtering (all employees from same company join same room)
    if (options.companyId) {
      this.setMetadata({ companyId: options.companyId })
    } 

    // Handle player position updates
    this.onMessage('updatePlayer', (client, message: { x: number; y: number; anim: string }) => {
      console.log(`[WorkspaceRoom] 📥 Received updatePlayer message from ${client.sessionId}:`, message)
      console.log(`[WorkspaceRoom] Current room state - Players count: ${this.state.players.size}`)
      
      const playerExists = this.state.players.has(client.sessionId)
      console.log(`[WorkspaceRoom] Player exists in state: ${playerExists}`)
      
      if (!playerExists) {
        console.error(`[WorkspaceRoom] ❌ Player ${client.sessionId} not found in state!`)
        console.log(`[WorkspaceRoom] Available players:`, Array.from(this.state.players.keys()))
      }
      
      this.dispatcher.dispatch(new PlayerUpdateCommand(), {
        client,
        x: message.x,
        y: message.y,
        anim: message.anim,
      })
      console.log(`[WorkspaceRoom] ✅ Dispatched PlayerUpdateCommand for ${client.sessionId}`)
    })

    // Handle player name updates
    this.onMessage('updatePlayerName', (client, message: { name: string }) => {
      const player = this.state.players.get(client.sessionId)
      if (player) {
        player.name = message.name
      }
    })

    // Handle player texture updates
    this.onMessage('updatePlayerTexture', (client, message: { texture: string }) => {
      const player = this.state.players.get(client.sessionId)
      if (player) {
        player.texture = message.texture
      }
    })
  }

  async onJoin(client: Client, options: any) {
    console.log(`[WorkspaceRoom] Player joining:`, {
      sessionId: client.sessionId,
      userId: options.userId,
      userName: options.userName,
      companyId: options.companyId,
      currentPlayers: this.state.players.size
    })
    
    // Create new player when someone joins
    const player = new Player()
    player.userId = options.userId || ''
    
    // Load employee data from MongoDB if userId is provided
    if (options.userId) {
      try {
        const employee = await employeeModel.findById(options.userId)
        if (employee) {
          player.name = employee.name || options.userName || 'User'
          player.texture = employee.characterTexture || options.characterTexture || 'adam'
        } else {
          // Fallback to options if employee not found
          player.name = options.userName || 'User'
          player.texture = options.characterTexture || 'adam'
        }
      } catch (error) {
        console.error('[WorkspaceRoom] Error loading employee data:', error)
        // Fallback to options
        player.name = options.userName || 'User'
        player.texture = options.characterTexture || 'adam'
      }
    } else {
      // Fallback if no userId provided
      player.name = options.userName || 'User'
      player.texture = options.characterTexture || 'adam'
    }
    
    // Check if this user already has a player in the room (before adding new one)
    if (options.userId) {
      // Find ALL existing players with same userId but different sessionId
      const existingPlayerIds: string[] = []
      this.state.players.forEach((existingPlayer, playerId) => {
        if (existingPlayer.userId === options.userId && playerId !== client.sessionId) {
          existingPlayerIds.push(playerId)
        }
      })
      
      // If user already has session(s), remove them immediately (don't wait for onLeave)
      if (existingPlayerIds.length > 0) {
        console.log(`[WorkspaceRoom] User ${options.userId} already has ${existingPlayerIds.length} session(s): ${existingPlayerIds.join(', ')}. Removing old session(s) immediately.`)
        
        existingPlayerIds.forEach(existingPlayerId => {
          // Try to find and disconnect the old client
          const oldClient = this.clients.find(c => c.sessionId === existingPlayerId)
          if (oldClient) {
            console.log(`[WorkspaceRoom] Disconnecting old client: ${existingPlayerId}`)
            // Disconnect old client - onLeave will handle removing the player
            oldClient.leave(1000, 'New session opened')
          } else {
            // If old client not found, remove player directly from state immediately
            console.log(`[WorkspaceRoom] Old client not found, removing player directly from state: ${existingPlayerId}`)
            this.state.players.delete(existingPlayerId)
          }
        })
      }
    }
    
    // Add new player AFTER handling old session cleanup
    this.state.players.set(client.sessionId, player)
    console.log(`[WorkspaceRoom] Player added: ${player.name} (${player.texture}). Total players: ${this.state.players.size}`)
  }

  onLeave(client: Client, consented: boolean) {
    console.log(`[WorkspaceRoom] Player ${client.sessionId} leaving. Consented: ${consented}`)
    // Remove player when they leave
    const wasRemoved = this.state.players.delete(client.sessionId)
    console.log(`[WorkspaceRoom] Player ${client.sessionId} removed from state: ${wasRemoved}. Total players: ${this.state.players.size}`)
  }

  onDispose() {
    this.dispatcher.stop()
  }
}

