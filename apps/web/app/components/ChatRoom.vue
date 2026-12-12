<script setup lang="ts">
import { PartySocket } from "partysocket";
import { faker } from "@faker-js/faker";
import { format } from "date-fns";
import {
	createPayload,
	MAX_NAME_LENGTH,
	parseEvent,
	type ChatMessage,
} from "@melon-chat/party/events";

const props = defineProps<{
	room: string;
}>();

const room = props.room;

const body = ref("");
const profileModal = ref(false);
const messages = ref<ChatMessage[]>([]);
const users = ref<Map<string, { id: string; name: string; avatar: string }>>(
	new Map(),
);

const groupedMessages = computed(() => {
	return messages.value.map((row) => {
		return {
			...row,
			user: users.value.get(row.user_id) || {
				name: "Not identified",
				id: "null_id",
				avatar: `https://ui-avatars.com/api/?name=left`,
			},
		};
	});
});

const sortedMessages = computed(() => {
	return groupedMessages.value.reduce(
		(acc, curr) => {
			const last = acc?.at(-1);
			if (last?.user.id === curr.user.id) {
				last.messages.push({
					body: curr.content,
					formated_date: format(new Date(curr.created_at), "hh:mm a"),
					uuid: curr.id,
				});
			} else {
				acc.push({
					messages: [
						{
							body: curr.content,
							formated_date: format(
								new Date(curr.created_at),
								"hh:mm a",
							),
							uuid: curr.id,
						},
					],
					user: {
						avatar: curr.user.avatar,
						id: curr.user.id,
					},
				});
			}

			return acc;
		},
		[] as {
			messages: { uuid: string; body: string; formated_date: string }[];
			user: {
				id: string;
				avatar: string;
			};
		}[],
	);
});
const profile = useLocalStorage("profile", {
	name: faker.person.firstName(),
});
const form = ref({ name: profile.value.name });
const config = useRuntimeConfig();
const partySocket = new PartySocket({
	host: config.public.party,
	room: encodeURIComponent(room),
	query: () => ({ name: profile.value.name.slice(0, MAX_NAME_LENGTH) }),
});
const avatar = (name: string) =>
	`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}`;
const user = computed(() => ({
	name: profile.value.name,
	avatar: avatar(profile.value.name),
	id: partySocket.id,
}));

// Rebuild presence from the server's current roster after every reconnect.
partySocket.addEventListener("open", () => users.value.clear());
partySocket.addEventListener("message", (event) => {
	const res = parseEvent(event.data);
	if (!res) return;
	if (res.event === "broadcast-user") {
		users.value.set(res.payload.id, {
			...res.payload,
			avatar: avatar(res.payload.name),
		});
	}
	if (res.event === "broadcast-remove-user") {
		users.value.delete(res.payload.id);
	}
	if (res.event === "broadcast-message") {
		messages.value.push(res.payload);
	}
});

onUnmounted(() => partySocket.close());

const submit = () => {
	partySocket.send(
		createPayload({
			event: "send-message",
			payload: {
				content: body.value,
			},
		}),
	);
	body.value = "";
};
const url = useRequestURL();
const { copy, copied } = useClipboard({
	source: url.href,
});

const copyRoom = () => {
	tooltip.value = true;
	copy();
};
watch(copied, (newVal) => {
	if (!newVal) {
		tooltip.value = false;
	}
});
const mutateProfile = () => {
	profile.value.name = form.value.name;
	partySocket.send(
		createPayload({
			event: "update-profile",
			payload: {
				name: form.value.name,
			},
		}),
	);
	profileModal.value = false;
};
const tooltip = ref(false);
</script>

<template>
	<div class="h-full bg-gray-950">
		<header class="flex h-10 items-center justify-between bg-white px-4">
			<div class="flex">
				<span class="relative inline-flex">
					<AppPopover v-model="tooltip">
						<template #trigger>
							<button
								class="inline-flex items-center divide-x divide-gray-700 rounded-sm bg-gray-600 font-mono text-gray-50 shadow-sm"
								@click="copyRoom"
							>
								<span
									class="flex items-center space-x-3 px-3 py-0.5"
								>
									<span>{{ users.size }}</span>
								</span>
								<span
									class="flex items-center space-x-2 px-2 py-0.5"
								>
									<span>{{ room }}</span>
									<svg
										xmlns="http://www.w3.org/2000/svg"
										fill="none"
										viewBox="0 0 24 24"
										stroke-width="1.5"
										stroke="currentColor"
										class="h-4 w-4"
									>
										<path
											stroke-linecap="round"
											stroke-linejoin="round"
											d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z"
										/>
									</svg>
								</span>
							</button>
						</template>
						<div>Copied!</div>
					</AppPopover>
					<span
						class="absolute top-0 left-0 -mt-0.5 -ml-0.5 flex h-2 w-2"
					>
						<span
							class="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75"
						></span>
						<span
							class="relative inline-flex h-2 w-2 rounded-full bg-sky-500"
						></span>
					</span>
				</span>
			</div>
			<div class="flex items-center">
				<AppDialog v-model="profileModal">
					<template #trigger>
						<button
							aria-label="Edit profile"
							class="h-7 w-7 overflow-hidden rounded-full focus:outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 focus-visible:outline-solid"
						>
							<img
								:src="user.avatar"
								alt=""
								class="h-full w-full"
							/>
						</button>
					</template>
					<form @submit.prevent="mutateProfile">
						<fieldset class="mb-[15px] flex items-center gap-5">
							<label
								class="w-[90px] text-right text-white sm:text-[15px]"
								for="name"
							>
								Name
							</label>
							<span
								class="relative inline-block w-full before:absolute before:inset-px before:rounded-[calc(var(--radius-md)-1px)] before:bg-white before:shadow-sm after:pointer-events-none after:absolute after:inset-0 after:rounded-md after:ring-transparent after:ring-inset focus-within:after:ring-2 focus-within:after:ring-blue-500 dark:before:inset-0 dark:before:rounded-md dark:before:bg-transparent"
							>
								<input
									id="name"
									v-model="form.name"
									:maxlength="MAX_NAME_LENGTH"
									type="text"
									class="relative w-full appearance-none rounded-md border border-zinc-950/10 bg-transparent px-[calc(--spacing(3)-1px)] py-[calc(--spacing(1.5)-1px)] placeholder:text-zinc-500 focus:outline-hidden sm:text-sm/6 dark:border-white/10 dark:bg-white/5 dark:text-white"
								/>
							</span>
						</fieldset>
						<div class="mt-[25px] flex justify-end">
							<button
								class="relative isolate inline-flex rounded-md border border-transparent bg-blue-600/90 px-[calc(--spacing(3)-1px)] py-[calc(--spacing(1.5)-1px)] font-semibold text-white before:bg-blue-500 before:shadow-sm after:absolute after:inset-0 after:-z-10 after:rounded-[calc(var(--radius-md)-1px)] after:shadow-[inset_0_1px_#ffffff26] hover:after:bg-white/10 focus:outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 focus-visible:outline-solid sm:text-sm/6 dark:before:-inset-px dark:before:rounded-md dark:before:border dark:before:border-white/5 dark:after:-inset-px dark:after:rounded-md"
							>
								Save changes
							</button>
						</div>
					</form>
				</AppDialog>
			</div>
		</header>
		<section class="flex h-[calc(100%-40px)] flex-col">
			<div class="flex-1 space-y-4 px-4 py-2 text-white">
				<ChatMessage
					v-for="(chunk, index) in sortedMessages"
					:key="index"
					:message="chunk"
					:user="user"
				/>
			</div>
			<form @submit.prevent="submit">
				<div
					class="flex w-full items-center justify-center gap-x-4 border-t border-gray-700 px-4 py-4"
				>
					<span
						class="relative inline-block w-full before:absolute before:inset-px before:rounded-[calc(var(--radius-md)-1px)] before:bg-white before:shadow-sm after:pointer-events-none after:absolute after:inset-0 after:rounded-md after:ring-transparent after:ring-inset focus-within:after:ring-2 focus-within:after:ring-blue-500 dark:before:inset-0 dark:before:rounded-md dark:before:bg-transparent"
					>
						<input
							v-model="body"
							aria-label="Message"
							type="text"
							class="relative w-full appearance-none rounded-md border border-zinc-950/10 bg-transparent px-[calc(--spacing(3)-1px)] py-[calc(--spacing(1.5)-1px)] placeholder:text-zinc-500 focus:outline-hidden sm:text-sm/6 dark:border-white/10 dark:bg-white/5 dark:text-white"
						/>
					</span>
					<button
						class="relative isolate inline-flex rounded-md border border-transparent bg-blue-600/90 px-[calc(--spacing(3)-1px)] py-[calc(--spacing(1.5)-1px)] font-semibold text-white before:bg-blue-500 before:shadow-sm after:absolute after:inset-0 after:-z-10 after:rounded-[calc(var(--radius-md)-1px)] after:shadow-[inset_0_1px_#ffffff26] hover:after:bg-white/10 focus:outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 focus-visible:outline-solid sm:text-sm/6 dark:before:-inset-px dark:before:rounded-md dark:before:border dark:before:border-white/5 dark:after:-inset-px dark:after:rounded-md"
					>
						Send
					</button>
				</div>
			</form>
		</section>
	</div>
</template>
