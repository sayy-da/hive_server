import { Command } from '@colyseus/command'
import { Client } from 'colyseus'
import type { WorkspaceRoom } from '../WorkspaceRoom'

type Payload = {
  client: Client
  x: number
  y: number
  anim: string
}

export default class PlayerUpdateCommand extends Command<WorkspaceRoom, Payload> {
  execute({ client, x, y, anim }: Payload) {
    console.log(`[PlayerUpdateCommand] 🔄 Executing update for session ${client.sessionId}`)
    const player = this.state.players.get(client.sessionId)
    
    if (player) {
      const oldX = player.x
      const oldY = player.y
      const oldAnim = player.anim
      
      // Update player state - Colyseus will automatically broadcast changes to all clients
      player.x = x
      player.y = y
      player.anim = anim
      
      console.log(`[PlayerUpdateCommand] ✅ Updated player ${client.sessionId}:`, {
        old: { x: oldX, y: oldY, anim: oldAnim },
        new: { x, y, anim },
        changed: {
          x: oldX !== x,
          y: oldY !== y,
          anim: oldAnim !== anim
        }
      })
      
      // Log connected clients count
      console.log(`[PlayerUpdateCommand] 📊 Total clients in room: ${this.room.clients.length}`)
    } else {
      console.error(`[PlayerUpdateCommand] ❌ Player not found for session ${client.sessionId}`)
      console.log(`[PlayerUpdateCommand] Available players:`, Array.from(this.state.players.keys()))
    }
  }
}

