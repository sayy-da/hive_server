import { IConversation } from "../../models/conversation.model";
import { IMessage } from "../../models/message.model";
import { IEmployee } from "../../models/employee.model";

export interface IChatRepository {
  // Conversation methods
  findOrCreateConversation(
    participant1Id: string,
    participant2Id: string,
    companyId: string
  ): Promise<IConversation>;
  getConversationById(conversationId: string): Promise<IConversation | null>;
  getConversationsByEmployee(
    employeeId: string,
    companyId: string
  ): Promise<IConversation[]>;
  updateConversationLastMessage(
    conversationId: string,
    messageId: string
  ): Promise<void>;

  // Message methods
  createMessage(
    conversationId: string,
    senderId: string,
    content: string,
    messageType?: "text" | "image" | "file"
  ): Promise<IMessage>;
  getMessagesByConversation(
    conversationId: string,
    limit?: number,
    skip?: number
  ): Promise<IMessage[]>;
  markMessageAsRead(messageId: string, employeeId: string): Promise<void>;
  markConversationAsRead(
    conversationId: string,
    employeeId: string
  ): Promise<void>;

  // Employee methods
  getEmployeesByCompany(companyId: string): Promise<IEmployee[]>;
  getEmployeeById(employeeId: string): Promise<IEmployee | null>;
}

