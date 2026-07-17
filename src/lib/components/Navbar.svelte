<script lang="ts">
	import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
</script>

<header class="sticky top-0 z-50 w-full bg-background">
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>Item One</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link>Link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
	</NavigationMenu.Root>
</header>
