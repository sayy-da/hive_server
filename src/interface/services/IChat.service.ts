import { IConversation } from "../../models/conversation.model";
import { IMessage } from "../../models/message.model";
import { IEmployee } from "../../models/employee.model";

export interface IChatService {
  getEmployees(companyId: string, currentEmployeeId: string): Promise<IEmployee[]>;
  getConversations(employeeId: string, companyId: string): Promise<IConversation[]>;
  getOrCreateConversation(
    employeeId1: string,
    employeeId2: string,
    companyId: string
  ): Promise<IConversation>;
  sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    messageType?: "text" | "image" | "file"
  ): Promise<IMessage>;
  getMessages(
    conversationId: string,
    employeeId: string,
    limit?: number,
    skip?: number
  ): Promise<IMessage[]>;
  markAsRead(conversationId: string, employeeId: string): Promise<void>;
}

