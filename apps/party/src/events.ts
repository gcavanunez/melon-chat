import * as z from "zod";

export const MAX_NAME_LENGTH = 64;
const profile = z.object({ name: z.string().max(MAX_NAME_LENGTH) });
const message = z.object({ content: z.string() });
const broadcastMessage = message.extend({
	user_id: z.string(),
	created_at: z.string(),
	id: z.string(),
});

const chatEvent = z.discriminatedUnion("event", [
	z.object({ event: z.literal("update-profile"), payload: profile }),
	z.object({ event: z.literal("send-message"), payload: message }),
	z.object({
		event: z.literal("broadcast-message"),
		payload: broadcastMessage,
	}),
	z.object({
		event: z.literal("broadcast-user"),
		payload: profile.extend({ id: z.string() }),
	}),
	z.object({
		event: z.literal("broadcast-remove-user"),
		payload: z.object({ id: z.string() }),
	}),
]);

export type Profile = z.infer<typeof profile>;
export type ChatMessage = z.infer<typeof broadcastMessage>;

export const createPayload = (data: z.infer<typeof chatEvent>) =>
	JSON.stringify(data);

const decoder = new TextDecoder();
export function parseEvent(data: string | ArrayBuffer | ArrayBufferView) {
	const text = typeof data === "string" ? data : decoder.decode(data);
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		return;
	}
	return chatEvent.safeParse(value).data;
}
