console.log('starting')
import "dotenv/config"
import http from "http"
import express from "express";
import cors from "cors"
import { Server } from "colyseus"
import { WebSocketTransport } from "@colyseus/ws-transport"
import connectToDatabase from "./config/db";
import connectRedis from "./config/db/redis";
import { PORT,APP_ORIGIN, MONGO_URI } from "./constants/env";
import cookieParser from "cookie-parser";
import errorHandler from "./middleware/errorHandler";
import { statusCode } from "./constants/http";
import router from './routes/index'
import { WorkspaceRoom } from "./workspace/rooms/WorkspaceRoom"
import { ChatRoom } from "./workspace/rooms/ChatRoom"
import { requestLogger } from "./middleware/requestLogger";

const app = express()
app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(
    cors({
        origin:true,
        credentials:true,
    })
)


app.use(cookieParser())

app.get("/",(req,res)=>{
    return res.status(statusCode.OK).json({status:"true"})
})


app.get("/health",(req,res)=>{
    return res.status(statusCode.OK).json({
        status:"healthy",
        timestamp: new Date().toISOString(),
        colyseus: "available"
    })
})

app.use("/api",router)

const server = http.createServer(app)

// Setup Colyseus for both workspace and chat
const gameServer = new Server({
  transport: new WebSocketTransport({
    server: server
  })
})

const configureWebSocketMaxPayload = () => {
  try {
    const transport = gameServer.transport as any

    const possiblePaths = ['wss', 'server', '_server', 'wsServer']
    
    for (const path of possiblePaths) {
      const wss = transport[path]
      if (wss && wss.options) {
        wss.options.maxPayload = 1024 * 1024 // 1MB
        console.log(`✅ WebSocket maxPayload increased to 1MB for WebRTC SDP messages (via ${path})`)
        return
      }
    }
    
    console.warn('⚠️  Could not find WebSocket server to configure maxPayload')
    console.log('⚠️  WebRTC calls may fail if SDP messages exceed default limit')
  } catch (error) {
    console.warn('⚠️  Could not configure WebSocket maxPayload:', error)
  }
}

// Define workspace room for 3D workspace
gameServer.define('workspace', WorkspaceRoom)

// Define chat room for messaging
gameServer.define('chat', ChatRoom)

app.use(requestLogger);
app.use(errorHandler);

const portNumber = Number(PORT)


connectToDatabase().then(() => {
  console.log('✅ Database connected')
}).catch((error) => {
  console.error('❌ Database connection failed:', error)
  console.log('⚠️  Server will continue without database')
})

connectRedis().then(() => {
  console.log('✅ Redis connected')
}).catch((error) => {
  console.error('❌ Redis connection failed:', error)
  console.log('⚠️  Server will continue without Redis')
})

server.listen(portNumber, () => {
    console.log(`✅ Server is running on port ${PORT}`)
    // Configure WebSocket maxPayload after server starts
    configureWebSocketMaxPayload()
})

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.syscall !== 'listen') {
    throw error
  }

  const bind = typeof portNumber === 'string' ? 'Pipe ' + portNumber : 'Port ' + portNumber

  switch (error.code) {
    case 'EACCES':
      console.error(`❌ ${bind} requires elevated privileges`)
      process.exit(1)
      break
    case 'EADDRINUSE':
      console.error(`❌ ${bind} is already in use`)
      process.exit(1)
      break
    default:
      throw error
  }
})