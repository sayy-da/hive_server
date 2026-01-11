import { createClient } from "redis";
import { REDIS_URL } from "../../constants/env";



export const redisClient = createClient({
    url:REDIS_URL,
})

redisClient.on("error",(err)=>console.error("Redis client error",err))

const connectRedis  = async():Promise<void> =>{
    try{
      await redisClient.connect()
      console.info("[Cache],Connected to Redis")
    }catch(err){
      console.error(err)
    }
}

export default connectRedis