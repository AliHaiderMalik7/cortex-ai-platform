"use client";

import { useEffect, useState } from "react";

import { API_URL, authHeaders } from "@/lib/api";
import type { ChatMessage, Conversation } from "@/types";

// Mirrors _derive_title in backend/app/routers/conversations.py, so an
// optimistically added chat keeps the same title after a refetch/reload.
function toConversationTitle(question: string): string {
  const text = question.trim();
  return text.length <= 60 ? text : `${text.slice(0, 57)}...`;
}

export function useConversations(token: string | null) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);

  useEffect(() => {
    // No token -> GET /conversations returns [] anyway (anonymous chats
    // aren't tied to an account), so skip the round trip entirely.
    if (!token) {
      setConversations([]);
      setLoadingConversations(false);
      return;
    }
    // Ignore a response that arrives after the token changed (logout, or a
    // different account) so it can't overwrite the new user's list.
    let cancelled = false;
    setLoadingConversations(true);
    fetch(`${API_URL}/conversations`, { headers: authHeaders(token) })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Conversation[]) => {
        if (!cancelled) setConversations(data);
      })
      // Backend unreachable: show the empty state rather than an unhandled
      // promise rejection - the chat itself still works without history.
      .catch(() => {
        if (!cancelled) setConversations([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingConversations(false);
      });
    return () => {
      cancelled = true;
    };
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
      { id, created_at: new Date().toISOString(), title: toConversationTitle(firstQuestion) },
      ...prev,
    ]);
  }

  return { conversations, loadingConversations, fetchConversationMessages, addConversation };
}
