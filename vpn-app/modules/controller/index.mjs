// Product use cases; the controller client is injected by the host composition.
const modes = new Set(["rule", "global", "direct"]);
const name = value => typeof value === "string" && value.length > 0 &&
  value.length <= 512 && !/[\u0000-\u001f\u007f]/u.test(value);
const modeOf = value => typeof value === "string" ? value.toLowerCase() : "";
const failure = code => ({ok:false,code});

export function parseCommand(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (value.op === "read" && Object.keys(value).length === 1) return {op:"read"};
  if (!modes.has(value.expectedMode)) return null;
  if (value.op === "mode" && modes.has(value.mode) && Object.keys(value).length === 3)
    return {op:"mode",mode:value.mode,expectedMode:value.expectedMode};
  if (value.op === "select" && name(value.group) && name(value.name) && Object.keys(value).length === 4)
    return {op:"select",expectedMode:value.expectedMode,group:value.group,name:value.name};
  return null;
}

export function projectGroup(raw, group) {
  if (!raw || typeof raw.type !== "string" || !Array.isArray(raw.all) ||
      raw.all.length > 2000 || !raw.all.every(name)) throw Error("invalid group");
  const candidates = [...new Set(raw.all)];
  const selected = name(raw.now) && candidates.includes(raw.now) ? raw.now : null;
  return {name:group,selected,candidates,selectable:raw.type === "Selector" && selected !== null};
}

export function createVpnController({request,ruleGroup}) {
  if (typeof request !== "function" || !name(ruleGroup)) throw Error("invalid controller");
  async function snapshot(signal) {
    const config = await request("/configs",signal);
    const mode = modeOf(config?.mode);
    if (!modes.has(mode)) throw Error("invalid mode");
    const tunEnabled = typeof config?.tun?.enable === "boolean" ? config.tun.enable : null;
    const state = {mode,tunEnabled,group:null,groupUnavailable:false};
    if (mode === "direct") return state;
    const group = mode === "global" ? "GLOBAL" : ruleGroup;
    try {
      state.group = projectGroup(await request("/proxies/"+encodeURIComponent(group),signal),group);
    } catch {
      state.groupUnavailable = true;
    }
    return state;
  }
  async function execute(input,signal) {
    const command = parseCommand(input);
    if (!command) return failure("invalid");
    let before;
    try { before = await snapshot(signal); } catch { return failure("unavailable"); }
    if (command.op === "read") return {ok:true,state:before};
    if (before.mode !== command.expectedMode) return failure("stale");
    let path,method,body,confirmed;
    if (command.op === "mode") {
      if (before.mode === command.mode) return {ok:true,state:before};
      path="/configs"; method="PATCH"; body={mode:command.mode};
      confirmed=state=>state.mode===command.mode;
    } else {
      const group=before.group;
      if (!group || !group.selectable || group.name!==command.group ||
          !group.candidates.includes(command.name)) return failure("stale");
      if (group.selected===command.name) return {ok:true,state:before};
      path="/proxies/"+encodeURIComponent(group.name); method="PUT"; body={name:command.name};
      confirmed=state=>state.mode===before.mode && state.group?.name===group.name &&
        state.group.selected===command.name;
    }
    // A lost write acknowledgement is reconciled with an observation, never retried.
    try { await request(path,signal,method,body); } catch {}
    try {
      const state=await snapshot(signal);
      if (confirmed(state)) return {ok:true,state};
    } catch {}
    return failure("unconfirmed");
  }
  return {execute};
}
