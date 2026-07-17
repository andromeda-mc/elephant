<script lang="ts">
	import Navbar from "$lib/components/Navbar.svelte";
	import type { LayoutProps } from "./$types";

	let { children }: LayoutProps = $props();
</script>

<Navbar />

{@render children()}
