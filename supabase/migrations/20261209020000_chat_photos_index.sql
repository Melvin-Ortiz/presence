-- Presence: the "Fotos del chat" gallery pages through a chat's photos newest first
-- (messages where kind = 'image' and not deleted). A partial index keeps that query to the
-- photos alone instead of walking every message of the conversation.
create index if not exists messages_conversation_images_idx
  on public.messages (conversation_id, created_at desc)
  where kind = 'image' and deleted_at is null;
