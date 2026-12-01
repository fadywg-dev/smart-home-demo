// Local rendering rules compiled from the saved 2D view.
export const rules = [
{"elements": ["floor-switch-floor-1", "floor-switch-ground", "floor-switch-basement", "floor-switch-backyard"], "ids": [], "action": "floor", "info": false},
{"elements": ["room_backyard_light"], "ids": ["switch.demo_backyard_main"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "room-on" : "room-off");
}},
{"elements": ["zone_control_backyard"], "ids": ["switch.demo_backyard_main"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ("zone-control icon-status-" + (entity.state === "on" ? "all-on" : entity.state === "off" ? "off" : "unavailable"));
}},
{"elements": ["living2_temperature_value"], "ids": ["climate.demo_living"], "action": null, "info": false, property: "text", value: (entity, entities, hass) => {
if (!entity || entity.state === 'unavailable' || entity.state === 'unknown') return '—';
const current = entity.attributes.current_temperature;
if (!Number.isFinite(current)) return '—';
const unit = entity.attributes.temperature_unit || hass.config.unit_system.temperature;
const reading = Math.round(current * 10) / 10;
return unit ? reading + ' ' + unit : String(reading);

}},
{"elements": ["basement_living_temperature_value"], "ids": ["climate.demo_nest_thermostat"], "action": null, "info": false, property: "text", value: (entity, entities, hass) => {
if (!entity || entity.state === 'unavailable' || entity.state === 'unknown') return '—';
const current = entity.attributes.current_temperature;
if (!Number.isFinite(current)) return '—';
const unit = entity.attributes.temperature_unit || hass.config.unit_system.temperature;
const reading = Math.round(current * 10) / 10;
return unit ? reading + ' ' + unit : String(reading);

}},
{"elements": ["floor1_hallway_up_temperature_value"], "ids": ["climate.demo_nest_thermostat_2"], "action": null, "info": false, property: "text", value: (entity, entities, hass) => {
if (!entity || entity.state === 'unavailable' || entity.state === 'unknown') return '—';
const current = entity.attributes.current_temperature;
if (!Number.isFinite(current)) return '—';
const unit = entity.attributes.temperature_unit || hass.config.unit_system.temperature;
const reading = Math.round(current * 10) / 10;
return unit ? reading + ' ' + unit : String(reading);

}},
{"elements": ["floor1_bedroom_5_temperature_value"], "ids": ["climate.demo_nest_thermostat_3"], "action": null, "info": false, property: "text", value: (entity, entities, hass) => {
if (!entity || entity.state === 'unavailable' || entity.state === 'unknown') return '—';
const current = entity.attributes.current_temperature;
if (!Number.isFinite(current)) return '—';
const unit = entity.attributes.temperature_unit || hass.config.unit_system.temperature;
const reading = Math.round(current * 10) / 10;
return unit ? reading + ' ' + unit : String(reading);

}},
{"elements": ["room_kitchen_light"], "ids": ["switch.demo_kitchen_main", "switch.demo_kitchen_line", "switch.demo_kitchen_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_kitchen_main"] && entities["switch.demo_kitchen_main"].state === "on") || (entities["switch.demo_kitchen_line"] && entities["switch.demo_kitchen_line"].state === "on") || (entities["switch.demo_kitchen_sconce"] && entities["switch.demo_kitchen_sconce"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_living1_light"], "ids": ["switch.demo_living_room_1_main_1", "switch.demo_living_room_1_main_2", "switch.demo_living_room_1_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return (((entities["switch.demo_living_room_1_main_1"] && entities["switch.demo_living_room_1_main_1"].state === "on") || (entities["switch.demo_living_room_1_main_2"] && entities["switch.demo_living_room_1_main_2"].state === "on") || (entities["switch.demo_living_room_1_sconce"] && entities["switch.demo_living_room_1_sconce"].state === "on")) ? "room-on" : "room-off");
}},
{"elements": ["room_living2_light"], "ids": ["switch.demo_living_2_main", "switch.demo_living_2_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_living_2_main"] && entities["switch.demo_living_2_main"].state === "on") || (entities["switch.demo_living_2_sconce"] && entities["switch.demo_living_2_sconce"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_mudroom_light"], "ids": ["switch.demo_garage_entrance"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_garage_entrance"] && entities["switch.demo_garage_entrance"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_office_light"], "ids": ["switch.demo_office_main", "switch.demo_office_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_office_main"] && entities["switch.demo_office_main"].state === "on") || (entities["switch.demo_office_sconce"] && entities["switch.demo_office_sconce"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_office_bath_light"], "ids": ["switch.demo_office_bath_main", "switch.demo_office_bath_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_office_bath_main"] && entities["switch.demo_office_bath_main"].state === "on") || (entities["switch.demo_office_bath_sconce"] && entities["switch.demo_office_bath_sconce"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_pantry_light"], "ids": ["switch.demo_pantry_room"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_pantry_room"] && entities["switch.demo_pantry_room"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_dining_light"], "ids": ["switch.demo_dining_main", "switch.demo_dining_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_dining_main"] && entities["switch.demo_dining_main"].state === "on") || (entities["switch.demo_dining_sconce"] && entities["switch.demo_dining_sconce"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_guest_bath_light"], "ids": ["switch.demo_bath_guest_main", "switch.demo_bathroom_guest_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_bath_guest_main"] && entities["switch.demo_bath_guest_main"].state === "on") || (entities["switch.demo_bathroom_guest_sconce"] && entities["switch.demo_bathroom_guest_sconce"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_hallway1_light"], "ids": ["light.demo_hallway_1"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["light.demo_hallway_1"] && entities["light.demo_hallway_1"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_hallway2_light"], "ids": ["switch.demo_hallway_2"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_hallway_2"] && entities["switch.demo_hallway_2"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_outdoor_entrance_light"], "ids": ["switch.demo_outdoor_entrance_1", "switch.demo_outdoor_entrance_2"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_outdoor_entrance_1"] && entities["switch.demo_outdoor_entrance_1"].state === "on") || (entities["switch.demo_outdoor_entrance_2"] && entities["switch.demo_outdoor_entrance_2"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["room_living_side_light"], "ids": ["switch.demo_living_room_side"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ((entities["switch.demo_living_room_side"] && entities["switch.demo_living_room_side"].state === "on") ? "room-on" : "room-off");
}},
{"elements": ["zone_control_kitchen"], "ids": ["switch.demo_kitchen_main", "switch.demo_kitchen_line", "switch.demo_kitchen_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_kitchen_main", "switch.demo_kitchen_line", "switch.demo_kitchen_sconce"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_living1"], "ids": ["switch.demo_living_room_1_main_1", "switch.demo_living_room_1_main_2", "switch.demo_living_room_1_sconce", "switch.demo_living_room_side"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_living_room_1_main_1", "switch.demo_living_room_1_main_2", "switch.demo_living_room_1_sconce", "switch.demo_living_room_side"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_living2"], "ids": ["switch.demo_living_2_main", "switch.demo_living_2_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_living_2_main", "switch.demo_living_2_sconce"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_mudroom"], "ids": ["switch.demo_garage_entrance"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_garage_entrance"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_office"], "ids": ["switch.demo_office_main", "switch.demo_office_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_office_main", "switch.demo_office_sconce"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_office_bath"], "ids": ["switch.demo_office_bath_main", "switch.demo_office_bath_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_office_bath_main", "switch.demo_office_bath_sconce"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_pantry"], "ids": ["switch.demo_pantry_room"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_pantry_room"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_dining"], "ids": ["switch.demo_dining_main", "switch.demo_dining_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_dining_main", "switch.demo_dining_sconce"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_guest_bath"], "ids": ["switch.demo_bath_guest_main", "switch.demo_bathroom_guest_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_bath_guest_main", "switch.demo_bathroom_guest_sconce"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_hallway1"], "ids": ["light.demo_hallway_1"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["light.demo_hallway_1"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_hallway2"], "ids": ["switch.demo_hallway_2"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_hallway_2"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_outdoor_entrance"], "ids": ["switch.demo_outdoor_entrance_1", "switch.demo_outdoor_entrance_2"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_outdoor_entrance_1", "switch.demo_outdoor_entrance_2"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["floorplan-all-controls", "garage-door-1", "garage-door-2", "zone_control_kitchen", "zone_control_living1", "zone_control_living2", "zone_control_mudroom", "zone_control_office", "zone_control_office_bath", "zone_control_pantry", "zone_control_dining", "zone_control_guest_bath", "zone_control_hallway1", "zone_control_hallway2", "zone_control_outdoor_entrance", "zone_control_basement_living", "zone_control_basement_theater", "zone_control_basement_bathroom", "zone_control_basement_stairs", "living2_thermometer", "basement_living_thermometer", "floor1_bedroom_5_thermometer", "floor1_hallway_up_thermometer", "zone_area_kitchen", "zone_area_living1", "zone_area_living_side", "zone_area_living2", "zone_area_mudroom", "zone_area_office", "zone_area_office_bath", "zone_area_pantry", "zone_area_dining", "zone_area_guest_bath", "zone_area_hallway1", "zone_area_hallway2", "zone_area_outdoor_entrance", "zone_control_backyard", "zone_area_backyard", "zone_area_basement_living", "zone_area_basement_theater", "zone_area_basement_bathroom", "zone_area_basement_stairs", "zone_control_floor1_bedroom_5_dressing", "zone_area_floor1_bedroom_5_dressing", "zone_control_floor1_bedroom_5_bath", "zone_area_floor1_bedroom_5_bath", "zone_control_floor1_bedroom_3_bath", "zone_area_floor1_bedroom_3_bath", "zone_control_floor1_laundry", "zone_area_floor1_laundry", "zone_control_floor1_bedroom_3", "zone_area_floor1_bedroom_3", "zone_control_floor1_bathroom_up", "zone_area_floor1_bathroom_up", "zone_control_floor1_master_bath", "zone_area_floor1_master_bath", "zone_control_floor1_master_dressing", "zone_area_floor1_master_dressing", "zone_control_floor1_bedroom_5", "zone_area_floor1_bedroom_5", "zone_control_floor1_hallway_up", "zone_area_floor1_hallway_up", "zone_control_floor1_bedroom_4", "zone_area_floor1_bedroom_4", "zone_control_floor1_bedroom_2", "zone_area_floor1_bedroom_2", "zone_control_floor1_master_bedroom", "zone_area_floor1_master_bedroom"], "ids": [], "action": "room", "info": false},
{"elements": ["toolbar_kitchen_main"], "ids": ["switch.demo_kitchen_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_kitchen_line"], "ids": ["switch.demo_kitchen_line"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_kitchen_sconce"], "ids": ["switch.demo_kitchen_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_living1_main_1"], "ids": ["switch.demo_living_room_1_main_1"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_living1_main_2"], "ids": ["switch.demo_living_room_1_main_2"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_living1_sconce"], "ids": ["switch.demo_living_room_1_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_living1_side"], "ids": ["switch.demo_living_room_side"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_living2_main"], "ids": ["switch.demo_living_2_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_living2_sconce"], "ids": ["switch.demo_living_2_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_mudroom_light"], "ids": ["switch.demo_garage_entrance"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_office_main"], "ids": ["switch.demo_office_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_office_sconce"], "ids": ["switch.demo_office_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_office_bath_main"], "ids": ["switch.demo_office_bath_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_office_bath_sconce"], "ids": ["switch.demo_office_bath_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_pantry_light"], "ids": ["switch.demo_pantry_room"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_dining_main"], "ids": ["switch.demo_dining_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_dining_sconce"], "ids": ["switch.demo_dining_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_guest_bath_main"], "ids": ["switch.demo_bath_guest_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_guest_bath_sconce"], "ids": ["switch.demo_bathroom_guest_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_hallway1_light"], "ids": ["light.demo_hallway_1"], "action": "toggle", "info": true, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_hallway2_light"], "ids": ["switch.demo_hallway_2"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["room_basement_living_light"], "ids": ["switch.demo_basement_main"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "room-on" : "room-off");
}},
{"elements": ["room_basement_bathroom_light"], "ids": ["switch.demo_basement_bath_main", "switch.demo_basement_bath_sconces"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return (((entities["switch.demo_basement_bath_main"] && entities["switch.demo_basement_bath_main"].state === "on") || (entities["switch.demo_basement_bath_sconces"] && entities["switch.demo_basement_bath_sconces"].state === "on")) ? "room-on" : "room-off");
}},
{"elements": ["room_basement_stairs_light"], "ids": ["switch.demo_basement_entrance"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "room-on" : "room-off");
}},
{"elements": ["zone_control_basement_living"], "ids": ["switch.demo_basement_main"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_basement_main"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["zone_control_basement_bathroom"], "ids": ["switch.demo_basement_bath_main", "switch.demo_basement_bath_sconces"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_basement_bath_main", "switch.demo_basement_bath_sconces"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["toolbar_basement_living_main"], "ids": ["switch.demo_basement_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_basement_bathroom_main"], "ids": ["switch.demo_basement_bath_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_basement_bathroom_sconces"], "ids": ["switch.demo_basement_bath_sconces"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["zone_control_basement_stairs"], "ids": ["switch.demo_basement_entrance"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_basement_entrance"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["toolbar_basement_stairs_light"], "ids": ["switch.demo_basement_entrance"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["room_basement_theater_light"], "ids": ["switch.demo_basement_home_theater_main", "switch.demo_basement_home_theater_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return (((entities["switch.demo_basement_home_theater_main"] && entities["switch.demo_basement_home_theater_main"].state === "on") || (entities["switch.demo_basement_home_theater_sconce"] && entities["switch.demo_basement_home_theater_sconce"].state === "on")) ? "room-on" : "room-off");
}},
{"elements": ["zone_control_basement_theater"], "ids": ["switch.demo_basement_home_theater_main", "switch.demo_basement_home_theater_sconce"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["switch.demo_basement_home_theater_main", "switch.demo_basement_home_theater_sconce"].map(id => entities[id] && entities[id].state);
if (states.some(state => state !== 'on' && state !== 'off')) return 'zone-control icon-status-unavailable';
if (!states.includes('on')) return 'zone-control icon-status-off';
return states.includes('off') ? 'zone-control icon-status-partial-on' : 'zone-control icon-status-all-on';

}},
{"elements": ["toolbar_basement_theater_main"], "ids": ["switch.demo_basement_home_theater_main"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_basement_theater_sconce"], "ids": ["switch.demo_basement_home_theater_sconce"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_outdoor_entrance_light_1"], "ids": ["switch.demo_outdoor_entrance_1"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["toolbar_outdoor_entrance_light_2"], "ids": ["switch.demo_outdoor_entrance_2"], "action": "toggle", "info": false, property: "class", value: (entity, entities, hass) => {
return (entity.state === "on" ? "light-on" : "light-off");
}},
{"elements": ["garage-door-1"], "ids": ["cover.demo_garage_door_1_garage_door"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ("garage-control garage-" + (["open", "closed", "opening", "closing"].includes(entity.state) ? entity.state : "unavailable"));
}},
{"elements": ["garage-door-2"], "ids": ["cover.demo_garage_door_2_garage_door"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
return ("garage-control garage-" + (["open", "closed", "opening", "closing"].includes(entity.state) ? entity.state : "unavailable"));
}},
{"elements": ["ground-garage-controls"], "ids": ["cover.demo_garage_door_1_garage_door", "cover.demo_garage_door_2_garage_door"], "action": null, "info": false, property: "class", value: (entity, entities, hass) => {
const states = ["cover.demo_garage_door_1_garage_door", "cover.demo_garage_door_2_garage_door"].map(id => entities[id] && entities[id].state);
const valid = ['open', 'closed', 'opening', 'closing'];
if (states.some(state => !valid.includes(state))) return 'icon-status-unavailable';
if (states.includes('opening') || states.includes('closing')) return 'icon-status-moving';
return states.includes('open') ? 'icon-status-partial-on' : 'icon-status-off';

}},
{"elements": ["floorplan-all-controls"], "ids": ["switch.demo_kitchen_main", "switch.demo_kitchen_line", "switch.demo_kitchen_sconce", "switch.demo_living_room_1_main_1", "switch.demo_living_room_1_main_2", "switch.demo_living_room_1_sconce", "switch.demo_living_room_side", "switch.demo_living_2_main", "switch.demo_living_2_sconce", "switch.demo_garage_entrance", "switch.demo_office_main", "switch.demo_office_sconce", "switch.demo_office_bath_main", "switch.demo_office_bath_sconce", "switch.demo_pantry_room", "switch.demo_dining_main", "switch.demo_dining_sconce", "switch.demo_bath_guest_main", "switch.demo_bathroom_guest_sconce", "light.demo_hallway_1", "switch.demo_hallway_2", "switch.demo_outdoor_entrance_1", "switch.demo_outdoor_entrance_2", "switch.demo_backyard_main", "switch.demo_backyard_fan", "switch.demo_basement_main", "switch.demo_basement_home_theater_main", "switch.demo_basement_home_theater_sconce", "switch.demo_basement_bath_main", "switch.demo_basement_bath_sconces", "switch.demo_basement_entrance", "cover.demo_garage_door_1_garage_door", "cover.demo_garage_door_2_garage_door", "climate.demo_living", "switch.demo_bedroom_5_dressing", "switch.demo_bedroom_5_bath_main", "switch.demo_bedroom_5_bath_sconces", "switch.demo_bedroom_5_bath_shower", "switch.demo_bedroom_3_bath_main", "switch.demo_bedroom_3_bath_sconces", "switch.demo_bedroom_3_bath_shower", "switch.demo_laundry_room_main", "switch.demo_bedroom_3_main", "switch.demo_bedroom_3_sconces", "switch.demo_bathroom_upstairs_main_1", "switch.demo_bathroom_sconces", "switch.demo_master_bedroom_bath_main_1", "switch.demo_master_bedroom_bathroom_main_2", "switch.demo_master_bedroom_bath_mirror_1", "switch.demo_master_bedroom_bath_mirror_2", "switch.demo_master_bedroom_dressing", "switch.demo_bedroom_5_main", "switch.demo_bedroom_5_main_lines", "switch.demo_bedroom_5_sconces", "switch.demo_hallway_upstairs", "switch.demo_bedroom_4_main", "switch.demo_bedroom_4_sconces", "switch.demo_bedroom_2_main", "switch.demo_bedroom_2_sconces", "switch.demo_master_bedroom_main", "switch.demo_master_bedroom_sconces"], "action": null, "info": false},
{"elements": ["floorplan-all-controls"], "ids": [], "action": null, "info": false}
];
