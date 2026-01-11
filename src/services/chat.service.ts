import { IChatService } from "../interface/services/IChat.service";
import { IChatRepository } from "../interface/repositories/IChat.repository";
import { IConversation } from "../models/conversation.model";
import { IMessage } from "../models/message.model";
import { IEmployee } from "../models/employee.model";
import errorCreator from "../utils/customError";
import { statusCode } from "../constants/http";
import { AuthMessage } from "../constants/responseMessage";
import { Types } from "mongoose";

class ChatService implements IChatService {
  constructor(private _chatRepository: IChatRepository) {}

  async getEmployees(
    companyId: string,
    currentEmployeeId: string
  ): Promise<IEmployee[]> {
    const employees = await this._chatRepository.getEmployeesByCompany(companyId);
    // Filter out the current employee
    return employees.filter(
      (emp) => {
        const empId = (emp._id as Types.ObjectId)?.toString() || String(emp._id);
        return empId !== currentEmployeeId;
      }
    );
  }

  async getConversations(
    employeeId: string,
    companyId: string
  ): Promise<IConversation[]> {
    return await this._chatRepository.getConversationsByEmployee(
      employeeId,
      companyId
    );
  }

  async getOrCreateConversation(
    employeeId1: string,
    employeeId2: string,
    companyId: string
  ): Promise<IConversation> {
    // Verify both employees exist and belong to the same company
    const employee1 = await this._chatRepository.getEmployeeById(employeeId1);
    const employee2 = await this._chatRepository.getEmployeeById(employeeId2);

    if (!employee1 || !employee2) {
      throw errorCreator("Employee not found", statusCode.NOT_FOUND);
    }

    if (
      employee1.companyId.toString() !== companyId ||
      employee2.companyId.toString() !== companyId
    ) {
      throw errorCreator(
        "Employees must belong to the same company",
        statusCode.FORBIDDEN
      );
    }

    return await this._chatRepository.findOrCreateConversation(
      employeeId1,
      employeeId2,
      companyId
    );
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    messageType: "text" | "image" | "file" = "text"
  ): Promise<IMessage> {
    // Verify conversation exists and sender is a participant
    const conversation = await this._chatRepository.getConversationById(
      conversationId
    );

    if (!conversation) {
      throw errorCreator("Conversation not found", statusCode.NOT_FOUND);
    }

    const isParticipant = conversation.participants.some(
      (p) => (p as any)._id?.toString() === senderId || p.toString() === senderId
    );

    if (!isParticipant) {
      throw errorCreator(
        "You are not a participant in this conversation",
        statusCode.FORBIDDEN
      );
    }

    return await this._chatRepository.createMessage(
      conversationId,
      senderId,
      content,
      messageType
    );
  }

  async getMessages(
    conversationId: string,
    employeeId: string,
    limit: number = 50,
    skip: number = 0
  ): Promise<IMessage[]> {
    // Verify conversation exists and employee is a participant
    const conversation = await this._chatRepository.getConversationById(
      conversationId
    );

    if (!conversation) {
      throw errorCreator("Conversation not found", statusCode.NOT_FOUND);
    }

    const isParticipant = conversation.participants.some(
      (p) => (p as any)._id?.toString() === employeeId || p.toString() === employeeId
    );

    if (!isParticipant) {
      throw errorCreator(
        "You are not a participant in this conversation",
        statusCode.FORBIDDEN
      );
    }

    const messages = await this._chatRepository.getMessagesByConversation(
      conversationId,
      limit,
      skip
    );

    // Mark messages as read
    await this._chatRepository.markConversationAsRead(
      conversationId,
      employeeId
    );

    return messages.reverse(); // Return in chronological order
  }

  async markAsRead(conversationId: string, employeeId: string): Promise<void> {
    const conversation = await this._chatRepository.getConversationById(
      conversationId
    );

    if (!conversation) {
      throw errorCreator("Conversation not found", statusCode.NOT_FOUND);
    }

    const isParticipant = conversation.participants.some(
      (p) => (p as any)._id?.toString() === employeeId || p.toString() === employeeId
    );

    if (!isParticipant) {
      throw errorCreator(
        "You are not a participant in this conversation",
        statusCode.FORBIDDEN
      );
    }

    await this._chatRepository.markConversationAsRead(conversationId, employeeId);
  }
}

export default ChatService;

