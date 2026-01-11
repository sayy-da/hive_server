import { Model, Types } from "mongoose";
import { IChatRepository } from "../interface/repositories/IChat.repository";
import { IConversation } from "../models/conversation.model";
import { IMessage } from "../models/message.model";
import { IEmployee } from "../models/employee.model";
import ConversationModel from "../models/conversation.model";
import MessageModel from "../models/message.model";
import EmployeeModel from "../models/employee.model";

class ChatRepository implements IChatRepository {
  constructor(
    private _Conversation: Model<IConversation>,
    private _Message: Model<IMessage>,
    private _Employee: Model<IEmployee>
  ) {}

  async findOrCreateConversation(
    participant1Id: string,
    participant2Id: string,
    companyId: string
  ): Promise<IConversation> {
    // Check if conversation already exists
    let conversation = await this._Conversation.findOne({
      participants: { $all: [participant1Id, participant2Id] },
      companyId,
    }).populate("participants", "name email characterTexture");

    if (!conversation) {
      // Create new conversation
      conversation = await this._Conversation.create({
        participants: [participant1Id, participant2Id],
        companyId,
      });
      await conversation.populate("participants", "name email characterTexture");
    }

    return conversation;
  }

  async getConversationById(
    conversationId: string
  ): Promise<IConversation | null> {
    return await this._Conversation.findById(conversationId)
      .populate("participants", "name email characterTexture")
      .populate("lastMessage");
  }

  async getConversationsByEmployee(
    employeeId: string,
    companyId: string
  ): Promise<IConversation[]> {
    return await this._Conversation.find({
      participants: employeeId,
      companyId,
    })
      .populate("participants", "name email characterTexture")
      .populate("lastMessage")
      .sort({ lastMessageAt: -1, updatedAt: -1 });
  }

  async updateConversationLastMessage(
    conversationId: string,
    messageId: string
  ): Promise<void> {
    await this._Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: messageId,
      lastMessageAt: new Date(),
    });
  }

  async createMessage(
    conversationId: string,
    senderId: string,
    content: string,
    messageType: "text" | "image" | "file" = "text"
  ): Promise<IMessage> {
    const message = await this._Message.create({
      conversationId,
      senderId,
      content,
      messageType,
      readBy: [senderId], // Sender has read their own message
    });

    // Update conversation's last message
    const messageId = (message._id as Types.ObjectId)?.toString() || String(message._id);
    await this.updateConversationLastMessage(conversationId, messageId);

    return message.populate("senderId", "name email characterTexture");
  }

  async getMessagesByConversation(
    conversationId: string,
    limit: number = 50,
    skip: number = 0
  ): Promise<IMessage[]> {
    return await this._Message.find({ conversationId })
      .populate("senderId", "name email characterTexture")
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .exec();
  }

  async markMessageAsRead(
    messageId: string,
    employeeId: string
  ): Promise<void> {
    await this._Message.findByIdAndUpdate(messageId, {
      $addToSet: { readBy: employeeId },
    });
  }

  async markConversationAsRead(
    conversationId: string,
    employeeId: string
  ): Promise<void> {
    await this._Message.updateMany(
      { conversationId, readBy: { $ne: employeeId } },
      { $addToSet: { readBy: employeeId } }
    );
  }

  async getEmployeesByCompany(companyId: string): Promise<IEmployee[]> {
    console.log('[Chat Repository] getEmployeesByCompany called with companyId:', companyId);
    const employees = await this._Employee.find({
      companyId,
      status: "active",
    })
      .select("name email position characterTexture _id")
      .sort({ name: 1 });
    console.log('[Chat Repository] Found employees:', employees.length);
    return employees;
  }

  async getEmployeeById(employeeId: string): Promise<IEmployee | null> {
    return await this._Employee.findById(employeeId).select(
      "name email position characterTexture companyId"
    );
  }
}

export default new ChatRepository(
  ConversationModel,
  MessageModel,
  EmployeeModel
);

