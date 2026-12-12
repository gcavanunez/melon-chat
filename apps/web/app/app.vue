<script setup lang="ts">
if (import.meta.server) {
	useSeoMeta({
		title: "Melon Chat",
		ogSiteName: "Melon Chat",
		twitterSite: "@gcavanunez",
	});
	useHead({
		htmlAttrs: {
			lang: "en",
		},
	});
}
</script>
<template>
	<div class="h-full">
		<NuxtPage />
	</div>
</template>
