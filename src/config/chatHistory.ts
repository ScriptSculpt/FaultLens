import { RedisChatMessageHistory } from "@langchain/redis";
import { redisClient } from "./redis.js";

export const getChatHistory = async (sessionId: string) => {
    const history = new RedisChatMessageHistory({
        sessionId,
        client: redisClient
    });
    
    return history;
};   