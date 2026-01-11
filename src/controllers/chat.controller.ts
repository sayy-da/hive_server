import { Request, Response, NextFunction } from "express";
import { IChatService } from "../interface/services/IChat.service";
import { successResponse } from "../utils/responseCreators";
import { statusCode } from "../constants/http";
import errorCreator from "../utils/customError";

class ChatController {
  constructor(private _chatService: IChatService) {}

  async getEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.companyId || req.auth?.companyId;
      const employeeId = req.auth?.userId;

      console.log('[Chat Controller] getEmployees called:', { companyId, employeeId, auth: req.auth });

      if (!companyId || !employeeId) {
        console.error('[Chat Controller] Missing companyId or employeeId');
        return next(
          errorCreator("Company ID and Employee ID are required", statusCode.BAD_REQUEST)
        );
      }

      const employees = await this._chatService.getEmployees(
        companyId,
        employeeId
      );

      console.log('[Chat Controller] Employees retrieved:', employees.length);

      return res
        .status(statusCode.OK)
        .json(successResponse("Employees retrieved successfully", employees));
    } catch (error) {
      console.error('[Chat Controller] Error getting employees:', error);
      next(error);
    }
  }

  async getConversations(req: Request, res: Response, next: NextFunction) {
    try {
      const employeeId = req.auth?.userId;
      const companyId = req.companyId || req.auth?.companyId;

      if (!employeeId || !companyId) {
        return next(errorCreator("Employee ID and Company ID are required", statusCode.BAD_REQUEST));
      }

      const conversations = await this._chatService.getConversations(
        employeeId,
        companyId
      );

      return res
        .status(statusCode.OK)
        .json(
          successResponse("Conversations retrieved successfully", conversations)
        );
    } catch (error) {
      next(error);
    }
  }

  async getOrCreateConversation(req: Request, res: Response, next: NextFunction) {
    try {
      const employeeId1 = req.auth?.userId;
      const { employeeId2 } = req.body;
      const companyId = req.companyId || req.auth?.companyId;

      if (!employeeId1 || !employeeId2 || !companyId) {
        return next(errorCreator("Employee IDs and Company ID are required", statusCode.BAD_REQUEST));
      }

      const conversation = await this._chatService.getOrCreateConversation(
        employeeId1,
        employeeId2,
        companyId
      );

      return res
        .status(statusCode.OK)
        .json(
          successResponse("Conversation retrieved/created successfully", conversation)
        );
    } catch (error) {
      next(error);
    }
  }

  async sendMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const { conversationId, content, messageType } = req.body;
      const senderId = req.auth?.userId;

      if (!conversationId || !content || !senderId) {
        return next(errorCreator("Conversation ID, content, and sender ID are required", statusCode.BAD_REQUEST));
      }

      const message = await this._chatService.sendMessage(
        conversationId,
        senderId,
        content,
        messageType || "text"
      );

      return res
        .status(statusCode.CREATED)
        .json(successResponse("Message sent successfully", message));
    } catch (error) {
      next(error);
    }
  }

  async getMessages(req: Request, res: Response, next: NextFunction) {
    try {
      const { conversationId } = req.params;
      const { limit, skip } = req.query;
      const employeeId = req.auth?.userId;

      if (!conversationId || !employeeId) {
        return next(errorCreator("Conversation ID and Employee ID are required", statusCode.BAD_REQUEST));
      }

      const messages = await this._chatService.getMessages(
        conversationId,
        employeeId,
        limit ? parseInt(limit as string) : 50,
        skip ? parseInt(skip as string) : 0
      );

      return res
        .status(statusCode.OK)
        .json(successResponse("Messages retrieved successfully", messages));
    } catch (error) {
      next(error);
    }
  }

  async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { conversationId } = req.params;
      const employeeId = req.auth?.userId;

      if (!conversationId || !employeeId) {
        return next(errorCreator("Conversation ID and Employee ID are required", statusCode.BAD_REQUEST));
      }

      await this._chatService.markAsRead(conversationId, employeeId);

      return res
        .status(statusCode.OK)
        .json(successResponse("Messages marked as read", null));
    } catch (error) {
      next(error);
    }
  }
}

export default ChatController;

