"use client";

import { useEffect, useState } from "react";

import { API_URL, authHeaders } from "@/lib/api";
import type { ChatMessage, Conversation } from "@/types";

export function useConversations(token: string | null) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);

  useEffect(() => {
    // No token -> GET /conversations returns [] anyway (anonymous chats
    // aren't tied to an account), so skip the round trip entirely.
    if (!token) {
      setConversations([]);
      return;
    }
    setLoadingConversations(true);
    fetch(`${API_URL}/conversations`, { headers: authHeaders(token) })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Conversation[]) => setConversations(data))
      .finally(() => setLoadingConversations(false));
  }, [token]);

  async function fetchConversationMessages(id: number): Promise<ChatMessage[]> {
    const res = await fetch(`${API_URL}/conversations/${id}/messages`, { headers: authHeaders(token) });
    if (!res.ok) throw new Error(`Couldn't load that conversation (${res.status})`);
    return res.json();
  }

  // Optimistic prepend the moment a brand-new conversation is created by
  // useChat - avoids waiting on a refetch just to show the chat you're
  // already looking at in the history list.
  function addConversation(id: number, firstQuestion: string) {
    setConversations((prev) => [
      { id, created_at: new Date().toISOString(), title: firstQuestion.slice(0, 60) },
      ...prev,
    ]);
  }

  return { conversations, loadingConversations, fetchConversationMessages, addConversation };
}
