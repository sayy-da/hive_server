import { Router } from "express";
import { employeeTokenValidator } from "../middleware/auth.middleware";
import catchErrors from "../utils/catchErrors";
import { chatController } from "../dependencyInjector";

const router = Router();

// All chat routes require employee authentication
router.use(employeeTokenValidator);

// Get employees of the same company
router.get("/employees", catchErrors(chatController.getEmployees.bind(chatController)));

// Get all conversations for the current employee
router.get("/conversations", catchErrors(chatController.getConversations.bind(chatController)));

// Get or create a conversation between two employees
router.post("/conversation", catchErrors(chatController.getOrCreateConversation.bind(chatController)));

// Send a message
router.post("/message", catchErrors(chatController.sendMessage.bind(chatController)));

// Get messages for a conversation
router.get("/messages/:conversationId", catchErrors(chatController.getMessages.bind(chatController)));

// Mark conversation as read
router.post("/conversation/:conversationId/read", catchErrors(chatController.markAsRead.bind(chatController)));

export default router;

