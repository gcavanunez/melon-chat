import { routePartykitRequest, Server } from "partyserver";
import type { Connection, ConnectionContext, WSMessage } from "partyserver";
import { nanoid } from "nanoid";
import {
	createPayload,
	MAX_NAME_LENGTH,
	parseEvent,
	type Profile,
} from "./events";

export class Chat extends Server<Env> {
	static options = { hibernate: true };

	onConnect(connection: Connection<Profile>, ctx: ConnectionContext) {
		// Only the new socket needs the list of people already in the room.
		for (const peer of this.getConnections<Profile>()) {
			if (peer.id === connection.id || !peer.state) continue;
			connection.send(
				createPayload({
					event: "broadcast-user",
					payload: { id: peer.id, name: peer.state.name },
				}),
			);
		}
		const name = new URL(ctx.request.url).searchParams.get("name");
		this.#updateProfile(connection, {
			name: name?.slice(0, MAX_NAME_LENGTH) ?? "Guest",
		});
	}

	#updateProfile(connection: Connection<Profile>, profile: Profile) {
		// Socket state survives hibernation and expires on disconnect.
		connection.setState(profile);
		this.broadcast(
			createPayload({
				event: "broadcast-user",
				payload: { id: connection.id, name: profile.name },
			}),
		);
	}

	onMessage(connection: Connection<Profile>, message: WSMessage) {
		const data = parseEvent(message);

		if (data?.event === "send-message") {
			this.broadcast(
				createPayload({
					event: "broadcast-message",
					payload: {
						content: data.payload.content,
						user_id: connection.id,
						created_at: new Date().toISOString(),
						id: nanoid(),
					},
				}),
			);
		}

		if (data?.event === "update-profile") {
			this.#updateProfile(connection, data.payload);
		}
	}

	onClose(connection: Connection) {
		this.broadcast(
			createPayload({
				event: "broadcast-remove-user",
				payload: {
					id: connection.id,
				},
			}),
		);
	}
}

export default {
	async fetch(request, env) {
		if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
			return new Response("WebSocket required", { status: 426 });
		}
		return (
			(await routePartykitRequest(request, env)) ||
			new Response("Not Found", { status: 404 })
		);
	},
} satisfies ExportedHandler<Env>;
