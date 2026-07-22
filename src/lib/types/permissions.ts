export enum PermissionLevel {
	Visitor,
	User,
	Admin
}

export enum Permissions {
	CreateServer = "create-server",
	StartServer = "start-server",
	StopServer = "stop-server",
	KillServer = "kill-server",
	DeleteServer = "delete-server",

	ManageNotifications = "manage-notifications",

	ReadConsole = "read-console",
	WriteConsole = "write-console",

	ReadWhitelist = "read-whitelist",
	ReadBans = "read-bans",
	ReadOps = "read-ops",
	ReadProperties = "read-properties",

	WhitelistPlayer = "create-whitelist",
	UnwhitelistPlayer = "remove-whitelist",

	CreateOp = "create-op",
	ModifyOp = "modify-op",
	RemoveOp = "remove-op",

	CreateBan = "create-ban",
	ModifyBan = "modify-ban",
	RemoveBan = "remove-ban",

	ModifyProperties = "modify-properties"
}
