import { Placeholders } from "./objectPlaceholders";
import { WebSocketClient } from "./webSocketClient.svelte";
import * as v from "valibot";

export const con = new WebSocketClient({
	jobs: {
		auth: {
			returnSchema: v.object({ data: v.literal("welcome") }),
			template: { data: "auth", username: Placeholders.String, password: Placeholders.String }
		}
	},
	handlers: {},
	onSocketClosed(ev) {},
	onSocketErrored() {},
	onSocketOpened() {},
	startingState: {}
});

con.runJob("auth", { password: "wow", username: "wo" });
