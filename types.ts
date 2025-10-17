export enum Sender {
  USER = 'user',
  AI = 'ai',
  SYSTEM = 'system',
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  file?: {
    name: string;
    type: string;
  };
  isEdited?: boolean;
}