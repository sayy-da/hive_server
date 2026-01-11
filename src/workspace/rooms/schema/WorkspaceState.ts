import { Schema, MapSchema, type } from '@colyseus/schema'

export class Player extends Schema {
  @type('string') name = ''
  @type('number') x = 705
  @type('number') y = 500
  @type('string') anim = 'adam_idle_down'
  @type('string') texture = 'adam'
  @type('string') userId = '' 
}

export class WorkspaceState extends Schema {
  @type({ map: Player })
  players = new MapSchema<Player>()
}

