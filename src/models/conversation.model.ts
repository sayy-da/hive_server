import { Document, Schema, model, Types } from "mongoose";

export interface IConversation extends Document {
  participants: Types.ObjectId[]; // Array of employee IDs
  companyId: string;
  lastMessage?: Types.ObjectId;
  lastMessageAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: "Employee",
        required: true,
      },
    ],
    companyId: {
      type: String,
      required: true,
      ref: "Company",
    },
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: "Message",
    },
    lastMessageAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Index for faster queries
ConversationSchema.index({ participants: 1, companyId: 1 });
ConversationSchema.index({ companyId: 1, lastMessageAt: -1 });

export default model<IConversation>("Conversation", ConversationSchema);

