"use client";

import { useState } from "react";

import { AssistantSection } from "@/components/AssistantSection";
import { ConversationHistory } from "@/components/ConversationHistory";
import { useAppState } from "@/context/AppStateContext";

export default function AssistantPage() {
  const { chatState, conversationsState, isLoggedIn } = useAppState();
  const [selectingId, setSelectingId] = useState<number | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  async function handleSelect(id: number) {
    if (id === chatState.conversationId || chatState.asking) return;
    setSelectingId(id);
    setHistoryError(null);
    try {
      const messages = await conversationsState.fetchConversationMessages(id);
      chatState.loadConversation(id, messages);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Couldn't load that conversation");
    } finally {
      setSelectingId(null);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 md:flex-row">
      <ConversationHistory
        conversations={conversationsState.conversations}
        loadingConversations={conversationsState.loadingConversations}
        activeConversationId={chatState.conversationId}
        selectingId={selectingId}
        isLoggedIn={isLoggedIn}
        disabled={chatState.asking}
        onSelect={handleSelect}
        onNewChat={chatState.startNewConversation}
      />

      <div className="min-w-0 flex-1">
        {historyError && <p className="mb-3 text-sm text-rose-400">{historyError}</p>}
        <AssistantSection
          messages={chatState.messages}
          asking={chatState.asking}
          askError={chatState.askError}
          question={chatState.question}
          setQuestion={chatState.setQuestion}
          onAsk={chatState.ask}
          chatEndRef={chatState.chatEndRef}
        />
      </div>
    </div>
  );
}
