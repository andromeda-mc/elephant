import { placeholder } from "./objectPlaceholders";
import { WebSocketClient, type ReturnTypeOfJob } from "./webSocketClient.svelte";
import { Permissions, PermissionLevel } from "./types/permissions";
import { ServerStates } from "./types/servers";
import * as v from "valibot";
import { goto } from "$app/navigation";
import { assembleRootPath } from "./utils";

const uuidSchema = v.pipe(v.string(), v.uuid());

const QueueEntry = v.object({
	title: v.string(),
	type: v.string(),
	subtitle: v.optional(v.string()),
	description: v.optional(v.string()),
	notifyOnFinish: v.boolean(),
	startDate: v.pipe(v.string(), v.toDate()),
	itemUUID: uuidSchema
});

const QueueAddSchema = v.object({
	data: v.literal("queue-new-task"),
	task: QueueEntry
});

type QueueEntry = v.InferOutput<typeof QueueEntry>;

const ServerListSchema = v.array(
	v.object({
		name: v.string(),
		description: v.string(),
		uuid: uuidSchema,
		software: v.string(),
		software_version: v.optional(v.string()),
		mc_version: v.string(),
		launchOptions: v.array(v.string()),
		autostart: v.boolean(),
		autorestart: v.boolean(),
		maxMemory: v.pipe(v.number(), v.minValue(0)),
		icon: v.string(),
		creationDate: v.pipe(v.string(), v.toDate()),
		visibilityLevel: v.enum(PermissionLevel),
		userWhitelist: v.array(uuidSchema)
	})
);

const UserSchema = v.object({
	uuid: uuidSchema,
	name: v.string(),
	locked: v.boolean(),
	permissionLevel: v.enum(PermissionLevel),
	permissions: v.record(v.enum(Permissions), v.boolean())
});

const SimpleServerAction = { uuid: placeholder(uuidSchema) };
const ServerPlayerAction = {
	...SimpleServerAction,
	player: placeholder(v.pipe(v.string(), v.nonEmpty()))
};

const okResponse = v.object({ data: v.literal("ok") });

const whitelistEntry = v.object({ uuid: uuidSchema, name: v.string() });
const banEntry = v.intersect([
	whitelistEntry,
	v.object({
		created: v.pipe(v.string(), v.toDate()),
		source: v.string(),
		expires: v.literal("forever"),
		reason: v.optional(v.string())
	})
]);
const opEntry = v.intersect([
	whitelistEntry,
	v.object({
		level: v.pipe(v.number(), v.minValue(0), v.maxValue(4)),
		bypassesPlayerLimit: v.boolean()
	})
]);

export const con = $state(
	new WebSocketClient({
		jobs: {
			auth: {
				returnSchema: v.object({
					data: v.literal("welcome"),
					servers: ServerListSchema,
					states: v.record(uuidSchema, v.enum(ServerStates)),
					you: UserSchema
				}),
				template: {
					data: "auth",
					username: placeholder(v.string()),
					password: placeholder(v.string())
				}
			},
			getVersion: {
				returnSchema: v.object({
					data: v.literal("server-version"),
					api_version: v.number(),
					software_version: v.string()
				}),
				template: { data: "version" }
			},
			createServer: {
				returnSchema: QueueAddSchema,
				template: {
					data: "create-server",
					name: placeholder(v.string()),
					software: placeholder(v.string()),
					mc_version: placeholder(v.string()),
					software_version: placeholder(v.string())
				}
			},
			startServer: {
				returnSchema: QueueAddSchema,
				template: { data: "start-server", ...SimpleServerAction }
			},
			stopServer: {
				returnSchema: QueueAddSchema,
				template: { data: "stop-server", ...SimpleServerAction }
			},
			deleteServer: {
				returnSchema: QueueAddSchema,
				template: { data: "delete-server", ...SimpleServerAction }
			},
			listServers: {
				returnSchema: v.object({ data: v.literal("server-list"), servers: ServerListSchema }),
				template: { data: "list-servers" }
			},
			subscribeLog: {
				returnSchema: v.object({
					data: v.literal("log-history"),
					uuid: uuidSchema,
					history: v.optional(v.string())
				}),
				template: { data: "subscribe-log", ...SimpleServerAction }
			},
			unsubscribeLog: {
				returnSchema: okResponse,
				template: { data: "unsubscribe-log", ...SimpleServerAction }
			},
			write: {
				returnSchema: okResponse,
				template: {
					data: "write",
					...SimpleServerAction,
					content: v.pipe(v.string(), v.nonEmpty())
				}
			},
			requestJwtToken: {
				returnSchema: v.object({
					data: v.literal("new-jwt-token"),
					token: v.pipe(v.string(), v.jwsCompact())
				}),
				template: { data: "request-jwt-token" }
			},
			removeNotification: {
				returnSchema: okResponse,
				template: { data: "remove-notification", ...SimpleServerAction }
			},
			readWhitelist: {
				returnSchema: v.object({
					data: v.literal("server-config"),
					uuid: uuidSchema,
					whitelist: v.array(whitelistEntry)
				}),
				template: { data: "read-whitelist", ...SimpleServerAction }
			},
			readBans: {
				returnSchema: v.object({
					data: v.literal("server-config"),
					uuid: uuidSchema,
					whitelist: v.array(banEntry)
				}),
				template: { data: "read-bans", ...SimpleServerAction }
			},
			readOps: {
				returnSchema: v.object({
					data: v.literal("server-config"),
					uuid: uuidSchema,
					whitelist: v.array(opEntry)
				}),
				template: { data: "read-ops", ...SimpleServerAction }
			},
			readProperties: {
				returnSchema: v.object({
					data: v.literal("server-config"),
					uuid: uuidSchema,
					properties: v.record(v.string(), v.union([v.string(), v.number(), v.boolean(), v.null()]))
				}),
				template: { data: "read-properties", ...SimpleServerAction }
			},
			whitelistPlayer: {
				returnSchema: v.object({
					data: v.literal("add-to-whitelist"),
					uuid: uuidSchema,
					entry: whitelistEntry
				}),
				template: { data: "whitelist-player", ...ServerPlayerAction }
			},
			unwhitelistPlayer: {
				returnSchema: okResponse,
				template: { data: "unwhitelist-player", ...ServerPlayerAction }
			}
		},
		onSocketClosed(ev) {},
		onSocketErrored() {},
		onSocketOpened() {
			goto(assembleRootPath() + "login");
		},
		startingState: {
			queue: new Map<string, QueueEntry>()
		}
	})
);

con.addHandler("queue-new-task", QueueAddSchema, (data) => {
	const task = data.task;
	con.state.queue.set(task.itemUUID, task);
});

con.addHandler(
	"queue-remove-task",
	v.object({ data: v.literal("queue-remove-task"), taskUUID: uuidSchema }),
	(data) => {
		con.state.queue.delete(data.taskUUID);
	}
);
