<script lang="ts" setup>
import { customAlphabet } from "nanoid";
const nanoid = customAlphabet("123456789abcdefg", 3);

await navigateTo(
	{
		name: "rooms-room",
		params: {
			room: nanoid() + "-" + nanoid(),
		},
	},
	{ replace: true },
);
</script>
<template>
	<div></div>
</template>
