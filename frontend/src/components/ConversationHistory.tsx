import { IconPlus, IconSparkle } from "./icons";
import { Skeleton } from "./Skeleton";
import type { Conversation } from "@/types";

type ConversationHistoryProps = {
  conversations: Conversation[];
  loadingConversations: boolean;
  activeConversationId: number | null;
  selectingId: number | null;
  isLoggedIn: boolean;
  // True while an answer is streaming - switching chats mid-stream would let
  // the remaining chunks land in whichever conversation was opened instead.
  disabled: boolean;
  onSelect: (id: number) => void;
  onNewChat: () => void;
};

export function ConversationHistory({
  conversations,
  loadingConversations,
  activeConversationId,
  selectingId,
  isLoggedIn,
  disabled,
  onSelect,
  onNewChat,
}: ConversationHistoryProps) {
  return (
    <div className="flex h-full min-h-[26rem] w-full shrink-0 flex-col gap-3 md:w-64">
      <button
        type="button"
        onClick={onNewChat}
        disabled={disabled}
        className="flex items-center justify-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-zinc-800"
      >
        <IconPlus />
        New chat
      </button>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-md border border-zinc-700 bg-zinc-800">
        {loadingConversations ? (
          <div className="flex flex-col gap-2 p-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : !isLoggedIn ? (
          <p className="p-4 text-xs text-zinc-500">Sign in to save and revisit past conversations.</p>
        ) : conversations.length === 0 ? (
          <p className="p-4 text-xs text-zinc-500">No conversations yet - ask something to start one.</p>
        ) : (
          <ul aria-label="Past conversations" className="flex flex-col gap-0.5 p-1.5">
            {conversations.map((c) => {
              const isActive = c.id === activeConversationId;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    disabled={disabled}
                    // Titles are truncated visually - expose the full text on
                    // hover, and mark the open chat for screen readers.
                    title={c.title}
                    aria-current={isActive ? "true" : undefined}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      isActive
                        ? "bg-zinc-700 text-zinc-50 ring-1 ring-inset ring-zinc-600"
                        : "text-zinc-400 hover:bg-zinc-700/60 hover:text-zinc-200"
                    }`}
                  >
                    {selectingId === c.id ? (
                      <span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-zinc-500 border-t-zinc-200" />
                    ) : (
                      <span className={isActive ? "shrink-0 text-violet-400" : "shrink-0 text-zinc-600"}>
                        <IconSparkle />
                      </span>
                    )}
                    <span className="truncate">{c.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
